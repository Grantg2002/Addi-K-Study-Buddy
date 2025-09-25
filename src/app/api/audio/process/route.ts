import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/db'
import { transcribeAudio, validateAudioFile, getAudioDuration } from '@/src/providers/stt'
import { synthesizeSpeech, validateTextLength, getEstimatedDuration } from '@/src/providers/tts'
import { completeJSON, STUDY_PROMPTS } from '@/src/providers/llm'
import { z } from 'zod'

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const formData = await request.formData()
    const file = formData.get('file') as File
    const subjectId = formData.get('subjectId') as string
    const voice = formData.get('voice') as string || 'warm-narrator'

    if (!file || !subjectId) {
      return NextResponse.json({ error: 'File and subjectId required' }, { status: 400 })
    }

    // Verify subject belongs to user
    const subject = await prisma.subject.findFirst({
      where: {
        id: subjectId,
        userId: session.user.id
      }
    })

    if (!subject) {
      return NextResponse.json({ error: 'Subject not found' }, { status: 404 })
    }

    // Convert file to buffer
    const arrayBuffer = await file.arrayBuffer()
    const audioBuffer = Buffer.from(arrayBuffer)

    // Validate audio file
    validateAudioFile(audioBuffer, file.name)
    const duration = getAudioDuration(audioBuffer)

    // Transcribe audio
    const transcript = await transcribeAudio(audioBuffer, file.name)

    // Summarize transcript and generate cards
    const summary = await generateSummaryFromTranscript(transcript, subject.name)
    const cards = await generateCardsFromTranscript(transcript, subject.name)

    // Create audio note record
    const audioNote = await prisma.audioNote.create({
      data: {
        subjectId,
        userId: session.user.id,
        transcript,
        summary: summary.summary,
        url: `audio-${Date.now()}.m4a`, // In production, store in S3
        createdAt: new Date()
      }
    })

    // Create cards from transcript
    const createdCards = []
    for (const cardData of cards) {
      const card = await prisma.card.create({
        data: {
          ...cardData,
          subjectId,
          createdBy: session.user.id,
          sourceUrl: audioNote.id,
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

    // Generate TTS summary
    const ttsText = generateTTSScript(summary, createdCards.length)
    validateTextLength(ttsText)
    
    const audioResponse = await synthesizeSpeech(ttsText, voice)
    const estimatedDuration = getEstimatedDuration(ttsText)

    // Create content source record
    await prisma.contentSource.create({
      data: {
        userId: session.user.id,
        subjectId,
        type: 'AUDIO',
        url: audioNote.url,
        metadata: {
          originalFilename: file.name,
          duration,
          transcriptLength: transcript.length,
          cardsCreated: createdCards.length,
          ttsVoice: voice,
          ttsDuration: estimatedDuration,
          processedAt: new Date().toISOString()
        },
        status: 'COMPLETED'
      }
    })

    // Return TTS audio as response
    return new NextResponse(audioResponse, {
      headers: {
        'Content-Type': 'audio/mpeg',
        'Content-Length': audioResponse.length.toString(),
        'Content-Disposition': 'attachment; filename="study-summary.mp3"'
      }
    })

  } catch (error) {
    console.error('Audio processing error:', error)
    
    if (error instanceof Error && error.message.includes('too large')) {
      return NextResponse.json({ error: 'Audio file too large (max 25MB)' }, { status: 413 })
    }
    
    if (error instanceof Error && error.message.includes('format')) {
      return NextResponse.json({ error: 'Unsupported audio format' }, { status: 400 })
    }
    
    return NextResponse.json({ error: 'Failed to process audio' }, { status: 500 })
  }
}

async function generateSummaryFromTranscript(transcript: string, subjectName: string) {
  try {
    const prompt = `${STUDY_PROMPTS.AUDIO_SUMMARY}

Subject: ${subjectName}

Transcript:
${transcript.substring(0, 3000)}${transcript.length > 3000 ? '...' : ''}

Analyze this transcript and provide a structured summary.`

    const summary = await completeJSON(prompt)
    
    return {
      summary: summary.summary || 'Audio content summarized',
      keyPoints: summary.keyPoints || [],
      concepts: summary.concepts || [],
      difficulty: summary.difficulty || 2
    }
  } catch (error) {
    console.error('Summary generation error:', error)
    
    return {
      summary: 'Audio content processed and summarized',
      keyPoints: ['Key concepts extracted from audio'],
      concepts: [subjectName.toLowerCase()],
      difficulty: 2
    }
  }
}

async function generateCardsFromTranscript(transcript: string, subjectName: string) {
  try {
    const prompt = `${STUDY_PROMPTS.CARD_GENERATION}

Subject: ${subjectName}

Audio Transcript:
${transcript.substring(0, 3000)}${transcript.length > 3000 ? '...' : ''}

Generate 10-20 flashcards from this audio content. Focus on:
- Key concepts mentioned
- Important facts and relationships
- Problem-solving approaches discussed
- Clinical or real-world applications

Return a JSON array of cards.`

    const cards = await completeJSON(prompt)
    
    if (Array.isArray(cards)) {
      return cards.slice(0, 20).map(card => ({
        ...card,
        tags: card.tags || [subjectName.toLowerCase(), 'audio', 'transcript']
      }))
    }
    
    return []
  } catch (error) {
    console.error('Card generation from transcript error:', error)
    
    // Fallback: create simple cards from transcript chunks
    const sentences = transcript.split(/[.!?]+/).filter(s => s.trim().length > 20)
    return sentences.slice(0, 15).map((sentence, index) => ({
      type: 'short',
      prompt: {
        type: 'short',
        stem: `What was discussed about: "${sentence.trim().substring(0, 80)}..."?`,
        context: `From audio transcript in ${subjectName}`,
        choices: null,
        images: []
      },
      answer: {
        text: sentence.trim().substring(0, 150)
      },
      difficulty: 1,
      tags: [subjectName.toLowerCase(), 'audio', 'transcript', `sentence-${index + 1}`]
    }))
  }
}

function generateTTSScript(summary: any, cardCount: number): string {
  return `Here's your study summary from the audio you just recorded.

${summary.summary}

Key points to remember:
${summary.keyPoints.slice(0, 3).map((point: string, index: number) => `${index + 1}. ${point}`).join('\n')}

I've created ${cardCount} flashcards from your audio content. These will help reinforce the concepts you discussed.

Main concepts covered: ${summary.concepts.join(', ')}

This audio was processed and turned into study materials for your ${summary.difficulty >= 3 ? 'advanced' : summary.difficulty >= 2 ? 'intermediate' : 'beginner'} level learning.

Keep up the great work with your audio note-taking!`
}
