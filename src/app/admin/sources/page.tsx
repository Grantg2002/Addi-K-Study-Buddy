'use client'

import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { 
  FileText, 
  Image, 
  FileAudio, 
  Table,
  CheckCircle,
  XCircle,
  Clock,
  AlertTriangle,
  RefreshCw
} from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'

interface ContentSource {
  id: string
  type: string
  url: string
  status: string
  metadata: any
  createdAt: string
  updatedAt: string
  subject: {
    name: string
  }
  docChunks?: Array<{
    id: string
    content: string
    createdAt: string
  }>
}

export default function AdminSourcesPage() {
  const [sources, setSources] = useState<ContentSource[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [selectedStatus, setSelectedStatus] = useState<string>('all')

  useEffect(() => {
    loadSources()
  }, [selectedStatus])

  const loadSources = async () => {
    setIsLoading(true)
    try {
      const response = await fetch(`/api/admin/sources?status=${selectedStatus}`)
      const data = await response.json()
      setSources(data.sources || [])
    } catch (error) {
      console.error('Failed to load sources:', error)
    } finally {
      setIsLoading(false)
    }
  }

  const getTypeIcon = (type: string) => {
    switch (type.toLowerCase()) {
      case 'pdf': return <FileText className="w-5 h-5" />
      case 'image': return <Image className="w-5 h-5" />
      case 'audio': return <FileAudio className="w-5 h-5" />
      case 'excel': case 'csv': return <Table className="w-5 h-5" />
      default: return <FileText className="w-5 h-5" />
    }
  }

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'COMPLETED': return <CheckCircle className="w-5 h-5 text-green-600" />
      case 'PROCESSING': return <Clock className="w-5 h-5 text-blue-600" />
      case 'FAILED': return <XCircle className="w-5 h-5 text-red-600" />
      case 'PENDING': return <AlertTriangle className="w-5 h-5 text-yellow-600" />
      default: return <AlertTriangle className="w-5 h-5 text-gray-600" />
    }
  }

  const getStatusBadge = (status: string) => {
    const variants = {
      'COMPLETED': 'default',
      'PROCESSING': 'secondary',
      'FAILED': 'destructive',
      'PENDING': 'outline'
    } as const

    return (
      <Badge variant={variants[status as keyof typeof variants] || 'outline'}>
        {status.toLowerCase()}
      </Badge>
    )
  }

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes'
    const k = 1024
    const sizes = ['Bytes', 'KB', 'MB', 'GB']
    const i = Math.floor(Math.log(bytes) / Math.log(k))
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    })
  }

  if (isLoading) {
    return (
      <div className="max-w-6xl mx-auto py-8">
        <div className="animate-pulse space-y-6">
          <div className="h-8 bg-muted rounded w-1/3"></div>
          <div className="space-y-4">
            {[...Array(5)].map((_, i) => (
              <div key={i} className="h-24 bg-muted rounded"></div>
            ))}
          </div>
        </div>
      </div>
    )
  }

  const statusCounts = sources.reduce((acc, source) => {
    acc[source.status] = (acc[source.status] || 0) + 1
    return acc
  }, {} as Record<string, number>)

  const totalChunks = sources.reduce((sum, source) => sum + (source.docChunks?.length || 0), 0)

  return (
    <div className="max-w-6xl mx-auto py-8 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Content Sources</h1>
          <p className="text-muted-foreground">
            Monitor uploaded files and their processing status
          </p>
        </div>
        <Button onClick={loadSources} variant="outline">
          <RefreshCw className="w-4 h-4 mr-2" />
          Refresh
        </Button>
      </div>

      {/* Summary Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Total Sources</p>
                <p className="text-2xl font-bold">{sources.length}</p>
              </div>
              <FileText className="w-8 h-8 text-muted-foreground" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Completed</p>
                <p className="text-2xl font-bold text-green-600">{statusCounts.COMPLETED || 0}</p>
              </div>
              <CheckCircle className="w-8 h-8 text-green-600" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Processing</p>
                <p className="text-2xl font-bold text-blue-600">{statusCounts.PROCESSING || 0}</p>
              </div>
              <Clock className="w-8 h-8 text-blue-600" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Document Chunks</p>
                <p className="text-2xl font-bold">{totalChunks}</p>
              </div>
              <FileText className="w-8 h-8 text-muted-foreground" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Sources List */}
      <Card>
        <CardHeader>
          <CardTitle>Source Files</CardTitle>
        </CardHeader>
        <CardContent>
          <Tabs value={selectedStatus} onValueChange={setSelectedStatus}>
            <TabsList>
              <TabsTrigger value="all">All ({sources.length})</TabsTrigger>
              <TabsTrigger value="COMPLETED">Completed ({statusCounts.COMPLETED || 0})</TabsTrigger>
              <TabsTrigger value="PROCESSING">Processing ({statusCounts.PROCESSING || 0})</TabsTrigger>
              <TabsTrigger value="FAILED">Failed ({statusCounts.FAILED || 0})</TabsTrigger>
              <TabsTrigger value="PENDING">Pending ({statusCounts.PENDING || 0})</TabsTrigger>
            </TabsList>

            <TabsContent value={selectedStatus} className="mt-6">
              <div className="space-y-4">
                {sources.map((source, index) => (
                  <motion.div
                    key={source.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.05 }}
                    className="flex items-center justify-between p-4 border rounded-lg hover:bg-muted/50 transition-colors"
                  >
                    <div className="flex items-center space-x-4">
                      {getTypeIcon(source.type)}
                      <div>
                        <h3 className="font-medium">{source.subject.name}</h3>
                        <p className="text-sm text-muted-foreground">
                          {source.type} • {source.url.split('/').pop()}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          Uploaded {formatDate(source.createdAt)}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center space-x-4">
                      <div className="text-right">
                        <div className="flex items-center space-x-2">
                          {getStatusIcon(source.status)}
                          {getStatusBadge(source.status)}
                        </div>
                        {source.docChunks && source.docChunks.length > 0 && (
                          <p className="text-xs text-muted-foreground mt-1">
                            {source.docChunks.length} chunks
                          </p>
                        )}
                        {source.metadata?.cardsCreated && (
                          <p className="text-xs text-muted-foreground">
                            {source.metadata.cardsCreated} cards created
                          </p>
                        )}
                      </div>
                    </div>
                  </motion.div>
                ))}

                {sources.length === 0 && (
                  <div className="text-center py-12">
                    <FileText className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
                    <h3 className="text-lg font-semibold mb-2">No sources found</h3>
                    <p className="text-muted-foreground">
                      {selectedStatus === 'all' 
                        ? 'No content sources have been uploaded yet.'
                        : `No sources with status "${selectedStatus.toLowerCase()}" found.`
                      }
                    </p>
                  </div>
                )}
              </div>
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>
    </div>
  )
}
