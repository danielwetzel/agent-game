import { useEffect, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Users, Crown } from 'lucide-react'
import { useSessionStore, getStoredSession } from '@/lib/session-store'
import { SecretTaskCard } from '@/components/game/SecretTaskCard'
import { TrickSelectionPanel } from '@/components/game/TrickSelectionPanel'
import { RevealView } from '@/components/game/RevealView'

export function Game() {
  const { code } = useParams<{ code: string }>()
  const navigate = useNavigate()
  const {
    session,
    me,
    connect,
    isConnected,
    submitTricks,
    advanceReveal,
    recallPlayers,
    reveals
  } = useSessionStore()

  const [taskRevealed, setTaskRevealed] = useState(false)
  const [selectedTricks, setSelectedTricks] = useState<string[]>([])
  const [hasSubmitted, setHasSubmitted] = useState(false)

  // Validate session and connect
  useEffect(() => {
    const sessionData = getStoredSession()
    if (!sessionData) {
      navigate('/')
      return
    }

    if (code && me.token) {
      connect(code, me.token)
    } else {
      navigate('/')
    }
  }, [code, me.token, connect, navigate])

  // Phase routing
  useEffect(() => {
    if (session?.phase === 'lobby') {
      navigate(`/lobby/${code}`)
    } else if (session?.phase === 'ended') {
      navigate(`/results/${code}`)
    }
  }, [session?.phase, navigate, code])

  // Reset submission state when phase changes
  useEffect(() => {
    if (session?.phase === 'selection') {
      setHasSubmitted(false)
      setSelectedTricks([])
    }
  }, [session?.phase])

  if (!session || !isConnected) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-muted-foreground">Connecting to game...</p>
        </div>
      </div>
    )
  }

  const isHost = me.playerId === session.hostPlayerId

  const handleRevealTask = () => {
    setTaskRevealed(true)
  }

  const handleTogglePlayer = (playerId: string) => {
    if (playerId === me.playerId) return // Can't select yourself

    setSelectedTricks(prev =>
      prev.includes(playerId)
        ? prev.filter(id => id !== playerId)
        : [...prev, playerId]
    )
  }

  const handleSubmitTricks = () => {
    submitTricks(selectedTricks)
    setHasSubmitted(true)
  }

  const getPhaseDisplay = () => {
    switch (session.phase) {
      case 'task_assignment':
        return { label: 'Task Assignment', color: 'bg-blue-500' }
      case 'action_phase':
        return { label: 'Action Phase', color: 'bg-green-500' }
      case 'selection':
        return { label: 'Selection', color: 'bg-yellow-500' }
      case 'reveal':
        return { label: 'Reveal', color: 'bg-purple-500' }
      default:
        return { label: session.phase, color: 'bg-gray-500' }
    }
  }

  const phaseDisplay = getPhaseDisplay()

  // Get partner info if in paired mode
  const myTask = me.task
  const partnerId = myTask?.partnerId
  const partner = partnerId ? session.players.find(p => p.id === partnerId) : null

  return (
    <div className="min-h-screen p-4">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-4">
            <Badge className={`${phaseDisplay.color} text-white px-3 py-1`}>
              {phaseDisplay.label}
            </Badge>
          </div>
        </div>

        {/* Players Ring */}
        <Card className="game-card mb-6">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Users className="h-5 w-5" />
              Players ({session.players.length})
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
              {session.players.map((player) => {
                const isPartner = player.id === partnerId
                const borderClass = player.isConnected
                  ? isPartner
                    ? 'border-purple-500 bg-purple-500/10 ring-2 ring-purple-500/50'
                    : 'border-green-500/20 bg-green-500/5'
                  : 'border-red-500/20 bg-red-500/5'

                return (
                  <div
                    key={player.id}
                    className={`p-4 rounded-lg border transition-all ${borderClass}`}
                  >
                    <div className="flex flex-col items-center gap-2">
                      <div className="relative">
                        <Avatar className="h-12 w-12">
                          <AvatarFallback className="text-2xl">
                            {player.emoji}
                          </AvatarFallback>
                        </Avatar>
                        {player.id === session.hostPlayerId && (
                          <Crown className="h-4 w-4 text-yellow-400 absolute -top-1 -right-1" />
                        )}
                      </div>
                      <div className="text-center">
                        <p className="font-medium truncate max-w-full text-sm">
                          {player.name}
                        </p>
                        {isPartner && (
                          <Badge className="text-xs mt-1 bg-purple-500/20 text-purple-400 border-purple-500/30">
                            Partner
                          </Badge>
                        )}
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          </CardContent>
        </Card>

        {/* Main Game Area */}
        {session.phase === 'task_assignment' && myTask && (
          <div className="space-y-6">
            <SecretTaskCard
              taskText={myTask.taskText}
              isRevealed={taskRevealed}
              onReveal={handleRevealTask}
              isPaired={!!partnerId}
              partnerName={partner?.name}
            />
            {taskRevealed && isHost && (
              <Button
                onClick={recallPlayers}
                size="lg"
                className="w-full bg-green-500 hover:bg-green-600"
              >
                Gather Everyone (Move to Selection)
              </Button>
            )}
          </div>
        )}

        {session.phase === 'task_assignment' && !myTask && (
          <Card className="game-card">
            <CardContent className="py-12 text-center">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
              <p className="text-muted-foreground">Waiting for task assignment...</p>
            </CardContent>
          </Card>
        )}

        {session.phase === 'action_phase' && myTask && (
          <div className="space-y-6">
            <SecretTaskCard
              taskText={myTask.taskText}
              isRevealed={true}
              isPaired={!!partnerId}
              partnerName={partner?.name}
            />
            <Card className="bg-green-500/10 border-green-500/20">
              <CardContent className="py-4 text-center">
                <p className="text-lg font-bold text-green-400 mb-2">Go complete your task!</p>
                <p className="text-sm text-muted-foreground">
                  You can close this page and return later. The host will recall everyone when it's time.
                </p>
              </CardContent>
            </Card>
            {isHost && (
              <Button
                onClick={recallPlayers}
                size="lg"
                className="w-full bg-green-500 hover:bg-green-600"
              >
                Recall Players (Move to Selection)
              </Button>
            )}
          </div>
        )}

        {session.phase === 'selection' && (
          <div className="space-y-6">
            <TrickSelectionPanel
              players={session.players.filter(p => p.id !== partnerId)}
              currentPlayerId={me.playerId || ''}
              selectedPlayerIds={selectedTricks}
              onTogglePlayer={handleTogglePlayer}
              onSubmit={handleSubmitTricks}
              isSubmitted={hasSubmitted}
            />
            {isHost && (
              <Button
                onClick={advanceReveal}
                size="lg"
                className="w-full bg-purple-500 hover:bg-purple-600"
                disabled={session.selections.length < session.players.length}
              >
                Start Reveal ({session.selections.length}/{session.players.length} submitted)
              </Button>
            )}
          </div>
        )}

        {session.phase === 'reveal' && reveals.length > 0 && (
          <RevealView
            reveals={reveals.map((reveal) => {
              const mainPlayer = session.players.find(p => reveal.playerIds.includes(p.id))
              const isPaired = reveal.playerIds.length > 1
              const partnerId = isPaired ? reveal.playerIds.find(id => id !== mainPlayer?.id) : undefined
              const partner = partnerId ? session.players.find(p => p.id === partnerId) : undefined

              return {
                playerId: mainPlayer?.id || reveal.playerIds[0],
                playerName: mainPlayer?.name || 'Unknown',
                playerEmoji: mainPlayer?.emoji || '❓',
                taskText: reveal.taskText,
                trickedPlayerIds: reveal.trickedPlayerIds,
                isPaired,
                partnerId,
                partnerName: partner?.name,
                partnerEmoji: partner?.emoji
              }
            })}
            currentIndex={session.currentRevealIndex ?? 0}
            totalReveals={reveals[0]?.total ?? reveals.length}
            onNext={advanceReveal}
            onPrevious={() => {
              // Backend should handle going back
              console.log('Previous reveal not implemented yet')
            }}
            players={session.players}
            isHost={isHost}
          />
        )}

        {session.phase === 'reveal' && reveals.length === 0 && (
          <Card className="game-card">
            <CardContent className="py-12 text-center">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
              <p className="text-muted-foreground">Loading reveal data...</p>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  )
}
