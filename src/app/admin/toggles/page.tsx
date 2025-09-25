'use client'

import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { 
  Settings, 
  CheckCircle, 
  XCircle, 
  AlertTriangle,
  Key,
  ToggleLeft,
  ToggleRight
} from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'

interface ProviderStatus {
  name: string
  enabled: boolean
  required: boolean
  description: string
  category: 'core' | 'optional' | 'feature'
}

interface FeatureToggle {
  name: string
  enabled: boolean
  description: string
  category: string
}

export default function AdminTogglesPage() {
  const [providerStatus, setProviderStatus] = useState<ProviderStatus[]>([])
  const [featureToggles, setFeatureToggles] = useState<FeatureToggle[]>([])
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    loadToggleStatus()
  }, [])

  const loadToggleStatus = async () => {
    setIsLoading(true)
    try {
      const response = await fetch('/api/admin/toggles')
      const data = await response.json()
      setProviderStatus(data.providers || [])
      setFeatureToggles(data.features || [])
    } catch (error) {
      console.error('Failed to load toggle status:', error)
    } finally {
      setIsLoading(false)
    }
  }

  const getStatusIcon = (enabled: boolean, required: boolean) => {
    if (enabled) {
      return <CheckCircle className="w-5 h-5 text-green-600" />
    } else if (required) {
      return <XCircle className="w-5 h-5 text-red-600" />
    } else {
      return <ToggleLeft className="w-5 h-5 text-gray-400" />
    }
  }

  const getStatusBadge = (enabled: boolean, required: boolean) => {
    if (enabled) {
      return <Badge variant="default" className="bg-green-600">Configured</Badge>
    } else if (required) {
      return <Badge variant="destructive">Required</Badge>
    } else {
      return <Badge variant="secondary">Optional</Badge>
    }
  }

  const getCategoryIcon = (category: string) => {
    switch (category) {
      case 'core': return <Key className="w-4 h-4" />
      case 'optional': return <Settings className="w-4 h-4" />
      case 'feature': return <ToggleRight className="w-4 h-4" />
      default: return <Settings className="w-4 h-4" />
    }
  }

  if (isLoading) {
    return (
      <div className="max-w-6xl mx-auto py-8">
        <div className="animate-pulse space-y-6">
          <div className="h-8 bg-muted rounded w-1/3"></div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {[...Array(6)].map((_, i) => (
              <div key={i} className="h-32 bg-muted rounded"></div>
            ))}
          </div>
        </div>
      </div>
    )
  }

  const coreProviders = providerStatus.filter(p => p.category === 'core')
  const optionalProviders = providerStatus.filter(p => p.category === 'optional')
  const coreFeatures = featureToggles.filter(f => f.category === 'core')
  const optionalFeatures = featureToggles.filter(f => f.category === 'optional')

  return (
    <div className="max-w-6xl mx-auto py-8 space-y-8">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold flex items-center">
          <Settings className="w-8 h-8 mr-3" />
          Feature Toggles & Provider Status
        </h1>
        <p className="text-muted-foreground mt-2">
          Monitor which services are configured and which features are enabled
        </p>
      </div>

      {/* Core Providers */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center">
            <Key className="w-5 h-5 mr-2" />
            Core Providers
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {coreProviders.map((provider, index) => (
              <motion.div
                key={provider.name}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.1 }}
                className="flex items-center justify-between p-4 border rounded-lg"
              >
                <div className="flex items-center space-x-3">
                  {getStatusIcon(provider.enabled, provider.required)}
                  <div>
                    <h3 className="font-medium">{provider.name}</h3>
                    <p className="text-sm text-muted-foreground">{provider.description}</p>
                  </div>
                </div>
                <div className="text-right">
                  {getStatusBadge(provider.enabled, provider.required)}
                </div>
              </motion.div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Optional Providers */}
      {optionalProviders.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <Settings className="w-5 h-5 mr-2" />
              Optional Providers
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {optionalProviders.map((provider, index) => (
                <motion.div
                  key={provider.name}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.1 }}
                  className="flex items-center justify-between p-4 border rounded-lg"
                >
                  <div className="flex items-center space-x-3">
                    {getStatusIcon(provider.enabled, provider.required)}
                    <div>
                      <h3 className="font-medium">{provider.name}</h3>
                      <p className="text-sm text-muted-foreground">{provider.description}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    {getStatusBadge(provider.enabled, provider.required)}
                  </div>
                </motion.div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Feature Toggles */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center">
            <ToggleRight className="w-5 h-5 mr-2" />
            Feature Toggles
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {featureToggles.map((feature, index) => (
              <motion.div
                key={feature.name}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: index * 0.05 }}
                className="flex items-center justify-between p-4 border rounded-lg"
              >
                <div className="flex items-center space-x-3">
                  <div className={`w-3 h-3 rounded-full ${feature.enabled ? 'bg-green-500' : 'bg-gray-300'}`} />
                  <div>
                    <h3 className="font-medium">{feature.name}</h3>
                    <p className="text-sm text-muted-foreground">{feature.description}</p>
                  </div>
                </div>
                <div className="flex items-center space-x-2">
                  <Badge variant={feature.enabled ? "default" : "secondary"}>
                    {feature.enabled ? 'Enabled' : 'Disabled'}
                  </Badge>
                  <Badge variant="outline">
                    {feature.category}
                  </Badge>
                </div>
              </motion.div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Configuration Status */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center">
            <AlertTriangle className="w-5 h-5 mr-2" />
            Configuration Status
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {coreProviders.filter(p => !p.enabled).length > 0 && (
              <div className="p-4 bg-red-50 border border-red-200 rounded-lg">
                <h4 className="font-medium text-red-800 mb-2">Required Providers Missing</h4>
                <p className="text-sm text-red-700">
                  The following core providers need to be configured: {
                    coreProviders.filter(p => !p.enabled).map(p => p.name).join(', ')
                  }
                </p>
              </div>
            )}
            
            {coreProviders.every(p => p.enabled) && (
              <div className="p-4 bg-green-50 border border-green-200 rounded-lg">
                <h4 className="font-medium text-green-800 mb-2">All Core Providers Configured</h4>
                <p className="text-sm text-green-700">
                  Your application is ready to use all core features.
                </p>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Actions */}
      <div className="flex justify-between">
        <Button variant="outline" onClick={loadToggleStatus}>
          Refresh Status
        </Button>
        <div className="space-x-2">
          <Button variant="outline" onClick={() => window.open('/env.example', '_blank')}>
            View .env.example
          </Button>
          <Button onClick={() => window.location.href = '/admin/sources'}>
            View Content Sources
          </Button>
        </div>
      </div>
    </div>
  )
}
