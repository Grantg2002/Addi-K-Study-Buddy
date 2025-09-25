'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Calculator, ChevronDown, Upload, BookOpen, Zap, FileText } from 'lucide-react'

export default function PhysicsPage() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-green-50 via-emerald-50 to-teal-100">
      {/* Header */}
      <header className="bg-white/80 backdrop-blur-sm border-b border-gray-200 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center space-x-4">
              <Link href="/" className="flex items-center space-x-2 text-gray-600 hover:text-green-600 transition-colors">
                <ChevronDown className="w-4 h-4 rotate-90" />
                <span className="text-sm font-medium">Back to Classes</span>
              </Link>
              <div className="w-px h-6 bg-gray-300" />
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 bg-gradient-to-r from-green-500 to-emerald-500 rounded-lg flex items-center justify-center">
                  <Calculator className="w-6 h-6 text-white" />
                </div>
                <div>
                  <h1 className="text-xl font-bold text-gray-900">Physics</h1>
                  <p className="text-sm text-gray-600">Formula derivation & problem solving</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <div className="bg-white/80 backdrop-blur-sm rounded-xl p-6 border border-gray-200 hover:shadow-lg transition-shadow">
            <div className="flex items-center mb-4">
              <Calculator className="w-8 h-8 text-green-500 mr-3" />
              <h3 className="text-lg font-semibold text-gray-900">Problem Solving</h3>
            </div>
            <p className="text-gray-600 mb-4">Work through physics problems step by step</p>
            <button className="w-full bg-green-500 hover:bg-green-600 text-white py-2 px-4 rounded-lg font-medium transition-colors">
              Start Solving
            </button>
          </div>

          <div className="bg-white/80 backdrop-blur-sm rounded-xl p-6 border border-gray-200 hover:shadow-lg transition-shadow">
            <div className="flex items-center mb-4">
              <Zap className="w-8 h-8 text-emerald-500 mr-3" />
              <h3 className="text-lg font-semibold text-gray-900">Formula Derivation</h3>
            </div>
            <p className="text-gray-600 mb-4">Learn how formulas are derived and applied</p>
            <button className="w-full bg-emerald-500 hover:bg-emerald-600 text-white py-2 px-4 rounded-lg font-medium transition-colors">
              Start Learning
            </button>
          </div>

          <div className="bg-white/80 backdrop-blur-sm rounded-xl p-6 border border-gray-200 hover:shadow-lg transition-shadow">
            <div className="flex items-center mb-4">
              <BookOpen className="w-8 h-8 text-teal-500 mr-3" />
              <h3 className="text-lg font-semibold text-gray-900">Flashcards</h3>
            </div>
            <p className="text-gray-600 mb-4">Physics concepts and formula flashcards</p>
            <button className="w-full bg-teal-500 hover:bg-teal-600 text-white py-2 px-4 rounded-lg font-medium transition-colors">
              Start Studying
            </button>
          </div>

          <div className="bg-white/80 backdrop-blur-sm rounded-xl p-6 border border-gray-200 hover:shadow-lg transition-shadow">
            <div className="flex items-center mb-4">
              <FileText className="w-8 h-8 text-cyan-500 mr-3" />
              <h3 className="text-lg font-semibold text-gray-900">Practice Problems</h3>
            </div>
            <p className="text-gray-600 mb-4">Word problems and application exercises</p>
            <button className="w-full bg-cyan-500 hover:bg-cyan-600 text-white py-2 px-4 rounded-lg font-medium transition-colors">
              Start Practicing
            </button>
          </div>
        </div>

        <div className="mt-8 text-center">
          <div className="bg-white/80 backdrop-blur-sm rounded-xl p-8 border border-gray-200">
            <Upload className="w-16 h-16 text-gray-400 mx-auto mb-4" />
            <h3 className="text-2xl font-bold text-gray-900 mb-4">Upload Physics Materials</h3>
            <p className="text-gray-600 mb-6">Upload problem sets, formulas, and study materials</p>
            <button className="bg-gradient-to-r from-green-500 to-emerald-500 hover:from-green-600 hover:to-emerald-600 text-white py-3 px-6 rounded-lg font-medium transition-all">
              <Upload className="w-5 h-5 inline mr-2" />
              Choose Files
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
