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
  onTogglePlayer: (playerId: string) => void
  onSubmit: () => void
  isSubmitted?: boolean
  disabled?: boolean
}

export function TrickSelectionPanel({
  players,
  currentPlayerId,
  selectedPlayerIds,
  onTogglePlayer,
  onSubmit,
  isSubmitted = false,
  disabled = false
}: TrickSelectionPanelProps) {
  // Filter out the current player
  const selectablePlayers = players.filter(p => p.id !== currentPlayerId)

  const selectedCount = selectedPlayerIds.length
  const hasSelection = selectedCount > 0

  return (
    <Card className="game-card">
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="text-xl flex items-center gap-2">
            <Users className="h-5 w-5" />
            Who Did You Trick?
          </CardTitle>
          {hasSelection && !isSubmitted && (
            <Badge className="bg-purple-500/20 text-purple-400 border-purple-500/30">
              {selectedCount} selected
            </Badge>
          )}
          {isSubmitted && (
            <Badge className="bg-green-500/20 text-green-400 border-green-500/30">
              Submitted
            </Badge>
          )}
        </div>
        <p className="text-sm text-muted-foreground mt-1">
          {isSubmitted
            ? "Waiting for others to submit..."
            : "Select all players you successfully completed your task on"
          }
        </p>
      </CardHeader>

      <CardContent className="space-y-4">
        {/* Player Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          {selectablePlayers.map((player) => {
            const isSelected = selectedPlayerIds.includes(player.id)

            return (
              <button
                key={player.id}
                onClick={() => !disabled && !isSubmitted && onTogglePlayer(player.id)}
                disabled={disabled || isSubmitted}
                className={cn(
                  "relative p-4 rounded-lg border-2 transition-all",
                  "flex flex-col items-center gap-2",
                  isSelected
                    ? "border-purple-500 bg-purple-500/10"
                    : "border-muted/30 bg-muted/5 hover:border-purple-500/50",
                  (disabled || isSubmitted) && "opacity-50 cursor-not-allowed"
                )}
              >
                {/* Selection Indicator */}
                <div className="absolute top-2 right-2">
                  {isSelected ? (
                    <CheckCircle2 className="h-5 w-5 text-purple-400" />
                  ) : (
                    <Circle className="h-5 w-5 text-muted-foreground/30" />
                  )}
                </div>

                {/* Avatar */}
                <Avatar className={cn(
                  "h-12 w-12 transition-all",
                  isSelected && "ring-2 ring-purple-500 ring-offset-2 ring-offset-background"
                )}>
                  <AvatarFallback className="text-2xl">
                    {player.emoji}
                  </AvatarFallback>
                </Avatar>

                {/* Player Name */}
                <span className={cn(
                  "text-sm font-medium text-center line-clamp-1",
                  isSelected ? "text-purple-400" : "text-foreground"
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
          <div className="text-center py-8 text-muted-foreground">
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
                "w-full",
                hasSelection
                  ? "bg-purple-500 hover:bg-purple-600"
                  : ""
              )}
            >
              <Send className="h-4 w-4 mr-2" />
              {hasSelection
                ? `Submit (${selectedCount} player${selectedCount !== 1 ? 's' : ''})`
                : "Submit (None Tricked)"
              }
            </Button>

            {!hasSelection && (
              <p className="text-xs text-muted-foreground text-center mt-2">
                You can submit with no selections if you didn't complete your task
              </p>
            )}
          </div>
        )}

        {/* Submitted State Message */}
        {isSubmitted && (
          <div className="pt-4 text-center">
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-green-500/10 border border-green-500/30">
              <CheckCircle2 className="h-4 w-4 text-green-400" />
              <span className="text-sm text-green-400">
                Selections recorded
              </span>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
