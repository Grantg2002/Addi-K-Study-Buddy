import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/db'

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const status = searchParams.get('status') || 'all'

    // Build where clause
    const whereClause: any = {
      userId: session.user.id
    }

    if (status !== 'all') {
      whereClause.status = status
    }

    const sources = await prisma.contentSource.findMany({
      where: whereClause,
      include: {
        subject: {
          select: {
            name: true
          }
        },
        docChunks: {
          select: {
            id: true,
            content: true,
            createdAt: true
          },
          orderBy: {
            createdAt: 'desc'
          }
        }
      },
      orderBy: {
        createdAt: 'desc'
      }
    })

    return NextResponse.json({
      sources: sources.map(source => ({
        id: source.id,
        type: source.type,
        url: source.url,
        status: source.status,
        metadata: source.metadata,
        createdAt: source.createdAt.toISOString(),
        updatedAt: source.updatedAt.toISOString(),
        subject: source.subject,
        docChunks: source.docChunks.map(chunk => ({
          id: chunk.id,
          content: chunk.content.substring(0, 100) + (chunk.content.length > 100 ? '...' : ''),
          createdAt: chunk.createdAt.toISOString()
        }))
      }))
    })

  } catch (error) {
    console.error('Sources fetch error:', error)
    return NextResponse.json({ error: 'Failed to fetch sources' }, { status: 500 })
  }
}
