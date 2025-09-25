import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/db'
import { sendWeeklyDigest } from '@/src/providers/mail'

export async function GET(request: NextRequest) {
  // Check if weekly email is enabled
  if (process.env.ENABLE_WEEKLY_EMAIL !== 'true') {
    return NextResponse.json({ error: 'Weekly email disabled' }, { status: 403 })
  }

  try {
    // Get all users for weekly digest
    const users = await prisma.user.findMany({
      include: {
        subjects: {
          include: {
            cards: {
              include: { srs: true }
            }
          }
        },
        studySessions: {
          where: {
            startedAt: {
              gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) // Last 7 days
            }
          },
          include: {
            responses: true
          }
        },
        weeklyPlans: {
          orderBy: { weekOf: 'desc' },
          take: 1
        }
      }
    })

    const results = []

    for (const user of users) {
      try {
        // Skip if no email
        if (!user.email) continue

        // Get recent study data
        const recentSessions = user.studySessions.map(session => {
          const responses = session.responses
          const correct = responses.filter(r => r.isCorrect).length
          const accuracy = responses.length > 0 ? Math.round((correct / responses.length) * 100) : 0
          const timeSpent = responses.reduce((sum, r) => sum + r.timeSpent, 0)

          return {
            date: session.startedAt.toLocaleDateString(),
            type: session.type,
            cardsStudied: responses.length,
            accuracy,
            timeSpent: timeSpent / 1000 // Convert to seconds
          }
        })

        // Get confusion pairs
        const confusionPairs = await prisma.confusionPair.findMany({
          where: {
            userId: user.id,
            lastConfused: {
              gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000)
            }
          },
          orderBy: { confusionCount: 'desc' },
          take: 5,
          include: {
            card: {
              include: {
                subject: true
              }
            }
          }
        })

        // Get upcoming due cards
        const upcomingDue = await prisma.sRS.findMany({
          where: {
            card: { userId: user.id },
            due: {
              lte: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)
            }
          },
          include: {
            card: {
              include: {
                subject: true
              }
            }
          }
        })

        // Get or create weekly plan
        let weeklyPlan = user.weeklyPlans[0]
        if (!weeklyPlan) {
          // Generate a basic plan if none exists
          const totalDue = upcomingDue.length
          const dailyNew = Math.ceil(totalDue / 7)
          const dailyReview = Math.ceil(totalDue / 7)

          weeklyPlan = await prisma.weeklyPlan.create({
            data: {
              weekOf: new Date(),
              body: {
                targets: {
                  dailyNew,
                  dailyReview,
                  totalDue,
                  focusSubject: user.subjects[0]?.name || 'General'
                }
              },
              userId: user.id
            }
          })
        }

        const planData = weeklyPlan.body as any

        // Prepare digest data
        const digestData = {
          weekOf: weeklyPlan.weekOf,
          targets: planData.targets || {
            dailyNew: 5,
            dailyReview: 10,
            totalDue: upcomingDue.length,
            focusSubject: user.subjects[0]?.name || 'General'
          },
          recentSessions,
          confusionPairs: confusionPairs.map(pair => ({
            subject: pair.card.subject.name,
            count: pair.confusionCount
          })),
          upcomingDue: upcomingDue.slice(0, 10).map(item => ({
            subject: item.card.subject.name,
            dueDate: item.due.toLocaleDateString()
          }))
        }

        // Send weekly digest email
        await sendWeeklyDigest(user.email, digestData)

        results.push({
          userId: user.id,
          email: user.email,
          emailSent: true,
          sessions: recentSessions.length,
          confusionPairs: confusionPairs.length,
          upcomingDue: upcomingDue.length
        })

      } catch (error) {
        console.error(`Failed to send weekly digest for user ${user.id}:`, error)
        results.push({
          userId: user.id,
          email: user.email,
          emailSent: false,
          error: error instanceof Error ? error.message : 'Unknown error'
        })
      }
    }

    return NextResponse.json({
      ok: true,
      processed: results.length,
      successful: results.filter(r => r.emailSent).length,
      failed: results.filter(r => !r.emailSent).length,
      results
    })

  } catch (error) {
    console.error('Weekly email cron error:', error)
    return NextResponse.json({ error: 'Weekly email cron failed' }, { status: 500 })
  }
}

// Manual trigger endpoint for testing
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
        subjects: {
          include: {
            cards: {
              include: { srs: true }
            }
          }
        },
        studySessions: {
          where: {
            startedAt: {
              gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000)
            }
          },
          include: {
            responses: true
          }
        }
      }
    })

    if (!user || !user.email) {
      return NextResponse.json({ error: 'User not found or no email' }, { status: 404 })
    }

    // Generate digest data (same logic as GET)
    const recentSessions = user.studySessions.map(session => {
      const responses = session.responses
      const correct = responses.filter(r => r.isCorrect).length
      const accuracy = responses.length > 0 ? Math.round((correct / responses.length) * 100) : 0
      const timeSpent = responses.reduce((sum, r) => sum + r.timeSpent, 0)

      return {
        date: session.startedAt.toLocaleDateString(),
        type: session.type,
        cardsStudied: responses.length,
        accuracy,
        timeSpent: timeSpent / 1000
      }
    })

    const digestData = {
      weekOf: new Date(),
      targets: {
        dailyNew: 5,
        dailyReview: 10,
        totalDue: user.subjects.reduce((sum, subject) => 
          sum + subject.cards.filter(card => 
            card.srs && new Date(card.srs.due) <= new Date()
          ).length, 0),
        focusSubject: user.subjects[0]?.name || 'General'
      },
      recentSessions,
      confusionPairs: [],
      upcomingDue: []
    }

    await sendWeeklyDigest(user.email, digestData)

    return NextResponse.json({
      ok: true,
      email: user.email,
      message: 'Weekly digest sent successfully'
    })

  } catch (error) {
    console.error('Manual weekly email error:', error)
    return NextResponse.json({ error: 'Failed to send weekly digest' }, { status: 500 })
  }
}
