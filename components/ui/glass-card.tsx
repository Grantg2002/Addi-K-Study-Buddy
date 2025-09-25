import React from 'react'
import Link from 'next/link'

interface GlassCardProps {
  title: string
  description: string
  color: string
  stats: {
    due: number
    new: number
    streak: number
  }
  href: string
}

export default function GlassCard({ title, description, color, stats, href }: GlassCardProps) {
  return (
    <Link href={href} className="group block">
      <div className="relative h-[300px] w-full rounded-3xl bg-gradient-to-br from-slate-800/50 to-slate-900/50 backdrop-blur-lg border border-white/10 shadow-2xl transition-all duration-500 ease-in-out hover:scale-105 hover:shadow-3xl">
        {/* Background gradient overlay */}
        <div className={`absolute inset-0 rounded-3xl bg-gradient-to-br ${color} opacity-20 group-hover:opacity-30 transition-opacity duration-300`} />
        
        {/* Content */}
        <div className="relative z-10 p-8 h-full flex flex-col justify-between">
          {/* Header */}
          <div>
            <h2 className="text-2xl font-bold text-white mb-2">{title}</h2>
            <p className="text-gray-300 text-sm leading-relaxed">{description}</p>
          </div>
          
          {/* Stats */}
          <div className="grid grid-cols-3 gap-4 mt-6">
            <div className="text-center">
              <div className="text-2xl font-bold text-white">{stats.due}</div>
              <div className="text-xs text-gray-400">Due Reviews</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-white">{stats.new}</div>
              <div className="text-xs text-gray-400">New Today</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-white">{stats.streak}</div>
              <div className="text-xs text-gray-400">Day Streak</div>
            </div>
          </div>
          
          {/* Progress ring */}
          <div className="mt-4">
            <div className="w-full h-2 bg-gray-700/50 rounded-full overflow-hidden">
              <div 
                className="h-full bg-gradient-to-r from-green-400 to-blue-500 rounded-full transition-all duration-1000 ease-out"
                style={{ width: `${(stats.streak / 30) * 100}%` }}
              />
            </div>
            <div className="text-xs text-gray-400 mt-1 text-center">
              {Math.round((stats.streak / 30) * 100)}% to monthly goal
            </div>
          </div>
        </div>
        
        {/* Decorative elements */}
        <div className="absolute top-4 right-4 w-12 h-12 rounded-full bg-white/10 backdrop-blur-sm flex items-center justify-center">
          <div className="w-6 h-6 rounded-full bg-gradient-to-br from-white/20 to-white/5" />
        </div>
        
        {/* Hover effect overlay */}
        <div className="absolute inset-0 rounded-3xl bg-gradient-to-br from-white/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
      </div>
    </Link>
  )
}
