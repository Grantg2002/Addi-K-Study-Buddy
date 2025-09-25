// Provider adapters - centralized interface for all external services
export * from './llm'
export * from './vision'
export * from './stt'
export * from './tts'
export * from './embed'
export * from './mail'

// Provider configuration types
export interface ProviderConfig {
  openai?: {
    apiKey: string
    model: string
    visionModel: string
    embeddingModel: string
  }
  elevenlabs?: {
    apiKey: string
  }
  playht?: {
    apiKey: string
    userId: string
  }
  deepgram?: {
    apiKey: string
  }
  resend?: {
    apiKey: string
  }
  s3?: {
    bucket: string
    region: string
    accessKeyId: string
    secretAccessKey: string
  }
}

// Feature toggle configuration
export interface FeatureToggles {
  enableCron: boolean
  enableWeeklyEmail: boolean
  enableAudioProcessing: boolean
  enableSemanticSearch: boolean
  enableTelemetry: boolean
  enableVectorSearch: boolean
}

// Load configuration from environment
export function loadProviderConfig(): ProviderConfig {
  return {
    openai: {
      apiKey: process.env.OPENAI_API_KEY || '',
      model: process.env.OPENAI_MODEL || 'gpt-4-turbo-preview',
      visionModel: process.env.OPENAI_VISION_MODEL || 'gpt-4-vision-preview',
      embeddingModel: process.env.OPENAI_EMBEDDING_MODEL || 'text-embedding-3-small'
    },
    elevenlabs: {
      apiKey: process.env.ELEVENLABS_API_KEY || ''
    },
    playht: {
      apiKey: process.env.PLAYHT_API_KEY || '',
      userId: process.env.PLAYHT_USER_ID || ''
    },
    deepgram: {
      apiKey: process.env.DEEPGRAM_API_KEY || ''
    },
    resend: {
      apiKey: process.env.RESEND_API_KEY || ''
    },
    s3: {
      bucket: process.env.S3_BUCKET_NAME || '',
      region: process.env.S3_REGION || 'us-east-1',
      accessKeyId: process.env.AWS_ACCESS_KEY_ID || '',
      secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY || ''
    }
  }
}

export function loadFeatureToggles(): FeatureToggles {
  return {
    enableCron: process.env.ENABLE_CRON === 'true',
    enableWeeklyEmail: process.env.ENABLE_WEEKLY_EMAIL === 'true',
    enableAudioProcessing: process.env.ENABLE_AUDIO_PROCESSING === 'true',
    enableSemanticSearch: process.env.ENABLE_SEMANTIC_SEARCH === 'true',
    enableTelemetry: process.env.ENABLE_TELEMETRY === 'true',
    enableVectorSearch: process.env.ENABLE_VECTOR_SEARCH === 'true'
  }
}

// Provider availability checker
export function checkProviderAvailability(config: ProviderConfig): Record<string, boolean> {
  return {
    openai: !!config.openai?.apiKey,
    elevenlabs: !!config.elevenlabs?.apiKey,
    playht: !!config.playht?.apiKey && !!config.playht?.userId,
    deepgram: !!config.deepgram?.apiKey,
    resend: !!config.resend?.apiKey,
    s3: !!(config.s3?.bucket && config.s3?.accessKeyId && config.s3?.secretAccessKey)
  }
}
