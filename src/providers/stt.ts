import OpenAI from 'openai'

export interface STTProvider {
  transcribeAudio(audioBuffer: Buffer, filename?: string): Promise<string>
}

class OpenAISTTProvider implements STTProvider {
  private client: OpenAI

  constructor(apiKey: string) {
    this.client = new OpenAI({ apiKey })
  }

  async transcribeAudio(audioBuffer: Buffer, filename: string = 'audio.m4a'): Promise<string> {
    try {
      const file = new File([audioBuffer], filename, { type: 'audio/m4a' })
      
      const response = await this.client.audio.transcriptions.create({
        file,
        model: 'whisper-1',
        response_format: 'text',
        language: 'en'
      })

      return response as string
    } catch (error) {
      console.error('OpenAI STT error:', error)
      throw new Error('Failed to transcribe audio')
    }
  }
}

class DeepgramSTTProvider implements STTProvider {
  private apiKey: string

  constructor(apiKey: string) {
    this.apiKey = apiKey
  }

  async transcribeAudio(audioBuffer: Buffer, filename: string = 'audio.m4a'): Promise<string> {
    try {
      const response = await fetch('https://api.deepgram.com/v1/listen', {
        method: 'POST',
        headers: {
          'Authorization': `Token ${this.apiKey}`,
          'Content-Type': 'audio/m4a'
        },
        body: audioBuffer
      })

      if (!response.ok) {
        throw new Error(`Deepgram API error: ${response.statusText}`)
      }

      const data = await response.json()
      return data.results?.channels?.[0]?.alternatives?.[0]?.transcript || ''
    } catch (error) {
      console.error('Deepgram STT error:', error)
      throw new Error('Failed to transcribe audio with Deepgram')
    }
  }
}

// Singleton instance
let sttProvider: STTProvider | null = null

export function getSTTProvider(): STTProvider {
  if (!sttProvider) {
    const provider = process.env.STT_PROVIDER || 'openai'
    
    if (provider === 'deepgram') {
      const apiKey = process.env.DEEPGRAM_API_KEY
      if (!apiKey) {
        throw new Error('DEEPGRAM_API_KEY is required')
      }
      sttProvider = new DeepgramSTTProvider(apiKey)
    } else {
      const apiKey = process.env.OPENAI_API_KEY
      if (!apiKey) {
        throw new Error('OPENAI_API_KEY is required for STT')
      }
      sttProvider = new OpenAISTTProvider(apiKey)
    }
  }
  
  return sttProvider
}

// Convenience function
export async function transcribeAudio(audioBuffer: Buffer, filename?: string): Promise<string> {
  const provider = getSTTProvider()
  return provider.transcribeAudio(audioBuffer, filename)
}

// Audio processing utilities
export function validateAudioFile(buffer: Buffer, filename: string): boolean {
  // Check file size (max 25MB for OpenAI)
  if (buffer.length > 25 * 1024 * 1024) {
    throw new Error('Audio file too large (max 25MB)')
  }

  // Check file extension
  const validExtensions = ['.m4a', '.mp3', '.wav', '.webm', '.mp4', '.mpga', '.mpeg']
  const ext = filename.toLowerCase().substring(filename.lastIndexOf('.'))
  
  if (!validExtensions.includes(ext)) {
    throw new Error(`Unsupported audio format: ${ext}`)
  }

  return true
}

export function getAudioDuration(buffer: Buffer): number {
  // Rough estimation - in production, use a proper audio library
  // This is a placeholder that assumes ~128kbps encoding
  const estimatedDuration = (buffer.length / (128 * 1024)) * 8
  return Math.max(estimatedDuration, 1) // Minimum 1 second
}
