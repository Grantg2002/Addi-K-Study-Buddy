import OpenAI from 'openai'

export interface EmbeddingProvider {
  embedText(text: string): Promise<number[]>
  embedBatch(texts: string[]): Promise<number[][]>
}

class OpenAIEmbeddingProvider implements EmbeddingProvider {
  private client: OpenAI
  private model: string

  constructor(apiKey: string, model: string) {
    this.client = new OpenAI({ apiKey })
    this.model = model
  }

  async embedText(text: string): Promise<number[]> {
    try {
      const response = await this.client.embeddings.create({
        model: this.model,
        input: text,
        encoding_format: 'float'
      })

      return response.data[0]?.embedding || []
    } catch (error) {
      console.error('OpenAI embedding error:', error)
      throw new Error('Failed to generate embedding')
    }
  }

  async embedBatch(texts: string[]): Promise<number[][]> {
    try {
      // OpenAI allows up to 2048 inputs per request
      const batchSize = 100
      const results: number[][] = []

      for (let i = 0; i < texts.length; i += batchSize) {
        const batch = texts.slice(i, i + batchSize)
        
        const response = await this.client.embeddings.create({
          model: this.model,
          input: batch,
          encoding_format: 'float'
        })

        const batchEmbeddings = response.data.map(item => item.embedding)
        results.push(...batchEmbeddings)
      }

      return results
    } catch (error) {
      console.error('OpenAI batch embedding error:', error)
      throw new Error('Failed to generate batch embeddings')
    }
  }
}

// Singleton instance
let embeddingProvider: EmbeddingProvider | null = null

export function getEmbeddingProvider(): EmbeddingProvider {
  if (!embeddingProvider) {
    const apiKey = process.env.OPENAI_API_KEY
    const model = process.env.OPENAI_EMBEDDING_MODEL || 'text-embedding-3-small'
    
    if (!apiKey) {
      throw new Error('OPENAI_API_KEY is required for embeddings')
    }
    
    embeddingProvider = new OpenAIEmbeddingProvider(apiKey, model)
  }
  
  return embeddingProvider
}

// Convenience functions
export async function embedText(text: string): Promise<number[]> {
  const provider = getEmbeddingProvider()
  return provider.embedText(text)
}

export async function embedBatch(texts: string[]): Promise<number[][]> {
  const provider = getEmbeddingProvider()
  return provider.embedBatch(texts)
}

// Embedding utilities
export function cosineSimilarity(a: number[], b: number[]): number {
  if (a.length !== b.length) {
    throw new Error('Vectors must have the same length')
  }

  let dotProduct = 0
  let normA = 0
  let normB = 0

  for (let i = 0; i < a.length; i++) {
    dotProduct += a[i] * b[i]
    normA += a[i] * a[i]
    normB += b[i] * b[i]
  }

  normA = Math.sqrt(normA)
  normB = Math.sqrt(normB)

  if (normA === 0 || normB === 0) {
    return 0
  }

  return dotProduct / (normA * normB)
}

export function chunkText(text: string, maxLength: number = 1000, overlap: number = 200): string[] {
  const chunks: string[] = []
  let start = 0

  while (start < text.length) {
    let end = start + maxLength
    
    // Try to break at sentence boundary
    if (end < text.length) {
      const lastPeriod = text.lastIndexOf('.', end)
      const lastNewline = text.lastIndexOf('\n', end)
      const breakPoint = Math.max(lastPeriod, lastNewline)
      
      if (breakPoint > start + maxLength * 0.5) {
        end = breakPoint + 1
      }
    }

    const chunk = text.slice(start, end).trim()
    if (chunk.length > 0) {
      chunks.push(chunk)
    }

    start = end - overlap
  }

  return chunks
}

export function extractKeywords(text: string, maxKeywords: number = 10): string[] {
  // Simple keyword extraction - in production, use a proper NLP library
  const words = text.toLowerCase()
    .replace(/[^\w\s]/g, ' ')
    .split(/\s+/)
    .filter(word => word.length > 3)
  
  const wordCounts: Record<string, number> = {}
  
  words.forEach(word => {
    wordCounts[word] = (wordCounts[word] || 0) + 1
  })
  
  return Object.entries(wordCounts)
    .sort(([, a], [, b]) => b - a)
    .slice(0, maxKeywords)
    .map(([word]) => word)
}

// Vector search utilities
export interface SearchResult {
  id: string
  content: string
  similarity: number
  metadata?: any
}

export function searchSimilar(
  queryEmbedding: number[],
  documents: Array<{ id: string; content: string; embedding: number[]; metadata?: any }>,
  topK: number = 5,
  threshold: number = 0.7
): SearchResult[] {
  const results = documents
    .map(doc => ({
      id: doc.id,
      content: doc.content,
      similarity: cosineSimilarity(queryEmbedding, doc.embedding),
      metadata: doc.metadata
    }))
    .filter(result => result.similarity >= threshold)
    .sort((a, b) => b.similarity - a.similarity)
    .slice(0, topK)

  return results
}
