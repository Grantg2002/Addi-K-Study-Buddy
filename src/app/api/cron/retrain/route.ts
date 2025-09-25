import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/db'

export async function GET(request: NextRequest) {
  // Check if telemetry is enabled
  if (process.env.ENABLE_TELEMETRY !== 'true') {
    return NextResponse.json({ error: 'Telemetry disabled' }, { status: 403 })
  }

  try {
    // Get all users for retraining
    const users = await prisma.user.findMany({
      include: {
        learningEvents: {
          where: {
            kind: 'GRADE',
            timestamp: {
              gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) // Last 30 days
            }
          }
        },
        cards: {
          include: {
            srs: true,
            responses: {
              where: {
                timestamp: {
                  gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)
                }
              }
            }
          }
        }
      }
    })

    const results = []

    for (const user of users) {
      try {
        // Analyze learning events and update concept statistics
        const conceptStats = await analyzeConceptPerformance(user.id, user.learningEvents)
        
        // Update model snapshots
        const modelSnapshot = await updateModelSnapshot(user.id, conceptStats)
        
        // Adjust card difficulties based on performance
        const difficultyAdjustments = await adjustCardDifficulties(user.id, user.cards)

        results.push({
          userId: user.id,
          email: user.email,
          conceptsUpdated: conceptStats.length,
          modelSnapshotCreated: !!modelSnapshot,
          cardsAdjusted: difficultyAdjustments
        })

      } catch (error) {
        console.error(`Failed to retrain for user ${user.id}:`, error)
        results.push({
          userId: user.id,
          email: user.email,
          error: error instanceof Error ? error.message : 'Unknown error'
        })
      }
    }

    return NextResponse.json({
      ok: true,
      processed: results.length,
      successful: results.filter(r => !r.error).length,
      failed: results.filter(r => r.error).length,
      results
    })

  } catch (error) {
    console.error('Retrain cron error:', error)
    return NextResponse.json({ error: 'Retrain cron failed' }, { status: 500 })
  }
}

async function analyzeConceptPerformance(userId: string, learningEvents: any[]) {
  const conceptMap = new Map<string, { correct: number; total: number; events: any[] }>()

  // Group events by inferred concepts
  for (const event of learningEvents) {
    const details = event.details as any
    const concepts = details.concepts || []
    
    for (const conceptName of concepts) {
      if (!conceptMap.has(conceptName)) {
        conceptMap.set(conceptName, { correct: 0, total: 0, events: [] })
      }
      
      const conceptData = conceptMap.get(conceptName)!
      conceptData.total++
      conceptData.events.push(event)
      
      if (details.correct) {
        conceptData.correct++
      }
    }
  }

  // Update concept statistics
  const updatedConcepts = []
  for (const [conceptName, data] of conceptMap) {
    if (data.total < 5) continue // Need minimum samples

    const accuracy = data.correct / data.total

    // Find or create concept
    let concept = await prisma.concept.findFirst({
      where: {
        name: conceptName,
        userId
      }
    })

    if (!concept) {
      // Create concept with default subject
      const firstSubject = await prisma.subject.findFirst({
        where: { userId }
      })

      if (firstSubject) {
        concept = await prisma.concept.create({
          data: {
            name: conceptName,
            subjectId: firstSubject.id,
            userId
          }
        })
      } else {
        continue
      }
    }

    // Update or create concept stats
    const conceptStat = await prisma.conceptStat.upsert({
      where: {
        conceptId_userId: {
          conceptId: concept.id,
          userId
        }
      },
      update: {
        accuracy: (conceptStat.accuracy * conceptStat.totalAttempts + accuracy * data.total) / (conceptStat.totalAttempts + data.total),
        totalAttempts: conceptStat.totalAttempts + data.total,
        correctCount: conceptStat.correctCount + data.correct,
        lastUpdated: new Date()
      },
      create: {
        conceptId: concept.id,
        userId,
        accuracy,
        totalAttempts: data.total,
        correctCount: data.correct,
        lastUpdated: new Date()
      }
    })

    updatedConcepts.push({
      conceptName,
      accuracy,
      totalAttempts: data.total,
      correctCount: data.correct
    })
  }

  return updatedConcepts
}

async function updateModelSnapshot(userId: string, conceptStats: any[]) {
  // Create a snapshot of current model state
  const snapshotData = {
    conceptStats,
    timestamp: new Date().toISOString(),
    version: '1.0'
  }

  const snapshot = await prisma.modelSnapshot.create({
    data: {
      userId,
      modelType: 'concept_stats',
      data: snapshotData,
      version: '1.0'
    }
  })

  return snapshot
}

async function adjustCardDifficulties(userId: string, cards: any[]): Promise<number> {
  let adjustedCount = 0

  for (const card of cards) {
    if (!card.srs || card.responses.length < 3) continue

    // Calculate recent accuracy
    const recentResponses = card.responses.slice(-10) // Last 10 responses
    const accuracy = recentResponses.filter(r => r.isCorrect).length / recentResponses.length

    // Determine if difficulty needs adjustment
    let newDifficulty = card.difficulty

    if (accuracy > 0.8 && card.difficulty < 3) {
      // High accuracy, increase difficulty
      newDifficulty = Math.min(3, card.difficulty + 1)
    } else if (accuracy < 0.4 && card.difficulty > 1) {
      // Low accuracy, decrease difficulty
      newDifficulty = Math.max(1, card.difficulty - 1)
    }

    // Update card if difficulty changed
    if (newDifficulty !== card.difficulty) {
      await prisma.card.update({
        where: { id: card.id },
        data: { difficulty: newDifficulty }
      })
      adjustedCount++
    }

    // Adjust SRS ease factor based on performance
    if (card.srs && recentResponses.length >= 5) {
      const avgGrade = recentResponses.reduce((sum, r) => sum + r.quality, 0) / recentResponses.length
      let newEase = card.srs.ease

      if (avgGrade >= 4 && card.srs.ease < 3.0) {
        newEase = Math.min(3.0, card.srs.ease + 0.1)
      } else if (avgGrade <= 2 && card.srs.ease > 1.3) {
        newEase = Math.max(1.3, card.srs.ease - 0.1)
      }

      if (newEase !== card.srs.ease) {
        await prisma.sRS.update({
          where: { id: card.srs.id },
          data: { ease: newEase }
        })
      }
    }
  }

  return adjustedCount
}

// Manual trigger for testing
export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Get user data
    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
      include: {
        learningEvents: {
          where: {
            kind: 'GRADE'
          }
        },
        cards: {
          include: {
            srs: true,
            responses: true
          }
        }
      }
    })

    if (!user) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 })
    }

    // Run retraining for this user
    const conceptStats = await analyzeConceptPerformance(user.id, user.learningEvents)
    const modelSnapshot = await updateModelSnapshot(user.id, conceptStats)
    const difficultyAdjustments = await adjustCardDifficulties(user.id, user.cards)

    return NextResponse.json({
      ok: true,
      conceptsUpdated: conceptStats.length,
      modelSnapshotCreated: !!modelSnapshot,
      cardsAdjusted: difficultyAdjustments
    })

  } catch (error) {
    console.error('Manual retrain error:', error)
    return NextResponse.json({ error: 'Failed to retrain model' }, { status: 500 })
  }
}
