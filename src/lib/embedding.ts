// Embedding utilities - merged with provider functionality
export * from '@/src/providers/embed'

// Additional embedding-specific utilities
export interface EmbeddingConfig {
  dimension: number
  model: string
  chunkSize: number
  overlap: number
}

export const DEFAULT_EMBEDDING_CONFIG: EmbeddingConfig = {
  dimension: 1536, // OpenAI text-embedding-3-small
  model: 'text-embedding-3-small',
  chunkSize: 1000,
  overlap: 200
}

export function validateEmbeddingDimension(embedding: number[], expectedDimension: number = 1536): boolean {
  return embedding.length === expectedDimension
}

export function normalizeEmbedding(embedding: number[]): number[] {
  const magnitude = Math.sqrt(embedding.reduce((sum, val) => sum + val * val, 0))
  return embedding.map(val => val / magnitude)
}

export function euclideanDistance(a: number[], b: number[]): number {
  if (a.length !== b.length) {
    throw new Error('Vectors must have the same length')
  }
  
  let sum = 0
  for (let i = 0; i < a.length; i++) {
    const diff = a[i] - b[i]
    sum += diff * diff
  }
  
  return Math.sqrt(sum)
}

export function manhattanDistance(a: number[], b: number[]): number {
  if (a.length !== b.length) {
    throw new Error('Vectors must have the same length')
  }
  
  let sum = 0
  for (let i = 0; i < a.length; i++) {
    sum += Math.abs(a[i] - b[i])
  }
  
  return sum
}
