import { useEffect, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Users, Crown, Sparkles, Target, Eye } from 'lucide-react'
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
    updateSelection,
    submitTricks,
    advanceReveal,
    recallPlayers,
    reveals,
    partnerSelection,
    partnerHasSubmitted,
    setPartnerSelection,
    setPartnerSubmitted
  } = useSessionStore()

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
      setPartnerSelection([])
      setPartnerSubmitted(false)
    }
  }, [session?.phase, setPartnerSelection, setPartnerSubmitted])

  if (!session || !isConnected) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-purple-500 mx-auto mb-4"></div>
          <p className="text-slate-400">Connecting to game...</p>
        </div>
      </div>
    )
  }

  const isHost = me.playerId === session.hostPlayerId

  const handleTogglePlayer = (playerId: string) => {
    if (playerId === me.playerId) return // Can't select yourself

    setSelectedTricks(prev => {
      const newSelection = prev.includes(playerId)
        ? prev.filter(id => id !== playerId)
        : [...prev, playerId]

      // If in pair mode, sync selection with partner
      if (partnerId) {
        updateSelection(newSelection)
      }

      return newSelection
    })
  }

  const handleSubmitTricks = () => {
    // In pair mode, submit the combined selection (our picks + partner's picks)
    const combinedSelection = partnerId
      ? [...new Set([...selectedTricks, ...partnerSelection])]
      : selectedTricks
    submitTricks(combinedSelection)
    setHasSubmitted(true)
  }

  const getPhaseDisplay = () => {
    switch (session.phase) {
      case 'action_phase':
        return {
          label: 'Action Phase',
          icon: Sparkles,
          gradient: 'from-violet-500 to-purple-600'
        }
      case 'selection':
        return {
          label: 'Selection',
          icon: Target,
          gradient: 'from-violet-500 to-indigo-600'
        }
      case 'reveal':
        return {
          label: 'Reveal',
          icon: Eye,
          gradient: 'from-purple-500 to-fuchsia-600'
        }
      default:
        return {
          label: session.phase,
          icon: Sparkles,
          gradient: 'from-slate-500 to-slate-600'
        }
    }
  }

  const phaseDisplay = getPhaseDisplay()
  const PhaseIcon = phaseDisplay.icon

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
            <div className={`flex items-center gap-2 px-4 py-2 rounded-full bg-gradient-to-r ${phaseDisplay.gradient} text-white shadow-lg shadow-purple-500/20 backdrop-blur-sm`}>
              <PhaseIcon className="h-4 w-4" />
              <span className="font-semibold text-sm">{phaseDisplay.label}</span>
            </div>
          </div>
        </div>

        {/* Players Ring */}
        <Card className="mb-6 overflow-hidden border-0 bg-white/[0.03] backdrop-blur-xl shadow-2xl">
          <CardHeader className="pb-3 border-b border-white/[0.05]">
            <CardTitle className="flex items-center gap-2 text-slate-100">
              <Users className="h-5 w-5 text-purple-400" />
              <span>Players</span>
              <span className="text-slate-500 font-normal">({session.players.length})</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="p-4">
            <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-3">
              {session.players.map((player) => {
                const isPartner = player.id === partnerId
                const isMe = player.id === me.playerId

                let borderClass = 'border-white/[0.08] bg-white/[0.02]'
                if (!player.isConnected) {
                  borderClass = 'border-red-500/30 bg-red-500/5 opacity-50'
                } else if (isPartner) {
                  borderClass = 'border-pink-500/40 bg-pink-500/10 ring-1 ring-pink-500/20'
                } else if (isMe) {
                  borderClass = 'border-purple-500/40 bg-purple-500/10'
                }

                return (
                  <div
                    key={player.id}
                    className={`p-3 rounded-2xl border backdrop-blur-sm transition-all ${borderClass}`}
                  >
                    <div className="flex flex-col items-center gap-2">
                      <div className="relative">
                        <Avatar className="h-11 w-11 ring-2 ring-white/10">
                          <AvatarFallback className="text-xl bg-slate-800/80">
                            {player.emoji}
                          </AvatarFallback>
                        </Avatar>
                        {player.id === session.hostPlayerId && (
                          <Crown className="h-4 w-4 text-amber-400 absolute -top-1 -right-1 drop-shadow-lg" />
                        )}
                      </div>
                      <div className="text-center">
                        <p className="font-medium truncate max-w-full text-sm text-slate-200">
                          {player.name}
                          {isMe && <span className="text-slate-500 ml-1">(you)</span>}
                        </p>
                        {isPartner && (
                          <Badge className="text-xs mt-1 bg-pink-500/20 text-pink-300 border-pink-500/30">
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
        {session.phase === 'action_phase' && myTask && (
          <div className="space-y-6">
            <SecretTaskCard
              taskText={myTask.taskText}
              isPaired={!!partnerId}
              partnerName={partner?.name}
              teamName={myTask.teamName}
            />
            {isHost && (
              <Button
                onClick={recallPlayers}
                size="lg"
                className="w-full bg-gradient-to-r from-violet-500 to-purple-600 hover:from-violet-600 hover:to-purple-700 text-white font-semibold shadow-lg shadow-purple-500/25 border-0"
              >
                <Users className="h-4 w-4 mr-2" />
                Recall Players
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
              partnerSelectedPlayerIds={partnerSelection}
              onTogglePlayer={handleTogglePlayer}
              onSubmit={handleSubmitTricks}
              isSubmitted={hasSubmitted || partnerHasSubmitted}
              partnerHasSubmitted={partnerHasSubmitted}
              isPaired={!!partnerId}
            />
            {isHost && (
              <Button
                onClick={advanceReveal}
                size="lg"
                className="w-full bg-gradient-to-r from-violet-500 to-purple-600 hover:from-violet-600 hover:to-purple-700 text-white font-semibold shadow-lg shadow-purple-500/25 border-0"
                disabled={session.selections.length < session.players.length}
              >
                <Eye className="h-4 w-4 mr-2" />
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
                partnerEmoji: partner?.emoji,
                teamName: reveal.teamName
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
            viewState={session.revealViewState ?? 'reveal'}
          />
        )}

        {session.phase === 'reveal' && reveals.length === 0 && (
          <Card className="overflow-hidden border-0 bg-white/[0.03] backdrop-blur-xl shadow-2xl">
            <CardContent className="py-12 text-center">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-purple-500 mx-auto mb-4"></div>
              <p className="text-slate-400">Loading reveal data...</p>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  )
}
