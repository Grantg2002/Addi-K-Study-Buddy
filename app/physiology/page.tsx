'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Heart, ChevronDown, Upload, BookOpen, Activity, Headphones } from 'lucide-react'

export default function PhysiologyPage() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-red-50 via-pink-50 to-rose-100">
      {/* Header */}
      <header className="bg-white/80 backdrop-blur-sm border-b border-gray-200 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center space-x-4">
              <Link href="/" className="flex items-center space-x-2 text-gray-600 hover:text-red-600 transition-colors">
                <ChevronDown className="w-4 h-4 rotate-90" />
                <span className="text-sm font-medium">Back to Classes</span>
              </Link>
              <div className="w-px h-6 bg-gray-300" />
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 bg-gradient-to-r from-red-500 to-pink-500 rounded-lg flex items-center justify-center">
                  <Heart className="w-6 h-6 text-white" />
                </div>
                <div>
                  <h1 className="text-xl font-bold text-gray-900">Physiology</h1>
                  <p className="text-sm text-gray-600">PSL 310 - Mechanisms & processes</p>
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
              <Heart className="w-8 h-8 text-red-500 mr-3" />
              <h3 className="text-lg font-semibold text-gray-900">Mechanisms</h3>
            </div>
            <p className="text-gray-600 mb-4">Study physiological mechanisms and regulatory pathways</p>
            <button className="w-full bg-red-500 hover:bg-red-600 text-white py-2 px-4 rounded-lg font-medium transition-colors">
              Start Studying
            </button>
          </div>

          <div className="bg-white/80 backdrop-blur-sm rounded-xl p-6 border border-gray-200 hover:shadow-lg transition-shadow">
            <div className="flex items-center mb-4">
              <Activity className="w-8 h-8 text-pink-500 mr-3" />
              <h3 className="text-lg font-semibold text-gray-900">Processes</h3>
            </div>
            <p className="text-gray-600 mb-4">Step-by-step physiological processes</p>
            <button className="w-full bg-pink-500 hover:bg-pink-600 text-white py-2 px-4 rounded-lg font-medium transition-colors">
              Start Studying
            </button>
          </div>

          <div className="bg-white/80 backdrop-blur-sm rounded-xl p-6 border border-gray-200 hover:shadow-lg transition-shadow">
            <div className="flex items-center mb-4">
              <BookOpen className="w-8 h-8 text-rose-500 mr-3" />
              <h3 className="text-lg font-semibold text-gray-900">Flashcards</h3>
            </div>
            <p className="text-gray-600 mb-4">Mechanism and process flashcards</p>
            <button className="w-full bg-rose-500 hover:bg-rose-600 text-white py-2 px-4 rounded-lg font-medium transition-colors">
              Start Studying
            </button>
          </div>

          <div className="bg-white/80 backdrop-blur-sm rounded-xl p-6 border border-gray-200 hover:shadow-lg transition-shadow">
            <div className="flex items-center mb-4">
              <Headphones className="w-8 h-8 text-purple-500 mr-3" />
              <h3 className="text-lg font-semibold text-gray-900">Audio Notes</h3>
            </div>
            <p className="text-gray-600 mb-4">Audio notes and narrated lectures</p>
            <button className="w-full bg-purple-500 hover:bg-purple-600 text-white py-2 px-4 rounded-lg font-medium transition-colors">
              Start Studying
            </button>
          </div>
        </div>

        <div className="mt-8 text-center">
          <div className="bg-white/80 backdrop-blur-sm rounded-xl p-8 border border-gray-200">
            <Upload className="w-16 h-16 text-gray-400 mx-auto mb-4" />
            <h3 className="text-2xl font-bold text-gray-900 mb-4">Upload Physiology Materials</h3>
            <p className="text-gray-600 mb-6">Upload lecture notes, diagrams, and study materials</p>
            <button className="bg-gradient-to-r from-red-500 to-pink-500 hover:from-red-600 hover:to-pink-600 text-white py-3 px-6 rounded-lg font-medium transition-all">
              <Upload className="w-5 h-5 inline mr-2" />
              Choose Files
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
