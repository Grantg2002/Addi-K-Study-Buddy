import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { processCardResponse } from '@/lib/srs-engine'
import { prisma } from '@/lib/db'
import { logGradeEvent, inferredConceptsFromCard } from '@/src/lib/events'

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    const { cardId, grade } = body

    if (!cardId || grade === undefined) {
      return NextResponse.json({ error: 'cardId and grade required' }, { status: 400 })
    }

    if (grade < 0 || grade > 5) {
      return NextResponse.json({ error: 'Grade must be 0-5' }, { status: 400 })
    }

    // Get card details for telemetry
    const card = await prisma.card.findUnique({
      where: { id: cardId },
      include: { topic: true, subject: true }
    })

    if (!card) {
      return NextResponse.json({ error: 'Card not found' }, { status: 404 })
    }

    // Process the response
    const startTime = Date.now()
    const response = await processCardResponse(cardId, session.user.id, {
      quality: grade,
      timeSpent: 5000, // Default 5 seconds
      userAnswer: ''
    })
    const latencyMs = Date.now() - startTime

    // Get updated SRS data
    const srs = await prisma.sRS.findUnique({
      where: { cardId }
    })

    // Log learning event for telemetry
    if (process.env.ENABLE_TELEMETRY === 'true') {
      const isCorrect = grade >= 3 // Grade 3+ is considered correct
      const concepts = inferredConceptsFromCard(card)
      
      await logGradeEvent(
        session.user.id,
        cardId,
        grade,
        isCorrect,
        latencyMs,
        concepts
      )
    }

    // Generate hints for failed responses
    const hints = grade < 3 ? await generateSuccessiveRelearningHints(cardId) : []

    return NextResponse.json({
      srs: {
        due: srs?.due,
        interval: srs?.interval,
        ease: srs?.ease,
        lapses: srs?.lapses
      },
      hints,
      telemetry: {
        logged: process.env.ENABLE_TELEMETRY === 'true',
        concepts: inferredConceptsFromCard(card)
      }
    })

  } catch (error) {
    console.error('Grade processing error:', error)
    return NextResponse.json({ error: 'Failed to process grade' }, { status: 500 })
  }
}

async function generateSuccessiveRelearningHints(cardId: string): Promise<string[]> {
  // Get card details for hint generation
  const card = await prisma.card.findUnique({
    where: { id: cardId },
    include: { topic: true, subject: true }
  })

  if (!card) return []

  // Generate 1-3 hints based on card type and content
  const hints = []
  
  if (card.type === 'short') {
    hints.push(`Try breaking down the concept into smaller parts`)
    hints.push(`Think about the key mechanisms or relationships`)
  } else if (card.type === 'numeric') {
    hints.push(`Check your units and dimensional analysis`)
    hints.push(`Review the fundamental equation`)
  } else if (card.type === 'image-label') {
    hints.push(`Focus on the spatial relationships`)
    hints.push(`Consider the function of this structure`)
  }

  return hints.slice(0, 3)
}
