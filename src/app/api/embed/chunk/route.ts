import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/db'
import { embedBatch, chunkText, extractKeywords } from '@/src/providers/embed'
import { z } from 'zod'

const chunkSchema = z.object({
  subjectId: z.string(),
  content: z.string().min(100),
  sourceId: z.string().optional(),
  metadata: z.record(z.any()).optional()
})

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    const validatedData = chunkSchema.parse(body)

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

    // Verify source exists if provided
    if (validatedData.sourceId) {
      const source = await prisma.contentSource.findFirst({
        where: {
          id: validatedData.sourceId,
          userId: session.user.id
        }
      })

      if (!source) {
        return NextResponse.json({ error: 'Source not found' }, { status: 404 })
      }
    }

    // Chunk the content
    const chunks = chunkText(validatedData.content, 1000, 200)
    
    if (chunks.length === 0) {
      return NextResponse.json({ error: 'No content chunks generated' }, { status: 400 })
    }

    // Generate embeddings for all chunks
    const embeddings = await embedBatch(chunks)

    if (embeddings.length !== chunks.length) {
      return NextResponse.json({ error: 'Embedding generation failed' }, { status: 500 })
    }

    // Store chunks and embeddings
    const createdChunks = []
    for (let i = 0; i < chunks.length; i++) {
      const chunk = chunks[i]
      const embedding = embeddings[i]
      
      // Convert embedding to bytes for storage
      const embeddingBytes = Buffer.from(new Float32Array(embedding).buffer)
      
      // Convert to string format for pgvector (if enabled)
      const embeddingVec = `[${embedding.join(',')}]`
      
      // Extract keywords from chunk
      const keywords = extractKeywords(chunk, 5)
      
      const docChunk = await prisma.docChunk.create({
        data: {
          userId: session.user.id,
          subjectId: validatedData.subjectId,
          sourceId: validatedData.sourceId,
          content: chunk,
          embedding: embeddingBytes,
          embeddingVec: embeddingVec,
          metadata: {
            ...validatedData.metadata,
            chunkIndex: i,
            totalChunks: chunks.length,
            keywords,
            wordCount: chunk.split(/\s+/).length,
            createdAt: new Date().toISOString()
          }
        }
      })

      createdChunks.push({
        id: docChunk.id,
        chunkIndex: i,
        wordCount: chunk.split(/\s+/).length,
        keywords
      })
    }

    return NextResponse.json({
      chunksCreated: createdChunks.length,
      totalWords: chunks.reduce((sum, chunk) => sum + chunk.split(/\s+/).length, 0),
      chunks: createdChunks
    })

  } catch (error) {
    console.error('Chunk embedding error:', error)
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: 'Invalid request data' }, { status: 400 })
    }
    return NextResponse.json({ error: 'Failed to process chunks' }, { status: 500 })
  }
}

// GET endpoint to retrieve chunks for a subject
export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const subjectId = searchParams.get('subjectId')
    const limit = parseInt(searchParams.get('limit') || '50')

    if (!subjectId) {
      return NextResponse.json({ error: 'Subject ID required' }, { status: 400 })
    }

    const chunks = await prisma.docChunk.findMany({
      where: {
        userId: session.user.id,
        subjectId
      },
      include: {
        source: {
          select: {
            id: true,
            type: true,
            url: true,
            status: true
          }
        }
      },
      orderBy: { createdAt: 'desc' },
      take: limit
    })

    return NextResponse.json({
      chunks: chunks.map(chunk => ({
        id: chunk.id,
        content: chunk.content.substring(0, 200) + (chunk.content.length > 200 ? '...' : ''),
        metadata: chunk.metadata,
        source: chunk.source,
        createdAt: chunk.createdAt
      }))
    })

  } catch (error) {
    console.error('Get chunks error:', error)
    return NextResponse.json({ error: 'Failed to retrieve chunks' }, { status: 500 })
  }
}
