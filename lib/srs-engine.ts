import { prisma } from './db'

export interface CardResponse {
  quality: number // 1-5 scale (1=again, 2=hard, 3=good, 4=easy, 5=again after lapse)
  timeSpent: number // milliseconds
  userAnswer?: string
}

export async function processCardResponse(
  cardId: string,
  userId: string,
  response: CardResponse
): Promise<any> {
  try {
    // Get or create SRS entry
    let srs = await prisma.sRS.findUnique({
      where: { cardId }
    })

    if (!srs) {
      srs = await prisma.sRS.create({
        data: {
          cardId,
          state: 'new',
          ease: 2.5,
          interval: 0,
          due: new Date(),
          lapses: 0,
          consecutiveCorrect: 0
        }
      })
    }

    // Update SRS based on response quality
    const updatedSRS = updateSRSAlgorithm(srs, response.quality)

    // Save updated SRS
    const savedSRS = await prisma.sRS.update({
      where: { id: srs.id },
      data: updatedSRS
    })

    // Create response record
    await prisma.response.create({
      data: {
        cardId,
        quality: response.quality,
        timeSpent: response.timeSpent,
        userAnswer: response.userAnswer,
        isCorrect: response.quality >= 3,
        timestamp: new Date()
      }
    })

    return savedSRS

  } catch (error) {
    console.error('SRS processing error:', error)
    throw new Error('Failed to process card response')
  }
}

function updateSRSAlgorithm(srs: any, quality: number): any {
  const { state, ease, interval, lapses, consecutiveCorrect } = srs

  // SM-2-like algorithm with modifications
  let newState = state
  let newEase = ease
  let newInterval = interval
  let newLapses = lapses
  let newConsecutiveCorrect = consecutiveCorrect

  if (quality < 3) {
    // Failed response
    newLapses += 1
    newConsecutiveCorrect = 0
    
    if (state === 'mature') {
      // Mature card failed - reset to learning
      newState = 'learning'
      newInterval = 1
    } else {
      // New or learning card failed
      newState = 'learning'
      newInterval = 0
    }
    
    // Decrease ease factor
    newEase = Math.max(1.3, ease - 0.2)
  } else {
    // Successful response
    newConsecutiveCorrect += 1
    
    if (state === 'new') {
      // First successful review
      newState = 'learning'
      newInterval = 1
    } else if (state === 'learning') {
      // Learning card succeeded
      if (newConsecutiveCorrect >= 2) {
        // Two consecutive correct - move to mature
        newState = 'mature'
        newInterval = Math.round(interval * ease)
      } else {
        newInterval = Math.min(interval + 1, 7)
      }
    } else if (state === 'mature') {
      // Mature card succeeded - increase interval
      newInterval = Math.round(interval * ease)
    }
    
    // Adjust ease factor based on quality
    if (quality === 4) {
      newEase = Math.min(3.0, ease + 0.1)
    } else if (quality === 2) {
      newEase = Math.max(1.3, ease - 0.1)
    }
  }

  // Calculate next due date
  const nextDue = new Date()
  nextDue.setDate(nextDue.getDate() + newInterval)

  return {
    state: newState,
    ease: Math.round(newEase * 100) / 100, // Round to 2 decimal places
    interval: newInterval,
    due: nextDue,
    lapses: newLapses,
    consecutiveCorrect: newConsecutiveCorrect,
    lastReviewed: new Date()
  }
}

export async function getDueCards(userId: string, subjectId?: string, limit: number = 50): Promise<any[]> {
  const whereClause: any = {
    card: { userId },
    due: { lte: new Date() }
  }

  if (subjectId) {
    whereClause.card.subjectId = subjectId
  }

  return await prisma.sRS.findMany({
    where: whereClause,
    include: {
      card: {
        include: {
          subject: true,
          topic: true
        }
      }
    },
    orderBy: [
      { lapses: 'desc' }, // Prioritize high-lapse cards
      { due: 'asc' }      // Then by due date
    ],
    take: limit
  })
}

export async function getCardStats(userId: string): Promise<any> {
  const stats = await prisma.sRS.groupBy({
    by: ['state'],
    where: {
      card: { userId }
    },
    _count: {
      state: true
    }
  })

  const totalCards = await prisma.card.count({
    where: { userId }
  })

  const dueToday = await prisma.sRS.count({
    where: {
      card: { userId },
      due: { lte: new Date() }
    }
  })

  const newCards = await prisma.sRS.count({
    where: {
      card: { userId },
      state: 'new'
    }
  })

  return {
    totalCards,
    dueToday,
    newCards,
    byState: stats.reduce((acc, stat) => {
      acc[stat.state] = stat._count.state
      return acc
    }, {} as Record<string, number>)
  }
}
