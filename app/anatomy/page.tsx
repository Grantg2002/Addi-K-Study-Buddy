'use client'

import { useState } from 'react'
import { motion } from 'framer-motion'
import { 
  Target,
  Upload,
  BookOpen,
  Settings,
  Menu,
  X,
  ChevronDown,
  Download,
  Share2,
  Plus,
  Search,
  Eye,
  RotateCcw,
  ZoomIn,
  Layers,
  Activity,
  Clock,
  CheckCircle,
  Brain,
  Zap
} from 'lucide-react'
import Link from 'next/link'

interface StudyMaterial {
  id: string
  title: string
  type: 'model' | 'diagram' | 'flashcard' | 'notes'
  system: string
  difficulty: 'easy' | 'medium' | 'hard'
  views: number
  lastStudied?: Date
  progress?: number
}

const mockMaterials: StudyMaterial[] = [
  {
    id: '1',
    title: '3D Heart Model - Chambers & Valves',
    type: 'model',
    system: 'Cardiovascular',
    difficulty: 'easy',
    views: 45,
    lastStudied: new Date('2024-01-15'),
    progress: 90
  },
  {
    id: '2',
    title: 'Muscular System - Upper Body',
    type: 'diagram',
    system: 'Muscular',
    difficulty: 'medium',
    views: 32,
    progress: 65
  },
  {
    id: '3',
    title: 'Nervous System - Brain Structures',
    type: 'model',
    system: 'Nervous',
    difficulty: 'hard',
    views: 28,
    progress: 40
  },
  {
    id: '4',
    title: 'Skeletal System - Axial Skeleton',
    type: 'diagram',
    system: 'Skeletal',
    difficulty: 'medium',
    views: 67,
    lastStudied: new Date('2024-01-14'),
    progress: 85
  }
]

const bodySystems = [
  'Cardiovascular', 'Nervous', 'Muscular', 'Skeletal', 
  'Respiratory', 'Digestive', 'Urinary', 'Reproductive',
  'Endocrine', 'Lymphatic', 'Integumentary'
]

