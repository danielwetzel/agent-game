import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { CheckCircle2, Circle, Send, Users } from 'lucide-react'
import { Player } from '@/types'
import { cn } from '@/lib/utils'

interface TrickSelectionPanelProps {
  players: Player[]
  currentPlayerId: string
  selectedPlayerIds: string[]
  partnerSelectedPlayerIds?: string[]
  onTogglePlayer: (playerId: string) => void
  onSubmit: () => void
  isSubmitted?: boolean
  partnerHasSubmitted?: boolean
  disabled?: boolean
  isPaired?: boolean
}

export function TrickSelectionPanel({
  players,
  currentPlayerId,
  selectedPlayerIds,
  partnerSelectedPlayerIds = [],
  onTogglePlayer,
  onSubmit,
  isSubmitted = false,
  partnerHasSubmitted = false,
  disabled = false,
  isPaired = false
}: TrickSelectionPanelProps) {
  // Filter out the current player
  const selectablePlayers = players.filter(p => p.id !== currentPlayerId)

  // Combine selections - for display, show what both you and your partner selected
  const combinedSelection = isPaired
    ? [...new Set([...selectedPlayerIds, ...partnerSelectedPlayerIds])]
    : selectedPlayerIds

  const selectedCount = combinedSelection.length
  const hasSelection = selectedCount > 0

  return (
    <Card className="overflow-hidden border-0 bg-white/[0.03] backdrop-blur-xl shadow-2xl">
      <CardHeader className="border-b border-white/[0.05]">
        <div className="flex items-center justify-between">
          <CardTitle className="text-xl flex items-center gap-2 text-slate-100">
            <Users className="h-5 w-5 text-purple-400" />
            Who Did {isPaired ? 'Your Team' : 'You'} Trick?
          </CardTitle>
          {hasSelection && !isSubmitted && (
            <Badge className="bg-purple-500/20 text-purple-300 border-purple-500/30 backdrop-blur-sm">
              {selectedCount} selected
            </Badge>
          )}
          {isSubmitted && (
            <Badge className="bg-purple-500/20 text-purple-300 border-purple-500/30 backdrop-blur-sm">
              {partnerHasSubmitted ? 'Team Submitted' : 'Submitted'}
            </Badge>
          )}
        </div>
        <p className="text-sm text-slate-400 mt-1">
          {isSubmitted
            ? partnerHasSubmitted
              ? "Your partner submitted for your team. Waiting for others..."
              : "Waiting for others to submit..."
            : isPaired
              ? "Select all players you and your partner successfully tricked together"
              : "Select all players you successfully completed your task on"
          }
        </p>
        {isPaired && !isSubmitted && (
          <p className="text-xs text-purple-400/80 mt-2">
            Your partner's selections are shown with a pink ring. Either teammate can submit for both.
          </p>
        )}
      </CardHeader>

      <CardContent className="space-y-4 p-6">
        {/* Player Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          {selectablePlayers.map((player) => {
            const isSelectedByMe = selectedPlayerIds.includes(player.id)
            const isSelectedByPartner = partnerSelectedPlayerIds.includes(player.id)

            // Determine styling based on who selected
            const getBorderClass = () => {
              if (isSelectedByMe && isSelectedByPartner) {
                return "border-purple-500/60 bg-purple-500/10 backdrop-blur-sm" // Both selected
              } else if (isSelectedByMe) {
                return "border-purple-500/60 bg-purple-500/10 backdrop-blur-sm" // I selected
              } else if (isSelectedByPartner) {
                return "border-pink-500/60 bg-pink-500/10 backdrop-blur-sm" // Partner selected
              }
              return "border-white/[0.08] bg-white/[0.02] hover:border-purple-500/40 hover:bg-purple-500/5 backdrop-blur-sm"
            }

            return (
              <button
                key={player.id}
                onClick={() => !disabled && !isSubmitted && onTogglePlayer(player.id)}
                disabled={disabled || isSubmitted}
                className={cn(
                  "relative p-4 rounded-2xl border transition-all duration-200",
                  "flex flex-col items-center gap-2",
                  getBorderClass(),
                  (disabled || isSubmitted) && "opacity-50 cursor-not-allowed"
                )}
              >
                {/* Selection Indicator */}
                <div className="absolute top-2 right-2">
                  {isSelectedByMe && isSelectedByPartner ? (
                    <CheckCircle2 className="h-5 w-5 text-purple-400" />
                  ) : isSelectedByMe ? (
                    <CheckCircle2 className="h-5 w-5 text-purple-400" />
                  ) : isSelectedByPartner ? (
                    <CheckCircle2 className="h-5 w-5 text-pink-400" />
                  ) : (
                    <Circle className="h-5 w-5 text-white/20" />
                  )}
                </div>

                {/* Partner indicator badge */}
                {isPaired && isSelectedByPartner && !isSelectedByMe && (
                  <div className="absolute top-2 left-2">
                    <Badge className="text-[10px] px-1.5 py-0 bg-pink-500/20 text-pink-300 border-pink-500/30">
                      Partner
                    </Badge>
                  </div>
                )}

                {/* Avatar */}
                <Avatar className={cn(
                  "h-12 w-12 transition-all ring-2 ring-white/10",
                  isSelectedByMe && "ring-purple-500 ring-offset-2 ring-offset-slate-900",
                  !isSelectedByMe && isSelectedByPartner && "ring-pink-500 ring-offset-2 ring-offset-slate-900"
                )}>
                  <AvatarFallback className="text-2xl bg-slate-800/80">
                    {player.emoji}
                  </AvatarFallback>
                </Avatar>

                {/* Player Name */}
                <span className={cn(
                  "text-sm font-medium text-center line-clamp-1",
                  isSelectedByMe ? "text-purple-300" : isSelectedByPartner ? "text-pink-300" : "text-slate-200"
                )}>
                  {player.name}
                </span>

                {/* Disconnected indicator */}
                {!player.isConnected && (
                  <Badge variant="outline" className="text-xs bg-red-500/10 border-red-500/30 text-red-400">
                    Offline
                  </Badge>
                )}
              </button>
            )
          })}
        </div>

        {/* Empty State */}
        {selectablePlayers.length === 0 && (
          <div className="text-center py-8 text-slate-500">
            <p className="text-sm">No other players to select</p>
          </div>
        )}

        {/* Submit Button */}
        {!isSubmitted && (
          <div className="pt-4">
            <Button
              onClick={onSubmit}
              disabled={disabled}
              size="lg"
              className={cn(
                "w-full font-semibold shadow-lg border-0 text-slate-100",
                hasSelection
                  ? "bg-gradient-to-r from-violet-500 to-purple-600 hover:from-violet-600 hover:to-purple-700 shadow-purple-500/25"
                  : "bg-slate-700/50 hover:bg-slate-700/70 text-slate-300"
              )}
            >
              <Send className="h-4 w-4 mr-2" />
              {hasSelection
                ? `Submit${isPaired ? ' for Team' : ''} (${selectedCount} player${selectedCount !== 1 ? 's' : ''})`
                : `Submit${isPaired ? ' for Team' : ''} (None Tricked)`
              }
            </Button>

            {!hasSelection && (
              <p className="text-xs text-slate-500 text-center mt-2">
                {isPaired
                  ? "You can submit with no selections if your team didn't complete the task"
                  : "You can submit with no selections if you didn't complete your task"
                }
              </p>
            )}
          </div>
        )}

        {/* Submitted State Message */}
        {isSubmitted && (
          <div className="pt-4 text-center">
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-purple-500/10 border border-purple-500/30 backdrop-blur-sm">
              <CheckCircle2 className="h-4 w-4 text-purple-400" />
              <span className="text-sm text-purple-300">
                {isPaired
                  ? partnerHasSubmitted
                    ? "Team selections recorded by partner"
                    : "Team selections recorded"
                  : "Selections recorded"
                }
              </span>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
