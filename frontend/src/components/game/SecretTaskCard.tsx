import { Card, CardContent } from '@/components/ui/card'
import { Target, Users, Sparkles } from 'lucide-react'

interface SecretTaskCardProps {
  taskText: string
  isPaired?: boolean
  partnerName?: string
  teamName?: string
}

export function SecretTaskCard({ taskText, isPaired, partnerName, teamName }: SecretTaskCardProps) {
  // Always show revealed state now (task_assignment phase removed)
  return (
    <Card className="overflow-hidden border-0 bg-white/[0.03] backdrop-blur-xl shadow-2xl">
      {/* Team Header - Purple gradient banner */}
      {isPaired && teamName && (
        <div className="relative bg-gradient-to-r from-violet-600/90 via-purple-600/90 to-indigo-600/90 px-6 py-5 backdrop-blur-sm">
          {/* Subtle shimmer overlay */}
          <div className="absolute inset-0 bg-gradient-to-r from-white/0 via-white/10 to-white/0"></div>

          <div className="relative flex flex-col items-center gap-2">
            <div className="flex items-center gap-2">
              <Users className="h-5 w-5 text-white/90" />
              <span className="text-xl font-bold text-white tracking-wide">
                {teamName}
              </span>
            </div>

            {partnerName && (
              <p className="text-purple-200/90 text-sm font-medium">
                partnered with <span className="text-white font-semibold">{partnerName}</span>
              </p>
            )}
          </div>
        </div>
      )}

      {/* Solo mode header */}
      {!isPaired && (
        <div className="bg-gradient-to-r from-violet-600/90 via-purple-600/90 to-indigo-600/90 px-6 py-4 backdrop-blur-sm">
          <div className="flex items-center justify-center gap-2">
            <Sparkles className="h-5 w-5 text-white/90" />
            <span className="text-lg font-bold text-white">Solo Mission</span>
          </div>
        </div>
      )}

      <CardContent className="p-0">
        {/* Mission Section */}
        <div className="px-6 py-8 text-center">
          {/* Mission Label */}
          <div className="flex items-center justify-center gap-2 mb-6">
            <div className="h-px flex-1 max-w-16 bg-gradient-to-r from-transparent to-purple-500/30"></div>
            <div className="flex items-center gap-2 px-4 py-1.5 rounded-full bg-purple-500/10 border border-purple-500/20 backdrop-blur-sm">
              <Target className="h-4 w-4 text-purple-400" />
              <span className="text-sm font-semibold text-purple-300 uppercase tracking-wider">Your Mission</span>
            </div>
            <div className="h-px flex-1 max-w-16 bg-gradient-to-l from-transparent to-purple-500/30"></div>
          </div>

          {/* Task Text - The star of the show */}
          <div className="relative">
            <p className="text-2xl md:text-3xl font-bold text-white leading-relaxed max-w-md mx-auto">
              {taskText}
            </p>
          </div>

          {/* Instructions */}
          <div className="mt-8 pt-6 border-t border-white/[0.05]">
            <p className="text-purple-300/90 text-sm font-medium mb-1">
              Complete this on as many players as possible
            </p>
            <p className="text-slate-500 text-xs max-w-sm mx-auto">
              Be subtle! The host will recall everyone when it's time to reveal results.
            </p>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