export default function AnatomyPage() {
  const [isMenuOpen, setIsMenuOpen] = useState(false)
  const [activeView, setActiveView] = useState<'models' | 'diagrams' | 'flashcards' | 'upload'>('models')
  const [selectedSystem, setSelectedSystem] = useState('All Systems')

  const menuItems = [
    { id: 'models', label: '3D Models', icon: Layers },
    { id: 'diagrams', label: 'Diagrams', icon: Target },
    { id: 'flashcards', label: 'Flashcards', icon: BookOpen },
    { id: 'upload', label: 'Upload Files', icon: Upload }
  ]

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-cyan-50 to-indigo-100">
      {/* Header */}
      <header className="bg-white/80 backdrop-blur-sm border-b border-gray-200 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center space-x-4">
              <Link href="/" className="flex items-center space-x-2 text-gray-600 hover:text-blue-600 transition-colors">
                <ChevronDown className="w-4 h-4 rotate-90" />
                <span className="text-sm font-medium">Back to Classes</span>
              </Link>
              <div className="w-px h-6 bg-gray-300" />
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 bg-gradient-to-r from-blue-500 to-cyan-500 rounded-lg flex items-center justify-center">
                  <Target className="w-6 h-6 text-white" />
                </div>
                <div>
                  <h1 className="text-xl font-bold text-gray-900">Anatomy</h1>
                  <p className="text-sm text-gray-600">Visual learning & 3D exploration</p>
                </div>
              </div>
            </div>
            
            {/* Mobile Menu Button */}
            <button
              onClick={() => setIsMenuOpen(!isMenuOpen)}
              className="md:hidden p-2 hover:bg-gray-100 rounded-lg"
            >
              {isMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex gap-8">
          {/* Sidebar Navigation */}
          <aside className={`${isMenuOpen ? 'block' : 'hidden'} md:block w-64 bg-white/80 backdrop-blur-sm rounded-xl shadow-sm border border-gray-200 p-6 h-fit sticky top-24`}>
            <nav className="space-y-2">
              {menuItems.map((item) => {
                const Icon = item.icon
                return (
                  <button
                    key={item.id}
                    onClick={() => {
                      setActiveView(item.id as any)
                      setIsMenuOpen(false)
                    }}
                    className={`w-full flex items-center space-x-3 px-4 py-3 rounded-lg text-left transition-colors ${
                      activeView === item.id
                        ? 'bg-blue-100 text-blue-700 border border-blue-200'
                        : 'text-gray-600 hover:bg-gray-100'
                    }`}
                  >
                    <Icon className="w-5 h-5" />
                    <span className="font-medium">{item.label}</span>
                  </button>
                )
              })}
            </nav>

            {/* System Filter */}
            <div className="mt-8 p-4 bg-gradient-to-r from-blue-50 to-cyan-50 rounded-lg border border-blue-200">
              <h3 className="font-semibold text-gray-900 mb-3 flex items-center">
                <Target className="w-4 h-4 mr-2 text-blue-600" />
                Body Systems
              </h3>
              <select
                value={selectedSystem}
                onChange={(e) => setSelectedSystem(e.target.value)}
                className="w-full p-2 border border-gray-300 rounded-lg text-sm"
              >
                <option value="All Systems">All Systems</option>
                {bodySystems.map((system) => (
                  <option key={system} value={system}>
                    {system}
                  </option>
                ))}
              </select>
              <p className="text-xs text-gray-600 mt-2">
                Filter by anatomical system
              </p>
            </div>
          </aside>

          {/* Main Content */}
          <main className="flex-1">
            {/* Page Header */}
            <div className="mb-8">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h2 className="text-3xl font-bold text-gray-900 mb-2">
                    {menuItems.find(item => item.id === activeView)?.label}
                  </h2>
                  <p className="text-gray-600">
                    {activeView === 'models' && 'Interactive 3D anatomical models and structures'}
                    {activeView === 'diagrams' && 'Detailed anatomical diagrams and visualizations'}
                    {activeView === 'flashcards' && 'Anatomy flashcards with visual recognition'}
                    {activeView === 'upload' && 'Upload anatomical images and diagrams'}
                  </p>
                </div>
                <div className="flex space-x-3">
                  <button className="btn-secondary">
                    <Search className="w-4 h-4 mr-2" />
                    Search
                  </button>
                  <button className="btn-primary">
                    <Plus className="w-4 h-4 mr-2" />
                    Add New
                  </button>
                </div>
              </div>

              {/* Progress Stats */}
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
                <div className="bg-white/80 backdrop-blur-sm rounded-lg p-4 border border-gray-200">
                  <div className="flex items-center">
                    <Layers className="w-8 h-8 text-blue-500 mr-3" />
                    <div>
                      <p className="text-2xl font-bold text-gray-900">11</p>
                      <p className="text-sm text-gray-600">Systems</p>
                    </div>
                  </div>
                </div>
                <div className="bg-white/80 backdrop-blur-sm rounded-lg p-4 border border-gray-200">
                  <div className="flex items-center">
                    <Eye className="w-8 h-8 text-cyan-500 mr-3" />
                    <div>
                      <p className="text-2xl font-bold text-gray-900">45</p>
                      <p className="text-sm text-gray-600">3D Models</p>
                    </div>
                  </div>
                </div>
                <div className="bg-white/80 backdrop-blur-sm rounded-lg p-4 border border-gray-200">
                  <div className="flex items-center">
                    <Target className="w-8 h-8 text-indigo-500 mr-3" />
                    <div>
                      <p className="text-2xl font-bold text-gray-900">234</p>
                      <p className="text-sm text-gray-600">Structures</p>
                    </div>
                  </div>
                </div>
                <div className="bg-white/80 backdrop-blur-sm rounded-lg p-4 border border-gray-200">
                  <div className="flex items-center">
                    <Clock className="w-8 h-8 text-purple-500 mr-3" />
                    <div>
                      <p className="text-2xl font-bold text-gray-900">6.8h</p>
                      <p className="text-sm text-gray-600">Study Time</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Content Based on Active View */}
            {activeView === 'models' && (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {mockMaterials.filter(m => m.type === 'model').map((material, index) => (
                  <motion.div
                    key={material.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.1 }}
                    className="bg-white/80 backdrop-blur-sm rounded-xl p-6 border border-gray-200 hover:shadow-lg transition-shadow"
                  >
                    <div className="aspect-video bg-gradient-to-br from-blue-100 to-cyan-100 rounded-lg mb-4 flex items-center justify-center">
                      <div className="text-center">
                        <Layers className="w-12 h-12 text-blue-600 mx-auto mb-2" />
                        <p className="text-sm text-blue-700 font-medium">3D Interactive Model</p>
                      </div>
                    </div>
                    <div className="space-y-3">
                      <div>
                        <h3 className="text-lg font-semibold text-gray-900">{material.title}</h3>
                        <p className="text-sm text-gray-600">{material.system} System</p>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                          material.difficulty === 'easy' ? 'bg-green-100 text-green-800' :
                          material.difficulty === 'medium' ? 'bg-yellow-100 text-yellow-800' :
                          'bg-red-100 text-red-800'
                        }`}>
                          {material.difficulty}
                        </span>
                        <span className="text-sm text-gray-600">{material.views} views</span>
                      </div>
                      <div className="flex items-center space-x-2">
                        <button className="flex-1 bg-blue-500 hover:bg-blue-600 text-white py-2 px-3 rounded-lg text-sm font-medium transition-colors">
                          <Eye className="w-4 h-4 inline mr-1" />
                          View 3D
                        </button>
                        <button className="p-2 hover:bg-gray-100 rounded-lg">
                          <Download className="w-4 h-4 text-gray-600" />
                        </button>
                        <button className="p-2 hover:bg-gray-100 rounded-lg">
                          <Share2 className="w-4 h-4 text-gray-600" />
                        </button>
                      </div>
                    </div>
                  </motion.div>
                ))}
              </div>
            )}

            {activeView === 'diagrams' && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {mockMaterials.filter(m => m.type === 'diagram').map((material, index) => (
                  <motion.div
                    key={material.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.1 }}
                    className="bg-white/80 backdrop-blur-sm rounded-xl border border-gray-200 hover:shadow-lg transition-shadow overflow-hidden"
                  >
                    <div className="aspect-video bg-gradient-to-br from-blue-100 to-cyan-100 flex items-center justify-center">
                      <div className="text-center">
                        <Target className="w-16 h-16 text-blue-600 mx-auto mb-2" />
                        <p className="text-lg text-blue-700 font-medium">Anatomical Diagram</p>
                        <p className="text-sm text-blue-600">Interactive labeling</p>
                      </div>
                    </div>
                    <div className="p-6">
                      <div className="space-y-3">
                        <div>
                          <h3 className="text-lg font-semibold text-gray-900">{material.title}</h3>
                          <p className="text-sm text-gray-600">{material.system} System</p>
                        </div>
                        <div className="flex items-center justify-between">
                          <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                            material.difficulty === 'easy' ? 'bg-green-100 text-green-800' :
                            material.difficulty === 'medium' ? 'bg-yellow-100 text-yellow-800' :
                            'bg-red-100 text-red-800'
                          }`}>
                            {material.difficulty}
                          </span>
                          <span className="text-sm text-gray-600">{material.views} views</span>
                        </div>
                        <div className="flex items-center space-x-2">
                          <button className="flex-1 bg-blue-500 hover:bg-blue-600 text-white py-2 px-3 rounded-lg text-sm font-medium transition-colors">
                            <ZoomIn className="w-4 h-4 inline mr-1" />
                            Study Diagram
                          </button>
                          <button className="p-2 hover:bg-gray-100 rounded-lg">
                            <Download className="w-4 h-4 text-gray-600" />
                          </button>
                          <button className="p-2 hover:bg-gray-100 rounded-lg">
                            <Share2 className="w-4 h-4 text-gray-600" />
                          </button>
                        </div>
                      </div>
                    </div>
                  </motion.div>
                ))}
              </div>
            )}

            {activeView === 'flashcards' && (
              <div className="text-center py-16">
                <div className="w-24 h-24 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-6">
                  <BookOpen className="w-12 h-12 text-blue-600" />
                </div>
                <h3 className="text-2xl font-bold text-gray-900 mb-4">Anatomy Flashcards</h3>
                <p className="text-gray-600 mb-8">Visual recognition and labeling flashcards coming soon!</p>
                <button className="btn-primary">
                  <Target className="w-4 h-4 mr-2" />
                  Start Recognition Practice
                </button>
              </div>
            )}

            {activeView === 'upload' && (
              <div className="text-center py-16">
                <div className="w-24 h-24 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-6">
                  <Upload className="w-12 h-12 text-blue-600" />
                </div>
                <h3 className="text-2xl font-bold text-gray-900 mb-4">Upload Anatomy Materials</h3>
                <p className="text-gray-600 mb-8">Upload anatomical images, diagrams, and study materials</p>
                <button className="btn-primary">
                  <Upload className="w-4 h-4 mr-2" />
                  Choose Files
                </button>
              </div>
            )}
          </main>
        </div>
      </div>
    </div>
  )
}
