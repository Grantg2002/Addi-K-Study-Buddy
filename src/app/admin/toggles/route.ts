import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { loadProviderConfig, loadFeatureToggles, checkProviderAvailability } from '@/src/providers'

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Load configuration
    const config = loadProviderConfig()
    const toggles = loadFeatureToggles()
    const availability = checkProviderAvailability(config)

    // Define provider information
    const providers = [
      {
        name: 'OpenAI (Text)',
        enabled: availability.openai,
        required: true,
        description: 'Text generation and completion',
        category: 'core' as const
      },
      {
        name: 'OpenAI (Vision)',
        enabled: availability.openai,
        required: false,
        description: 'Image analysis and OCR',
        category: 'optional' as const
      },
      {
        name: 'OpenAI (Embeddings)',
        enabled: availability.openai,
        required: false,
        description: 'Vector embeddings for semantic search',
        category: 'optional' as const
      },
      {
        name: 'ElevenLabs',
        enabled: availability.elevenlabs,
        required: false,
        description: 'Text-to-speech synthesis',
        category: 'optional' as const
      },
      {
        name: 'PlayHT',
        enabled: availability.playht,
        required: false,
        description: 'Alternative text-to-speech service',
        category: 'optional' as const
      },
      {
        name: 'Deepgram',
        enabled: availability.deepgram,
        required: false,
        description: 'Speech-to-text transcription',
        category: 'optional' as const
      },
      {
        name: 'Resend',
        enabled: availability.resend,
        required: false,
        description: 'Email delivery service',
        category: 'optional' as const
      },
      {
        name: 'AWS S3',
        enabled: availability.s3,
        required: false,
        description: 'File storage service',
        category: 'optional' as const
      }
    ]

    // Define feature toggles
    const features = [
      {
        name: 'CRON Jobs',
        enabled: toggles.enableCron,
        description: 'Automated scheduled tasks',
        category: 'core'
      },
      {
        name: 'Weekly Email Digests',
        enabled: toggles.enableWeeklyEmail,
        description: 'Automated weekly study summaries',
        category: 'feature'
      },
      {
        name: 'Audio Processing',
        enabled: toggles.enableAudioProcessing,
        description: 'Audio transcription and TTS',
        category: 'feature'
      },
      {
        name: 'Semantic Search',
        enabled: toggles.enableSemanticSearch,
        description: 'Vector-based content search',
        category: 'feature'
      },
      {
        name: 'Telemetry',
        enabled: toggles.enableTelemetry,
        description: 'Learning analytics and model training',
        category: 'feature'
      },
      {
        name: 'Vector Search',
        enabled: toggles.enableVectorSearch,
        description: 'PostgreSQL vector extension',
        category: 'feature'
      }
    ]

    return NextResponse.json({
      providers,
      features,
      summary: {
        totalProviders: providers.length,
        configuredProviders: providers.filter(p => p.enabled).length,
        requiredProviders: providers.filter(p => p.required).length,
        configuredRequired: providers.filter(p => p.required && p.enabled).length,
        totalFeatures: features.length,
        enabledFeatures: features.filter(f => f.enabled).length
      }
    })

  } catch (error) {
    console.error('Toggle status error:', error)
    return NextResponse.json({ error: 'Failed to load toggle status' }, { status: 500 })
  }
}
