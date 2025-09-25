import OpenAI from 'openai'

export interface VisionProvider {
  ocrImageToText(imageUrl: string): Promise<string>
  analyzeImage(imageUrl: string, prompt: string): Promise<string>
}

class OpenAIVisionProvider implements VisionProvider {
  private client: OpenAI
  private model: string

  constructor(apiKey: string, model: string) {
    this.client = new OpenAI({ apiKey })
    this.model = model
  }

  async ocrImageToText(imageUrl: string): Promise<string> {
    try {
      const response = await this.client.chat.completions.create({
        model: this.model,
        messages: [
          {
            role: 'user',
            content: [
              {
                type: 'text',
                text: 'Extract all text from this image. Return only the text content, preserving structure and formatting where possible.'
              },
              {
                type: 'image_url',
                image_url: { url: imageUrl }
              }
            ]
          }
        ],
        max_tokens: 1000
      })

      return response.choices[0]?.message?.content || ''
    } catch (error) {
      console.error('OpenAI vision OCR error:', error)
      throw new Error('Failed to extract text from image')
    }
  }

  async analyzeImage(imageUrl: string, prompt: string): Promise<string> {
    try {
      const response = await this.client.chat.completions.create({
        model: this.model,
        messages: [
          {
            role: 'user',
            content: [
              { type: 'text', text: prompt },
              { type: 'image_url', image_url: { url: imageUrl } }
            ]
          }
        ],
        max_tokens: 1000
      })

      return response.choices[0]?.message?.content || ''
    } catch (error) {
      console.error('OpenAI vision analysis error:', error)
      throw new Error('Failed to analyze image')
    }
  }
}

// Singleton instance
let visionProvider: VisionProvider | null = null

export function getVisionProvider(): VisionProvider {
  if (!visionProvider) {
    const apiKey = process.env.OPENAI_API_KEY
    const model = process.env.OPENAI_VISION_MODEL || 'gpt-4-vision-preview'
    
    if (!apiKey) {
      throw new Error('OPENAI_API_KEY is required for vision processing')
    }
    
    visionProvider = new OpenAIVisionProvider(apiKey, model)
  }
  
  return visionProvider
}

// Convenience functions
export async function ocrImageToText(imageUrl: string): Promise<string> {
  const provider = getVisionProvider()
  return provider.ocrImageToText(imageUrl)
}

export async function analyzeImage(imageUrl: string, prompt: string): Promise<string> {
  const provider = getVisionProvider()
  return provider.analyzeImage(imageUrl, prompt)
}

// Specialized image analysis prompts
export const IMAGE_PROMPTS = {
  ANATOMY_LABELING: `Analyze this anatomical image and identify:
- All visible structures and organs
- Spatial relationships between structures
- Any labels or annotations present
- Clinical significance of visible features

Return a structured analysis that can be used to generate anatomy flashcards.`,

  DIAGRAM_EXTRACTION: `Extract information from this diagram:
- All text labels and annotations
- Relationships between elements
- Flow directions or connections
- Key concepts illustrated

Provide a structured description suitable for creating educational content.`,

  EQUATION_EXTRACTION: `Extract mathematical content from this image:
- All equations and formulas
- Variable definitions
- Solution steps if shown
- Any accompanying text or explanations

Return the mathematical content in a structured format.`
}
