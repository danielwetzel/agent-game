import { useEffect, useState } from 'react'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { ChevronLeft, ChevronRight, Trophy, Target, Users } from 'lucide-react'
import { Player, RevealViewState } from '@/types'
import { cn } from '@/lib/utils'

interface PlayerReveal {
  playerId: string
  playerName: string
  playerEmoji: string
  taskText: string
  trickedPlayerIds: string[]
  isPaired?: boolean
  partnerId?: string
  partnerName?: string
  partnerEmoji?: string
  teamName?: string
}

interface RevealViewProps {
  reveals: PlayerReveal[]
  currentIndex: number
  totalReveals: number
  onNext: () => void
  onPrevious: () => void
  players: Player[]
  isHost: boolean
  viewState: RevealViewState
}

export function RevealView({
  reveals,
  currentIndex,
  totalReveals,
  onNext,
  onPrevious,
  players,
  isHost,
  viewState
}: RevealViewProps) {
  const [displayCount, setDisplayCount] = useState(0)

  const currentReveal = reveals[currentIndex]
  const isFirst = currentIndex === 0
  const isLast = currentIndex === totalReveals - 1

  // Find winner(s) - highest trick count
  const maxTricks = Math.max(...reveals.map(r => r.trickedPlayerIds.length))
  const winners = reveals.filter(r => r.trickedPlayerIds.length === maxTricks)

  // Animate the tricks count when it changes (only once, not continuous)
  useEffect(() => {
    if (viewState !== 'reveal' || !currentReveal) return

    setDisplayCount(0)
    const actualCount = currentReveal.trickedPlayerIds.length
    const duration = 800
    const steps = 20
    const increment = actualCount / steps
    const stepDuration = duration / steps

    let current = 0
    const timer = setInterval(() => {
      current += increment
      if (current >= actualCount) {
        setDisplayCount(actualCount)
        clearInterval(timer)
      } else {
        setDisplayCount(Math.floor(current))
      }
    }, stepDuration)

    return () => clearInterval(timer)
  }, [currentIndex, viewState, currentReveal])

  // handleNext just calls onNext - the backend handles all state transitions
  const handleNext = () => {
    onNext()
  }

  if (!currentReveal && viewState === 'reveal') {
    return null
  }

  // Get player objects for the tricked players
  const trickedPlayers = currentReveal?.trickedPlayerIds
    .map(id => players.find(p => p.id === id))
    .filter(Boolean) as Player[] || []

  const actualCount = currentReveal?.trickedPlayerIds.length || 0

  // Pre-winner announcement screen
  if (viewState === 'pre-winner') {
    return (
      <div className="space-y-6">
        <Card className="game-card border-yellow-500/30">
          <CardContent className="py-20 text-center">
            <div className="text-7xl mb-8 animate-scale-in-bounce">🥁</div>
            <h2 className="text-4xl font-bold mb-4 animate-float-up" style={{ animationDelay: '0.2s', animationFillMode: 'backwards' }}>
              And the winner is...
            </h2>
            <p className="text-lg text-muted-foreground animate-fade-in" style={{ animationDelay: '0.4s', animationFillMode: 'backwards' }}>
              Who tricked the most people?
            </p>
          </CardContent>
        </Card>

        {isHost && (
          <div className="flex justify-center animate-fade-in" style={{ animationDelay: '0.6s', animationFillMode: 'backwards' }}>
            <Button
              onClick={handleNext}
              size="lg"
              className="gap-2 bg-gradient-to-r from-yellow-500 to-orange-500 hover:from-yellow-600 hover:to-orange-600 shadow-lg shadow-yellow-500/25"
            >
              Reveal Winner
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        )}

        {!isHost && (
          <div className="text-center text-sm text-muted-foreground animate-fade-in" style={{ animationDelay: '0.6s', animationFillMode: 'backwards' }}>
            The host is controlling the reveals
          </div>
        )}
      </div>
    )
  }

  // Winner announcement screen
  if (viewState === 'winner') {
    const isTie = winners.length > 1

    return (
      <div className="space-y-6">
        <Card className="game-card border-yellow-500/50 bg-gradient-to-br from-yellow-500/10 to-orange-500/10">
          <CardContent className="py-16 text-center">
            {/* Trophy with scale animation */}
            <div className="animate-scale-in-bounce">
              <Trophy className="h-20 w-20 text-yellow-400 mx-auto mb-6 drop-shadow-lg" />
            </div>

            {/* Title */}
            <h2
              className="text-4xl font-bold mb-8 animate-float-up"
              style={{ animationDelay: '0.15s', animationFillMode: 'backwards' }}
            >
              {isTie ? "It's a Tie!" : "Winner!"}
            </h2>

            {/* Winner(s) display - all shown together with staggered animation */}
            <div className={cn(
              "flex justify-center gap-8 mb-8",
              isTie && "flex-wrap"
            )}>
              {winners.map((winner, index) => (
                <div
                  key={winner.playerId}
                  className="flex flex-col items-center gap-3 animate-scale-in"
                  style={{ animationDelay: `${0.3 + index * 0.1}s`, animationFillMode: 'backwards' }}
                >
                  {winner.isPaired && winner.teamName && (
                    <div className="text-xl font-bold text-pink-400 mb-1">
                      {winner.teamName}
                    </div>
                  )}
                  <div className="flex items-center gap-3">
                    <Avatar className="h-24 w-24 ring-4 ring-yellow-500 ring-offset-4 ring-offset-background shadow-lg shadow-yellow-500/30">
                      <AvatarFallback className="text-6xl">
                        {winner.playerEmoji}
                      </AvatarFallback>
                    </Avatar>
                    {winner.isPaired && winner.partnerEmoji && (
                      <Avatar className="h-24 w-24 ring-4 ring-yellow-500 ring-offset-4 ring-offset-background shadow-lg shadow-yellow-500/30">
                        <AvatarFallback className="text-6xl">
                          {winner.partnerEmoji}
                        </AvatarFallback>
                      </Avatar>
                    )}
                  </div>
                  <p className="text-2xl font-bold">
                    {winner.playerName}
                    {winner.isPaired && winner.partnerName && (
                      <span> & {winner.partnerName}</span>
                    )}
                  </p>
                </div>
              ))}
            </div>

            {/* Score with count-up animation */}
            <div
              className="animate-count-up"
              style={{ animationDelay: '0.5s', animationFillMode: 'backwards' }}
            >
              <div className="text-6xl font-black text-yellow-400 mb-2 drop-shadow-lg">
                {maxTricks}
              </div>
              <p className="text-xl text-muted-foreground">
                trick{maxTricks !== 1 ? 's' : ''} completed
              </p>
            </div>
          </CardContent>
        </Card>

        {isHost && (
          <div
            className="flex justify-center animate-fade-in"
            style={{ animationDelay: '0.7s', animationFillMode: 'backwards' }}
          >
            <Button
              onClick={handleNext}
              size="lg"
              className="gap-2 bg-green-500 hover:bg-green-600 shadow-lg shadow-green-500/25"
            >
              <Trophy className="h-4 w-4" />
              End Game
            </Button>
          </div>
        )}

        {!isHost && (
          <div
            className="text-center text-sm text-muted-foreground animate-fade-in"
            style={{ animationDelay: '0.7s', animationFillMode: 'backwards' }}
          >
            The host is controlling the reveals
          </div>
        )}
      </div>
    )
  }

  // Normal reveal view
  return (
    <div className="space-y-6">
      {/* Header with progress */}
      <div className="flex items-center justify-between animate-fade-in">
        <Badge variant="outline" className="text-sm">
          Player {currentIndex + 1} of {totalReveals}
        </Badge>
      </div>

      {/* Main Reveal Card */}
      <Card className="game-card border-purple-500/30 animate-float-up">
        <CardContent className="py-8">
          {/* Player Info */}
          <div className="flex flex-col items-center gap-3 mb-6">
            <div className="flex items-center gap-3">
              <Avatar className="h-16 w-16 ring-2 ring-purple-500 ring-offset-2 ring-offset-background">
                <AvatarFallback className="text-4xl">
                  {currentReveal.playerEmoji}
                </AvatarFallback>
              </Avatar>

              {currentReveal.isPaired && currentReveal.partnerEmoji && (
                <>
                  <Users className="h-5 w-5 text-pink-400" />
                  <Avatar className="h-16 w-16 ring-2 ring-pink-500 ring-offset-2 ring-offset-background">
                    <AvatarFallback className="text-4xl">
                      {currentReveal.partnerEmoji}
                    </AvatarFallback>
                  </Avatar>
                </>
              )}
            </div>

            {currentReveal.isPaired && currentReveal.teamName && (
              <div className="text-xl font-bold text-pink-400 mb-1">
                {currentReveal.teamName}
              </div>
            )}

            <div className="text-2xl font-bold text-center">
              {currentReveal.playerName}
              {currentReveal.isPaired && currentReveal.partnerName && (
                <span className="text-pink-400"> & {currentReveal.partnerName}</span>
              )}
            </div>

            {currentReveal.isPaired && !currentReveal.teamName && (
              <Badge className="bg-pink-500/20 text-pink-400 border-pink-500/30">
                <Users className="h-3 w-3 mr-1" />
                Team Task
              </Badge>
            )}
          </div>

          {/* The Task */}
          <div className="text-center mb-8">
            <Badge className="mb-3 bg-purple-500/20 text-purple-400 border-purple-500/30">
              <Target className="h-3 w-3 mr-1" />
              Their Task
            </Badge>
            <p className="text-xl md:text-2xl font-semibold text-foreground leading-relaxed max-w-xl mx-auto">
              "{currentReveal.taskText}"
            </p>
          </div>

          {/* Tricks Count */}
          <div className="text-center py-4 mb-6">
            <div className="flex items-baseline justify-center gap-2">
              <span className={cn(
                "text-6xl font-black tabular-nums",
                actualCount === 0 ? "text-muted-foreground" : "text-yellow-400"
              )}>
                {displayCount}
              </span>
              <span className="text-xl text-muted-foreground">
                trick{actualCount !== 1 ? 's' : ''}
              </span>
            </div>
          </div>

          {/* Victims List */}
          {trickedPlayers.length > 0 ? (
            <div>
              <h4 className="text-sm font-medium text-muted-foreground mb-3 text-center">
                Successfully tricked:
              </h4>
              <div className="flex flex-wrap justify-center gap-2">
                {trickedPlayers.map((player) => (
                  <div
                    key={player.id}
                    className="flex items-center gap-2 px-3 py-2 rounded-full bg-green-500/10 border border-green-500/30"
                  >
                    <Avatar className="h-6 w-6">
                      <AvatarFallback className="text-sm">
                        {player.emoji}
                      </AvatarFallback>
                    </Avatar>
                    <span className="text-sm font-medium text-green-400">
                      {player.name}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="text-center py-4">
              <p className="text-muted-foreground text-sm">
                No one was tricked
              </p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Host Controls */}
      {isHost && (
        <div className="flex justify-between">
          <Button
            variant="outline"
            onClick={onPrevious}
            disabled={isFirst}
            className="gap-2"
          >
            <ChevronLeft className="h-4 w-4" />
            Previous
          </Button>

          <Button
            onClick={handleNext}
            className="gap-2"
          >
            {isLast ? 'Show Winner' : 'Next Player'}
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      )}

      {!isHost && (
        <div className="text-center text-sm text-muted-foreground">
          The host is controlling the reveals
        </div>
      )}
    </div>
  )
}
