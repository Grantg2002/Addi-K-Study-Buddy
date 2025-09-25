import GlassCard from '@/components/ui/glass-card'

export default function Home() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 flex items-center justify-center p-4">
      <div className="max-w-6xl mx-auto">
        <div className="text-center mb-12">
          <h1 className="text-6xl font-bold text-white mb-4 animate-fade-in">
            Hey Addi! 👋
          </h1>
          <p className="text-xl text-gray-300 animate-slide-up">
            Your AI Study Buddy is ready to help you master your courses
          </p>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 max-w-4xl mx-auto">
          <GlassCard 
            title="Physiology"
            description="PSL 310 - Pre-health professionals"
            color="from-red-500 to-pink-500"
            stats={{ due: 12, new: 5, streak: 7 }}
            href="/physiology"
          />
          
          <GlassCard 
            title="Anatomy"
            description="Visual learning & structure identification"
            color="from-blue-500 to-cyan-500"
            stats={{ due: 8, new: 3, streak: 12 }}
            href="/anatomy"
          />
          
          <GlassCard 
            title="Physics"
            description="Formula derivation & problem solving"
            color="from-green-500 to-emerald-500"
            stats={{ due: 15, new: 7, streak: 5 }}
            href="/physics"
          />
        </div>
        
        <div className="text-center mt-12">
          <p className="text-gray-400 animate-pulse-slow">
            Ready to start your study session? Choose a subject above! 📚
          </p>
        </div>
      </div>
    </div>
  )
}
