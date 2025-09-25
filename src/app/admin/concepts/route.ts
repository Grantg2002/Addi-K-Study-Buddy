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
    const sort = searchParams.get('sort') || 'attempts'

    let orderBy: any = {}
    switch (sort) {
      case 'accuracy':
        orderBy = {
          stats: {
            _count: 'desc'
          }
        }
        break
      case 'name':
        orderBy = {
          name: 'asc'
        }
        break
      default: // 'attempts'
        orderBy = {
          stats: {
            _count: 'desc'
          }
        }
    }

    const concepts = await prisma.concept.findMany({
      where: {
        userId: session.user.id
      },
      include: {
        subject: {
          select: {
            name: true
          }
        },
        stats: {
          orderBy: {
            lastUpdated: 'desc'
          }
        }
      },
      orderBy
    })

    return NextResponse.json({
      concepts: concepts.map(concept => ({
        id: concept.id,
        name: concept.name,
        subject: concept.subject,
        stats: concept.stats.map(stat => ({
          accuracy: stat.accuracy,
          totalAttempts: stat.totalAttempts,
          correctCount: stat.correctCount,
          lastUpdated: stat.lastUpdated.toISOString()
        }))
      }))
    })

  } catch (error) {
    console.error('Concepts fetch error:', error)
    return NextResponse.json({ error: 'Failed to fetch concepts' }, { status: 500 })
  }
}
