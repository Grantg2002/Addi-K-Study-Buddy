import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/db'
import { completeJSON, STUDY_PROMPTS } from '@/src/providers/llm'
import { z } from 'zod'

const excelUploadSchema = z.object({
  subjectId: z.string(),
  fileUrl: z.string().url(),
  sheetName: z.string().optional(),
  hasHeaders: z.boolean().default(true)
})

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    const validatedData = excelUploadSchema.parse(body)

    // Verify subject belongs to user
    const subject = await prisma.subject.findFirst({
      where: {
        id: validatedData.subjectId,
        userId: session.user.id
      }
    })

    if (!subject) {
      return NextResponse.json({ error: 'Subject not found' }, { status: 404 })
    }

    // Create content source record
    const source = await prisma.contentSource.create({
      data: {
        userId: session.user.id,
        subjectId: validatedData.subjectId,
        type: 'EXCEL',
        url: validatedData.fileUrl,
        metadata: {
          sheetName: validatedData.sheetName,
          hasHeaders: validatedData.hasHeaders
        },
        status: 'PROCESSING'
      }
    })

    // Process Excel file (mock implementation)
    const excelData = await processExcelFile(validatedData.fileUrl, validatedData.sheetName, validatedData.hasHeaders)
    
    // Generate cards from Excel data
    const cards = await generateCardsFromExcelData(subject.name, excelData)

    // Create cards in database
    const createdCards = []
    for (const cardData of cards) {
      const card = await prisma.card.create({
        data: {
          ...cardData,
          subjectId: validatedData.subjectId,
          createdBy: session.user.id,
          sourceUrl: source.id,
          createdAt: new Date()
        }
      })

      // Create SRS entry
      await prisma.sRS.create({
        data: {
          cardId: card.id,
          state: 'new',
          ease: 2.5,
          interval: 0,
          due: new Date(),
          lapses: 0,
          consecutiveCorrect: 0
        }
      })

      createdCards.push(card)
    }

    // Update source status
    await prisma.contentSource.update({
      where: { id: source.id },
      data: {
        status: 'COMPLETED',
        metadata: {
          ...source.metadata,
          cardsCreated: createdCards.length,
          processedAt: new Date().toISOString()
        }
      }
    })

    return NextResponse.json({ 
      created: createdCards.length,
      sourceId: source.id,
      cards: createdCards.map(card => ({
        id: card.id,
        type: card.type,
        difficulty: card.difficulty,
        tags: card.tags
      }))
    })

  } catch (error) {
    console.error('Excel ingestion error:', error)
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: 'Invalid request data' }, { status: 400 })
    }
    return NextResponse.json({ error: 'Failed to process Excel file' }, { status: 500 })
  }
}

async function processExcelFile(fileUrl: string, sheetName?: string, hasHeaders: boolean = true): Promise<any[]> {
  // Mock Excel processing - in production, use a library like xlsx
  // This would normally:
  // 1. Download the Excel file
  // 2. Parse the specified sheet
  // 3. Convert to JSON format
  
  return [
    { term: 'Cardiovascular System', definition: 'The system that circulates blood throughout the body' },
    { term: 'Heart Rate', definition: 'Number of heartbeats per minute' },
    { term: 'Blood Pressure', definition: 'Force of blood against arterial walls' },
    { term: 'Systolic Pressure', definition: 'Pressure during heart contraction' },
    { term: 'Diastolic Pressure', definition: 'Pressure during heart relaxation' }
  ]
}

async function generateCardsFromExcelData(subjectName: string, data: any[]): Promise<any[]> {
  try {
    const prompt = `${STUDY_PROMPTS.CARD_GENERATION}

Subject: ${subjectName}

Data to convert to flashcards:
${JSON.stringify(data, null, 2)}

Generate 15-25 flashcards from this data, focusing on key concepts and relationships.`

    const cards = await completeJSON(prompt)
    
    // Validate and normalize cards
    return Array.isArray(cards) ? cards.slice(0, 25) : []
  } catch (error) {
    console.error('Card generation error:', error)
    
    // Fallback: create simple cards from data
    return data.slice(0, 20).map((item, index) => ({
      type: 'short',
      prompt: {
        type: 'short',
        stem: `What is ${item.term}?`,
        context: `From ${subjectName} study materials`,
        choices: null,
        images: []
      },
      answer: {
        text: item.definition || item.answer || 'Answer not available'
      },
      difficulty: 1,
      tags: [subjectName.toLowerCase(), 'excel-import']
    }))
  }
}
