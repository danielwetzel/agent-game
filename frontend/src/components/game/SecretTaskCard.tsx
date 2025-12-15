import { useState } from 'react'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Eye, Target, Users } from 'lucide-react'
import { cn } from '@/lib/utils'

interface SecretTaskCardProps {
  taskText: string
  isRevealed: boolean
  onReveal?: () => void
  isPaired?: boolean
  partnerName?: string
}

export function SecretTaskCard({ taskText, isRevealed, onReveal, isPaired, partnerName }: SecretTaskCardProps) {
  const [isFlipping, setIsFlipping] = useState(false)

  const handleReveal = () => {
    if (onReveal && !isRevealed) {
      setIsFlipping(true)
      setTimeout(() => {
        onReveal()
        setIsFlipping(false)
      }, 300)
    }
  }

  // Unrevealed state - Click to reveal
  if (!isRevealed) {
    return (
      <Card
        className={cn(
          "game-card border-purple-500/30 cursor-pointer transition-all hover:border-purple-500/50",
          isFlipping && "scale-95 opacity-80"
        )}
        onClick={handleReveal}
      >
        <CardContent className="py-12 text-center">
          <div className="flex items-center justify-center gap-3 mb-6">
            <div className="p-4 rounded-full bg-purple-500/20 border border-purple-500/30">
              <Eye className="h-8 w-8 text-purple-400" />
            </div>
          </div>

          <Badge className="mb-4 bg-purple-500/20 text-purple-400 border-purple-500/30 px-4 py-1">
            Secret Task
          </Badge>

          {isPaired && partnerName && (
            <Badge className="mb-4 ml-2 bg-pink-500/20 text-pink-400 border-pink-500/30 px-3 py-1">
              <Users className="h-3 w-3 mr-1" />
              with {partnerName}
            </Badge>
          )}

          <div className="space-y-4 mt-6">
            <p className="text-2xl font-bold text-purple-400">
              Tap to Reveal Your Mission
            </p>
            <p className="text-muted-foreground text-sm max-w-xs mx-auto">
              Your secret task awaits. Complete it on as many players as possible!
            </p>

            <Button
              size="lg"
              className="mt-6 bg-purple-500 hover:bg-purple-600"
              onClick={handleReveal}
            >
              <Eye className="h-4 w-4 mr-2" />
              Reveal Task
            </Button>
          </div>
        </CardContent>
      </Card>
    )
  }

  // Revealed state - Show the task
  return (
    <Card className="game-card border-green-500/30 animate-fade-in">
      <CardContent className="py-8 text-center">
        <div className="flex items-center justify-center gap-2 mb-4">
          <Badge className="bg-green-500/20 text-green-400 border-green-500/30 px-4 py-1">
            <Target className="h-3 w-3 mr-1" />
            Your Mission
          </Badge>

          {isPaired && partnerName && (
            <Badge className="bg-pink-500/20 text-pink-400 border-pink-500/30 px-3 py-1">
              <Users className="h-3 w-3 mr-1" />
              Team: {partnerName}
            </Badge>
          )}
        </div>

        {/* Task Text - Large and clear, no continuous animation */}
        <p className="text-2xl md:text-3xl font-bold text-foreground leading-relaxed max-w-md mx-auto my-6">
          {taskText}
        </p>

        {/* Instructions */}
        <div className="mt-6 space-y-2">
          <p className="text-green-400 text-sm font-medium">
            Do this task on as many players as possible
          </p>
          <p className="text-muted-foreground text-xs max-w-sm mx-auto">
            Be subtle! Return here when everyone is ready to reveal the results.
          </p>
        </div>
      </CardContent>
    </Card>
  )
}
