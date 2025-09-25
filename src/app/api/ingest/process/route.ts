import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/db'
import { completeJSON, STUDY_PROMPTS } from '@/src/providers/llm'
import { ocrImageToText, analyzeImage, IMAGE_PROMPTS } from '@/src/providers/vision'
import { z } from 'zod'

const processSchema = z.object({
  subjectId: z.string(),
  fileUrl: z.string().url(),
  fileType: z.enum(['pdf', 'image', 'docx', 'txt']),
  topicGuess: z.string().optional()
})

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    const validatedData = processSchema.parse(body)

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
        type: validatedData.fileType.toUpperCase() as any,
        url: validatedData.fileUrl,
        metadata: {
          topicGuess: validatedData.topicGuess,
          processedAt: new Date().toISOString()
        },
        status: 'PROCESSING'
      }
    })

    try {
      // Extract text based on file type
      let extractedText = ''
      
      if (validatedData.fileType === 'image') {
        // Use OCR for images
        extractedText = await ocrImageToText(validatedData.fileUrl)
        
        // For anatomy images, also get structured analysis
        if (subject.name.toLowerCase().includes('anatomy')) {
          try {
            const analysis = await analyzeImage(validatedData.fileUrl, IMAGE_PROMPTS.ANATOMY_LABELING)
            extractedText += '\n\nAnatomical Analysis:\n' + analysis
          } catch (error) {
            console.warn('Anatomy analysis failed, using OCR only:', error)
          }
        }
      } else {
        // For other file types, use mock extraction
        extractedText = await extractTextFromFile(validatedData.fileUrl, validatedData.fileType)
      }
      
      // Generate cards from extracted text
      const cards = await generateCardsFromText(
        subject.name,
        validatedData.topicGuess || 'General',
        extractedText,
        validatedData.fileType
      )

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
            textLength: extractedText.length,
            processedAt: new Date().toISOString()
          }
        }
      })

      return NextResponse.json({ 
        created: createdCards.length,
        sourceId: source.id,
        textLength: extractedText.length,
        cards: createdCards.map(card => ({
          id: card.id,
          type: card.type,
          difficulty: card.difficulty,
          tags: card.tags
        }))
      })

    } catch (processingError) {
      // Update source status to failed
      await prisma.contentSource.update({
        where: { id: source.id },
        data: {
          status: 'FAILED',
          metadata: {
            ...source.metadata,
            error: processingError instanceof Error ? processingError.message : 'Unknown error',
            failedAt: new Date().toISOString()
          }
        }
      })

      throw processingError
    }

  } catch (error) {
    console.error('Process error:', error)
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: 'Invalid request data' }, { status: 400 })
    }
    return NextResponse.json({ error: 'Failed to process file' }, { status: 500 })
  }
}

async function extractTextFromFile(fileUrl: string, fileType: string): Promise<string> {
  // Mock implementation - in production, use actual libraries
  switch (fileType) {
    case 'pdf':
      return `Extracted PDF text from ${fileUrl}. This is a mock extraction that would normally use pdf-parse or similar library.`
    case 'docx':
      return `Extracted DOCX text from ${fileUrl}. This is a mock extraction that would normally use mammoth.js.`
    case 'txt':
      return `Extracted text from ${fileUrl}. This is a mock text file extraction.`
    default:
      throw new Error(`Unsupported file type: ${fileType}`)
  }
}

async function generateCardsFromText(
  subjectName: string, 
  topic: string, 
  text: string, 
  fileType: string
): Promise<any[]> {
  try {
    const prompt = `${STUDY_PROMPTS.CARD_GENERATION}

Subject: ${subjectName}
Topic: ${topic}
File Type: ${fileType}

Text to analyze:
${text.substring(0, 4000)}${text.length > 4000 ? '...' : ''}

Generate 20-40 flashcards from this content. Focus on:
- Key concepts and mechanisms
- Important facts and relationships
- Problem-solving approaches
- Clinical correlations (for medical content)

Return a JSON array of cards.`

    const cards = await completeJSON(prompt)
    
    // Validate and normalize cards
    if (Array.isArray(cards)) {
      return cards.slice(0, 40).map(card => ({
        ...card,
        tags: card.tags || [subjectName.toLowerCase(), topic.toLowerCase(), fileType]
      }))
    }
    
    return []
  } catch (error) {
    console.error('Card generation error:', error)
    
    // Fallback: create simple cards from text chunks
    const chunks = text.split('\n\n').slice(0, 20)
    return chunks.map((chunk, index) => ({
      type: 'short',
      prompt: {
        type: 'short',
        stem: `Explain the concept from this text: "${chunk.substring(0, 100)}..."`,
        context: `From ${subjectName} - ${topic}`,
        choices: null,
        images: []
      },
      answer: {
        text: chunk.substring(0, 200) + (chunk.length > 200 ? '...' : '')
      },
      difficulty: 1,
      tags: [subjectName.toLowerCase(), topic.toLowerCase(), fileType, `chunk-${index + 1}`]
    }))
  }
}
