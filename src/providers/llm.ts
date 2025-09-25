import OpenAI from 'openai'

export interface LLMCompletionOptions {
  maxTokens?: number
  temperature?: number
  systemPrompt?: string
}

export interface LLMProvider {
  completeText(prompt: string, options?: LLMCompletionOptions): Promise<string>
  completeJSON<T = any>(prompt: string, schema?: any, options?: LLMCompletionOptions): Promise<T>
}

class OpenAIProvider implements LLMProvider {
  private client: OpenAI
  private model: string

  constructor(apiKey: string, model: string) {
    this.client = new OpenAI({ apiKey })
    this.model = model
  }

  async completeText(prompt: string, options: LLMCompletionOptions = {}): Promise<string> {
    const { systemPrompt, maxTokens = 1000, temperature = 0.7 } = options

    try {
      const response = await this.client.chat.completions.create({
        model: this.model,
        messages: [
          ...(systemPrompt ? [{ role: 'system' as const, content: systemPrompt }] : []),
          { role: 'user' as const, content: prompt }
        ],
        max_tokens: maxTokens,
        temperature
      })

      return response.choices[0]?.message?.content || ''
    } catch (error) {
      console.error('OpenAI text completion error:', error)
      throw new Error('Failed to complete text generation')
    }
  }

  async completeJSON<T = any>(prompt: string, schema?: any, options: LLMCompletionOptions = {}): Promise<T> {
    const { systemPrompt, maxTokens = 1000, temperature = 0.3 } = options

    try {
      const response = await this.client.chat.completions.create({
        model: this.model,
        messages: [
          ...(systemPrompt ? [{ role: 'system' as const, content: systemPrompt }] : []),
          { role: 'user' as const, content: prompt }
        ],
        max_tokens: maxTokens,
        temperature,
        response_format: { type: 'json_object' }
      })

      const content = response.choices[0]?.message?.content || '{}'
      return JSON.parse(content) as T
    } catch (error) {
      console.error('OpenAI JSON completion error:', error)
      throw new Error('Failed to complete JSON generation')
    }
  }
}

// Singleton instance
let llmProvider: LLMProvider | null = null

export function getLLMProvider(): LLMProvider {
  if (!llmProvider) {
    const apiKey = process.env.OPENAI_API_KEY
    const model = process.env.OPENAI_MODEL || 'gpt-4-turbo-preview'
    
    if (!apiKey) {
      throw new Error('OPENAI_API_KEY is required')
    }
    
    llmProvider = new OpenAIProvider(apiKey, model)
  }
  
  return llmProvider
}

// Convenience functions
export async function completeText(prompt: string, options?: LLMCompletionOptions): Promise<string> {
  const provider = getLLMProvider()
  return provider.completeText(prompt, options)
}

export async function completeJSON<T = any>(prompt: string, schema?: any, options?: LLMCompletionOptions): Promise<T> {
  const provider = getLLMProvider()
  return provider.completeJSON<T>(prompt, schema, options)
}

// Specialized prompts for study assistant
export const STUDY_PROMPTS = {
  CARD_GENERATION: `You are an expert educational content creator. Generate flashcards from the provided text.

For each card, create:
- A clear, testable question or prompt
- A concise, accurate answer
- Appropriate difficulty level (1-3)
- Relevant tags

Focus on:
- Key concepts and mechanisms
- Important facts and relationships
- Problem-solving approaches
- Clinical correlations (for medical content)

Return a JSON array of cards with this structure:
[
  {
    "type": "short|mcq|numeric|image-label",
    "prompt": {
      "type": "short",
      "stem": "Question text",
      "context": "Additional context",
      "choices": null,
      "images": []
    },
    "answer": {
      "text": "Answer text"
    },
    "difficulty": 1,
    "tags": ["tag1", "tag2"]
  }
]`,

  AUDIO_SUMMARY: `Summarize this audio transcript into key study points.

Extract:
- Main concepts and themes
- Important facts and relationships
- Key mechanisms or processes
- Clinical or real-world applications

Return a JSON object with:
{
  "summary": "Brief overview of the content",
  "keyPoints": ["Point 1", "Point 2", "Point 3"],
  "concepts": ["concept1", "concept2"],
  "difficulty": 1-3
}`,

  PHYSICS_SEQUENCE: `Generate a physics problem sequence: worked example → faded example → independent problem.

For the topic: {topic} at difficulty level {difficulty}

Return JSON with:
{
  "worked": {
    "stem": "Problem statement",
    "givens": {"var1": value1, "var2": value2},
    "equation": "F = ma",
    "steps": ["Step 1", "Step 2", "Step 3"],
    "answer": {"value": 5.0, "units": "m/s", "method": "kinematic equation"}
  },
  "faded": {
    "stem": "Similar problem statement",
    "givens": {"var1": value1, "var2": value2},
    "equation": "F = ma",
    "steps": ["Step 1", "[Solve this step]", "Step 3"],
    "answer": {"value": 5.0, "units": "m/s", "method": "kinematic equation"}
  },
  "independent": {
    "stem": "New problem statement",
    "givens": {"var1": value1, "var2": value2},
    "equation": "F = ma",
    "steps": [],
    "answer": {"value": 5.0, "units": "m/s", "method": "kinematic equation"}
  }
}`
}
