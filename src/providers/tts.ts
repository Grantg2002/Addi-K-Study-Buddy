export interface TTSProvider {
  synthesizeSpeech(text: string, voice?: string): Promise<Buffer>
  getAvailableVoices(): Promise<string[]>
}

class ElevenLabsTTSProvider implements TTSProvider {
  private apiKey: string

  constructor(apiKey: string) {
    this.apiKey = apiKey
  }

  async synthesizeSpeech(text: string, voice: string = 'warm-narrator'): Promise<Buffer> {
    try {
      // Map our voice styles to ElevenLabs voice IDs
      const voiceMap: Record<string, string> = {
        'warm-narrator': 'EXAVITQu4vr4xnSDxMaL', // Bella
        'documentary': 'VR6AewLTigWG4xSOukaG', // Arnold
        'coach': 'pNInz6obpgDQGcFmaJgB' // Adam
      }

      const voiceId = voiceMap[voice] || voiceMap['warm-narrator']

      const response = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${voiceId}`, {
        method: 'POST',
        headers: {
          'Accept': 'audio/mpeg',
          'Content-Type': 'application/json',
          'xi-api-key': this.apiKey
        },
        body: JSON.stringify({
          text: text,
          model_id: 'eleven_monolingual_v1',
          voice_settings: {
            stability: 0.5,
            similarity_boost: 0.5
          }
        })
      })

      if (!response.ok) {
        throw new Error(`ElevenLabs API error: ${response.statusText}`)
      }

      const audioBuffer = await response.arrayBuffer()
      return Buffer.from(audioBuffer)
    } catch (error) {
      console.error('ElevenLabs TTS error:', error)
      throw new Error('Failed to synthesize speech')
    }
  }

  async getAvailableVoices(): Promise<string[]> {
    try {
      const response = await fetch('https://api.elevenlabs.io/v1/voices', {
        headers: {
          'xi-api-key': this.apiKey
        }
      })

      if (!response.ok) {
        throw new Error(`ElevenLabs API error: ${response.statusText}`)
      }

      const data = await response.json()
      return data.voices?.map((voice: any) => voice.name) || []
    } catch (error) {
      console.error('ElevenLabs voices error:', error)
      return ['warm-narrator', 'documentary', 'coach'] // Fallback
    }
  }
}

class PlayHTTTSProvider implements TTSProvider {
  private apiKey: string
  private userId: string

  constructor(apiKey: string, userId: string) {
    this.apiKey = apiKey
    this.userId = userId
  }

  async synthesizeSpeech(text: string, voice: string = 'warm-narrator'): Promise<Buffer> {
    try {
      // Map our voice styles to PlayHT voice IDs
      const voiceMap: Record<string, string> = {
        'warm-narrator': 'en-US-JennyNeural',
        'documentary': 'en-US-GuyNeural',
        'coach': 'en-US-BrianNeural'
      }

      const voiceId = voiceMap[voice] || voiceMap['warm-narrator']

      const response = await fetch('https://api.play.ht/api/v2/tts', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${this.apiKey}`,
          'X-USER-ID': this.userId,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          text: text,
          voice: voiceId,
          output_format: 'mp3',
          sample_rate: 24000
        })
      })

      if (!response.ok) {
        throw new Error(`PlayHT API error: ${response.statusText}`)
      }

      const data = await response.json()
      
      // Get the generated audio
      const audioResponse = await fetch(data.output_url)
      const audioBuffer = await audioResponse.arrayBuffer()
      
      return Buffer.from(audioBuffer)
    } catch (error) {
      console.error('PlayHT TTS error:', error)
      throw new Error('Failed to synthesize speech with PlayHT')
    }
  }

  async getAvailableVoices(): Promise<string[]> {
    return ['warm-narrator', 'documentary', 'coach']
  }
}

// Singleton instance
let ttsProvider: TTSProvider | null = null

export function getTTSProvider(): TTSProvider {
  if (!ttsProvider) {
    const provider = process.env.TTS_PROVIDER || 'elevenlabs'
    
    if (provider === 'playht') {
      const apiKey = process.env.PLAYHT_API_KEY
      const userId = process.env.PLAYHT_USER_ID
      
      if (!apiKey || !userId) {
        throw new Error('PLAYHT_API_KEY and PLAYHT_USER_ID are required')
      }
      
      ttsProvider = new PlayHTTTSProvider(apiKey, userId)
    } else {
      const apiKey = process.env.ELEVENLABS_API_KEY
      
      if (!apiKey) {
        throw new Error('ELEVENLABS_API_KEY is required')
      }
      
      ttsProvider = new ElevenLabsTTSProvider(apiKey)
    }
  }
  
  return ttsProvider
}

// Convenience functions
export async function synthesizeSpeech(text: string, voice?: string): Promise<Buffer> {
  const provider = getTTSProvider()
  return provider.synthesizeSpeech(text, voice)
}

export async function getAvailableVoices(): Promise<string[]> {
  const provider = getTTSProvider()
  return provider.getAvailableVoices()
}

// TTS utilities
export function validateTextLength(text: string): boolean {
  // Limit text length for TTS (max 5000 characters)
  if (text.length > 5000) {
    throw new Error('Text too long for TTS (max 5000 characters)')
  }
  
  if (text.length < 10) {
    throw new Error('Text too short for TTS (min 10 characters)')
  }
  
  return true
}

export function getEstimatedDuration(text: string): number {
  // Rough estimation: ~150 words per minute for TTS
  const words = text.split(/\s+/).length
  return Math.ceil(words / 2.5) // seconds
}
