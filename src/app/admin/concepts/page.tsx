'use client'

import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { 
  Brain, 
  TrendingUp, 
  TrendingDown,
  Target,
  BarChart3,
  RefreshCw
} from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'

interface Concept {
  id: string
  name: string
  subject: {
    name: string
  }
  stats: Array<{
    accuracy: number
    totalAttempts: number
    correctCount: number
    lastUpdated: string
  }>
}

export default function AdminConceptsPage() {
  const [concepts, setConcepts] = useState<Concept[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [sortBy, setSortBy] = useState<'accuracy' | 'attempts' | 'name'>('attempts')

  useEffect(() => {
    loadConcepts()
  }, [sortBy])

  const loadConcepts = async () => {
    setIsLoading(true)
    try {
      const response = await fetch(`/api/admin/concepts?sort=${sortBy}`)
      const data = await response.json()
      setConcepts(data.concepts || [])
    } catch (error) {
      console.error('Failed to load concepts:', error)
    } finally {
      setIsLoading(false)
    }
  }

  const getAccuracyColor = (accuracy: number) => {
    if (accuracy >= 80) return 'text-green-600'
    if (accuracy >= 60) return 'text-yellow-600'
    return 'text-red-600'
  }

  const getAccuracyBadge = (accuracy: number) => {
    let variant: "default" | "secondary" | "destructive" | "outline" = "outline"
    if (accuracy >= 80) variant = "default"
    else if (accuracy >= 60) variant = "secondary"
    else variant = "destructive"

    return (
      <Badge variant={variant}>
        {Math.round(accuracy)}%
      </Badge>
    )
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    })
  }

  if (isLoading) {
    return (
      <div className="max-w-6xl mx-auto py-8">
        <div className="animate-pulse space-y-6">
          <div className="h-8 bg-muted rounded w-1/3"></div>
          <div className="space-y-4">
            {[...Array(8)].map((_, i) => (
              <div key={i} className="h-20 bg-muted rounded"></div>
            ))}
          </div>
        </div>
      </div>
    )
  }

  const totalConcepts = concepts.length
  const totalAttempts = concepts.reduce((sum, concept) => 
    sum + concept.stats.reduce((statSum, stat) => statSum + stat.totalAttempts, 0), 0)
  const avgAccuracy = concepts.length > 0 
    ? concepts.reduce((sum, concept) => 
        sum + concept.stats.reduce((statSum, stat) => statSum + stat.accuracy, 0) / concept.stats.length, 0) / concepts.length
    : 0

  const highAccuracyConcepts = concepts.filter(concept => 
    concept.stats.some(stat => stat.accuracy >= 80)).length
  const lowAccuracyConcepts = concepts.filter(concept => 
    concept.stats.some(stat => stat.accuracy < 60)).length

  return (
    <div className="max-w-6xl mx-auto py-8 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Concept Analytics</h1>
          <p className="text-muted-foreground">
            Monitor learning performance by concept and subject
          </p>
        </div>
        <div className="flex space-x-2">
          <select 
            value={sortBy} 
            onChange={(e) => setSortBy(e.target.value as any)}
            className="px-3 py-2 border rounded-md"
          >
            <option value="attempts">Sort by Attempts</option>
            <option value="accuracy">Sort by Accuracy</option>
            <option value="name">Sort by Name</option>
          </select>
          <Button onClick={loadConcepts} variant="outline">
            <RefreshCw className="w-4 h-4 mr-2" />
            Refresh
          </Button>
        </div>
      </div>

      {/* Summary Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Total Concepts</p>
                <p className="text-2xl font-bold">{totalConcepts}</p>
              </div>
              <Brain className="w-8 h-8 text-muted-foreground" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Avg Accuracy</p>
                <p className="text-2xl font-bold">{Math.round(avgAccuracy)}%</p>
              </div>
              <Target className="w-8 h-8 text-muted-foreground" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Total Attempts</p>
                <p className="text-2xl font-bold">{totalAttempts}</p>
              </div>
              <BarChart3 className="w-8 h-8 text-muted-foreground" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">High Accuracy</p>
                <p className="text-2xl font-bold text-green-600">{highAccuracyConcepts}</p>
              </div>
              <TrendingUp className="w-8 h-8 text-green-600" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Concepts List */}
      <Card>
        <CardHeader>
          <CardTitle>Concept Performance</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {concepts.map((concept, index) => (
              <motion.div
                key={concept.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.05 }}
                className="p-4 border rounded-lg hover:bg-muted/50 transition-colors"
              >
                <div className="flex items-center justify-between mb-3">
                  <div>
                    <h3 className="font-medium">{concept.name}</h3>
                    <p className="text-sm text-muted-foreground">{concept.subject.name}</p>
                  </div>
                  <div className="flex items-center space-x-2">
                    {concept.stats.map((stat, statIndex) => (
                      <div key={statIndex} className="text-right">
                        <div className="flex items-center space-x-2">
                          <span className={`text-lg font-bold ${getAccuracyColor(stat.accuracy)}`}>
                            {Math.round(stat.accuracy)}%
                          </span>
                          {getAccuracyBadge(stat.accuracy)}
                        </div>
                        <p className="text-xs text-muted-foreground">
                          {stat.totalAttempts} attempts
                        </p>
                      </div>
                    ))}
                  </div>
                </div>

                {concept.stats.map((stat, statIndex) => (
                  <div key={statIndex} className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <span>Performance</span>
                      <span>{stat.correctCount}/{stat.totalAttempts} correct</span>
                    </div>
                    <Progress value={stat.accuracy} className="h-2" />
                    <div className="flex justify-between text-xs text-muted-foreground">
                      <span>Last updated: {formatDate(stat.lastUpdated)}</span>
                      <span>Success rate: {Math.round((stat.correctCount / stat.totalAttempts) * 100)}%</span>
                    </div>
                  </div>
                ))}
              </motion.div>
            ))}

            {concepts.length === 0 && (
              <div className="text-center py-12">
                <Brain className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
                <h3 className="text-lg font-semibold mb-2">No concepts found</h3>
                <p className="text-muted-foreground">
                  Concepts will appear here as you study and the system learns from your performance.
                </p>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Performance Insights */}
      {concepts.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Performance Insights</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <h4 className="font-medium mb-3 flex items-center">
                  <TrendingUp className="w-4 h-4 mr-2 text-green-600" />
                  Strong Areas
                </h4>
                <div className="space-y-2">
                  {concepts
                    .filter(concept => concept.stats.some(stat => stat.accuracy >= 80))
                    .slice(0, 5)
                    .map(concept => (
                      <div key={concept.id} className="flex justify-between items-center">
                        <span className="text-sm">{concept.name}</span>
                        <Badge variant="default">
                          {Math.round(concept.stats[0]?.accuracy || 0)}%
                        </Badge>
                      </div>
                    ))}
                </div>
              </div>

              <div>
                <h4 className="font-medium mb-3 flex items-center">
                  <TrendingDown className="w-4 h-4 mr-2 text-red-600" />
                  Areas for Improvement
                </h4>
                <div className="space-y-2">
                  {concepts
                    .filter(concept => concept.stats.some(stat => stat.accuracy < 60))
                    .slice(0, 5)
                    .map(concept => (
                      <div key={concept.id} className="flex justify-between items-center">
                        <span className="text-sm">{concept.name}</span>
                        <Badge variant="destructive">
                          {Math.round(concept.stats[0]?.accuracy || 0)}%
                        </Badge>
                      </div>
                    ))}
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
