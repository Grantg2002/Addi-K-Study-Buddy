import { prisma } from '@/lib/db'

export interface LearningEventData {
  kind: 'GRADE' | 'SESSION_START' | 'SESSION_END' | 'CARD_CREATED' | 'CARD_REVIEWED' | 'CONFUSION_DETECTED' | 'CONCEPT_LEARNED'
  details: any
}

export async function logLearningEvent(userId: string, eventData: LearningEventData): Promise<void> {
  try {
    // Check if telemetry is enabled
    if (process.env.ENABLE_TELEMETRY !== 'true') {
      return
    }

    await prisma.learningEvent.create({
      data: {
        userId,
        kind: eventData.kind,
        details: eventData.details,
        timestamp: new Date()
      }
    })
  } catch (error) {
    console.error('Failed to log learning event:', error)
    // Don't throw - logging should not break the main flow
  }
}

export async function logGradeEvent(
  userId: string, 
  cardId: string, 
  grade: number, 
  isCorrect: boolean, 
  latencyMs: number,
  concepts?: string[]
): Promise<void> {
  await logLearningEvent(userId, {
    kind: 'GRADE',
    details: {
      cardId,
      grade,
      correct: isCorrect,
      latencyMs,
      concepts: concepts || []
    }
  })
}

export async function logSessionEvent(
  userId: string,
  sessionId: string,
  type: 'SESSION_START' | 'SESSION_END',
  sessionData?: any
): Promise<void> {
  await logLearningEvent(userId, {
    kind: type,
    details: {
      sessionId,
      type: type === 'SESSION_START' ? 'start' : 'end',
      ...sessionData
    }
  })
}

export async function logConfusionEvent(
  userId: string,
  cardId1: string,
  cardId2: string,
  confusionCount: number
): Promise<void> {
  await logLearningEvent(userId, {
    kind: 'CONFUSION_DETECTED',
    details: {
      cardId1,
      cardId2,
      confusionCount
    }
  })
}

// Helper function to infer concepts from card content
export function inferredConceptsFromCard(card: any): string[] {
  const concepts: string[] = []
  
  try {
    // Extract from prompt
    if (card.prompt?.stem) {
      const stem = card.prompt.stem.toLowerCase()
      
      // Common physiology concepts
      if (stem.includes('cardiovascular') || stem.includes('heart') || stem.includes('blood')) {
        concepts.push('cardiovascular-system')
      }
      if (stem.includes('respiratory') || stem.includes('lung') || stem.includes('breathing')) {
        concepts.push('respiratory-system')
      }
      if (stem.includes('nervous') || stem.includes('neuron') || stem.includes('brain')) {
        concepts.push('nervous-system')
      }
      if (stem.includes('endocrine') || stem.includes('hormone') || stem.includes('gland')) {
        concepts.push('endocrine-system')
      }
      
      // Common anatomy concepts
      if (stem.includes('muscle') || stem.includes('muscular')) {
        concepts.push('muscular-system')
      }
      if (stem.includes('bone') || stem.includes('skeletal')) {
        concepts.push('skeletal-system')
      }
      if (stem.includes('organ') || stem.includes('tissue')) {
        concepts.push('organ-structure')
      }
      
      // Common physics concepts
      if (stem.includes('force') || stem.includes('newton')) {
        concepts.push('forces')
      }
      if (stem.includes('energy') || stem.includes('work') || stem.includes('power')) {
        concepts.push('energy')
      }
      if (stem.includes('kinematic') || stem.includes('velocity') || stem.includes('acceleration')) {
        concepts.push('kinematics')
      }
      if (stem.includes('momentum') || stem.includes('collision')) {
        concepts.push('momentum')
      }
    }
    
    // Extract from tags
    if (card.tags && Array.isArray(card.tags)) {
      concepts.push(...card.tags.map((tag: string) => tag.toLowerCase().replace(/\s+/g, '-')))
    }
    
    // Extract from answer
    if (card.answer?.text) {
      const answer = card.answer.text.toLowerCase()
      
      if (answer.includes('mechanism') || answer.includes('process')) {
        concepts.push('mechanisms')
      }
      if (answer.includes('regulation') || answer.includes('control')) {
        concepts.push('regulation')
      }
      if (answer.includes('function') || answer.includes('purpose')) {
        concepts.push('function')
      }
    }
    
    // Remove duplicates and filter out generic terms
    const filteredConcepts = [...new Set(concepts)]
      .filter(concept => 
        concept.length > 2 && 
        !['the', 'and', 'or', 'for', 'with', 'from', 'this', 'that'].includes(concept)
      )
    
    return filteredConcepts.slice(0, 5) // Limit to 5 concepts
    
  } catch (error) {
    console.error('Error inferring concepts from card:', error)
    return []
  }
}

// Analytics helper functions
export async function getUserLearningAnalytics(userId: string, days: number = 30) {
  const startDate = new Date(Date.now() - days * 24 * 60 * 60 * 1000)
  
  const events = await prisma.learningEvent.findMany({
    where: {
      userId,
      timestamp: {
        gte: startDate
      }
    },
    orderBy: {
      timestamp: 'desc'
    }
  })
  
  const gradeEvents = events.filter(e => e.kind === 'GRADE')
  const sessionEvents = events.filter(e => e.kind === 'SESSION_START' || e.kind === 'SESSION_END')
  const confusionEvents = events.filter(e => e.kind === 'CONFUSION_DETECTED')
  
  // Calculate accuracy
  const correctGrades = gradeEvents.filter(e => e.details.correct).length
  const totalGrades = gradeEvents.length
  const accuracy = totalGrades > 0 ? (correctGrades / totalGrades) * 100 : 0
  
  // Calculate average latency
  const latencies = gradeEvents.map(e => e.details.latencyMs).filter(l => l > 0)
  const avgLatency = latencies.length > 0 ? 
    latencies.reduce((sum, l) => sum + l, 0) / latencies.length : 0
  
  // Get concept performance
  const conceptMap = new Map<string, { correct: number; total: number }>()
  gradeEvents.forEach(event => {
    const concepts = event.details.concepts || []
    concepts.forEach((concept: string) => {
      if (!conceptMap.has(concept)) {
        conceptMap.set(concept, { correct: 0, total: 0 })
      }
      const data = conceptMap.get(concept)!
      data.total++
      if (event.details.correct) {
        data.correct++
      }
    })
  })
  
  const conceptPerformance = Array.from(conceptMap.entries()).map(([concept, data]) => ({
    concept,
    accuracy: data.total > 0 ? (data.correct / data.total) * 100 : 0,
    totalAttempts: data.total
  })).sort((a, b) => b.totalAttempts - a.totalAttempts)
  
  return {
    totalEvents: events.length,
    gradeEvents: totalGrades,
    accuracy: Math.round(accuracy * 100) / 100,
    avgLatency: Math.round(avgLatency),
    sessionCount: sessionEvents.filter(e => e.kind === 'SESSION_START').length,
    confusionCount: confusionEvents.length,
    conceptPerformance: conceptPerformance.slice(0, 10), // Top 10 concepts
    timeRange: {
      start: startDate,
      end: new Date(),
      days
    }
  }
}
