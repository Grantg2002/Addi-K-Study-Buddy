import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/db'
import { embedText, searchSimilar } from '@/src/providers/embed'
import { z } from 'zod'

const searchSchema = z.object({
  query: z.string().min(3),
  subjectId: z.string().optional(),
  topK: z.number().min(1).max(20).default(5),
  threshold: z.number().min(0).max(1).default(0.7)
})

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    const validatedData = searchSchema.parse(body)

    // Generate embedding for the query
    const queryEmbedding = await embedText(validatedData.query)

    // Get document chunks to search
    const whereClause: any = {
      userId: session.user.id
    }

    if (validatedData.subjectId) {
      whereClause.subjectId = validatedData.subjectId
    }

    const chunks = await prisma.docChunk.findMany({
      where: whereClause,
      include: {
        source: {
          select: {
            id: true,
            type: true,
            url: true
          }
        },
        subject: {
          select: {
            name: true
          }
        }
      }
    })

    if (chunks.length === 0) {
      return NextResponse.json({
        results: [],
        totalChunks: 0,
        query: validatedData.query
      })
    }

    // Convert chunks to search format
    const documents = chunks.map(chunk => {
      let embedding: number[] = []
      
      if (chunk.embedding) {
        // Convert bytes back to number array
        const buffer = Buffer.from(chunk.embedding)
        const floatArray = new Float32Array(buffer.buffer)
        embedding = Array.from(floatArray)
      } else if (chunk.embeddingVec) {
        // Parse string representation
        try {
          embedding = JSON.parse(chunk.embeddingVec)
        } catch (error) {
          console.warn('Failed to parse embedding vector:', error)
        }
      }

      return {
        id: chunk.id,
        content: chunk.content,
        embedding,
        metadata: {
          ...chunk.metadata,
          source: chunk.source,
          subject: chunk.subject
        }
      }
    }).filter(doc => doc.embedding.length > 0)

    // Perform similarity search
    const results = searchSimilar(
      queryEmbedding,
      documents,
      validatedData.topK,
      validatedData.threshold
    )

    // Format results
    const formattedResults = results.map(result => ({
      id: result.id,
      content: result.content.substring(0, 300) + (result.content.length > 300 ? '...' : ''),
      similarity: Math.round(result.similarity * 100) / 100,
      metadata: result.metadata
    }))

    return NextResponse.json({
      results: formattedResults,
      totalChunks: chunks.length,
      searchableChunks: documents.length,
      query: validatedData.query,
      threshold: validatedData.threshold
    })

  } catch (error) {
    console.error('Semantic search error:', error)
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: 'Invalid request data' }, { status: 400 })
    }
    return NextResponse.json({ error: 'Failed to perform semantic search' }, { status: 500 })
  }
}

// GET endpoint for simple search (without embeddings)
export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const query = searchParams.get('q')
    const subjectId = searchParams.get('subjectId')
    const limit = parseInt(searchParams.get('limit') || '10')

    if (!query) {
      return NextResponse.json({ error: 'Query parameter required' }, { status: 400 })
    }

    const whereClause: any = {
      userId: session.user.id,
      content: {
        contains: query,
        mode: 'insensitive'
      }
    }

    if (subjectId) {
      whereClause.subjectId = subjectId
    }

    const chunks = await prisma.docChunk.findMany({
      where: whereClause,
      include: {
        source: {
          select: {
            id: true,
            type: true,
            url: true
          }
        },
        subject: {
          select: {
            name: true
          }
        }
      },
      orderBy: { createdAt: 'desc' },
      take: limit
    })

    const results = chunks.map(chunk => ({
      id: chunk.id,
      content: chunk.content.substring(0, 200) + (chunk.content.length > 200 ? '...' : ''),
      metadata: {
        ...chunk.metadata,
        source: chunk.source,
        subject: chunk.subject
      }
    }))

    return NextResponse.json({
      results,
      query,
      totalResults: results.length
    })

  } catch (error) {
    console.error('Simple search error:', error)
    return NextResponse.json({ error: 'Failed to perform search' }, { status: 500 })
  }
}
