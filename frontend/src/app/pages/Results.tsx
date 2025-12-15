import { useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Trophy, Home, BarChart3, Users } from 'lucide-react'
import { useSessionStore, getStoredSession } from '@/lib/session-store'

export function Results() {
  const { code } = useParams<{ code: string }>()
  const navigate = useNavigate()
  const { session, me, gameResult, connect, isConnected, reset } = useSessionStore()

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

  if (!session || !isConnected) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-muted-foreground">Loading results...</p>
        </div>
      </div>
    )
  }

  if (!gameResult) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <Card className="max-w-md w-full">
          <CardContent className="text-center py-12">
            <p className="text-muted-foreground mb-4">No game results available</p>
            <Button onClick={() => { reset(); navigate('/'); }}>
              <Home className="h-4 w-4 mr-2" />
              Back to Home
            </Button>
          </CardContent>
        </Card>
      </div>
    )
  }

  const didIWin = gameResult.winner.playerIds.includes(me.playerId || '')
  const winnerPlayers = gameResult.winner.playerIds
    .map(id => session.players.find(p => p.id === id))
    .filter(Boolean)

  return (
    <div className="min-h-screen p-4">
      <div className="max-w-4xl mx-auto">
        {/* Winner Banner */}
        <Card className={`game-card mb-8 ${didIWin ? 'border-yellow-500/50 bg-yellow-500/10' : 'border-muted/50'}`}>
          <CardContent className="text-center py-8">
            <div className="flex items-center justify-center gap-3 mb-4">
              <Trophy className={`h-12 w-12 ${didIWin ? 'text-yellow-400 animate-bounce' : 'text-muted-foreground'}`} />
              <h1 className="text-4xl font-bold bg-gradient-to-r from-yellow-300 to-orange-400 bg-clip-text text-transparent">
                {didIWin ? 'You Won!' : 'Game Over!'}
              </h1>
            </div>

            <div className="space-y-4">
              <div className="flex items-center justify-center gap-3 flex-wrap">
                {winnerPlayers.map(player => (
                  <div key={player!.id} className="flex items-center gap-2 px-4 py-2 rounded-full bg-yellow-500/20 border border-yellow-500/30">
                    <Avatar className="h-8 w-8 ring-2 ring-yellow-500">
                      <AvatarFallback className="text-xl">{player!.emoji}</AvatarFallback>
                    </Avatar>
                    <span className="font-bold text-yellow-300">{player!.name}</span>
                  </div>
                ))}
              </div>

              <p className="text-2xl font-bold text-yellow-400">
                Most Deceptive with {gameResult.winner.trickCount} tricks!
              </p>
            </div>
          </CardContent>
        </Card>

        {/* All Results - sorted by trick count (winners first) */}
        <Card className="game-card mb-8">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <BarChart3 className="h-5 w-5" />
              Final Results
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {[...gameResult.allResults]
                .sort((a, b) => b.trickCount - a.trickCount)
                .map((result, index) => {
                const players = result.playerIds
                  .map(id => session.players.find(p => p.id === id))
                  .filter(Boolean)
                const isPaired = players.length > 1
                const trickedPlayers = result.trickedPlayerIds
                  .map(id => session.players.find(p => p.id === id))
                  .filter(Boolean)

                return (
                  <div
                    key={index}
                    className="p-4 rounded-lg border border-muted/30 bg-muted/5 hover:bg-muted/10 transition-colors"
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex-1 space-y-2">
                        {/* Players */}
                        <div className="flex items-center gap-2 flex-wrap">
                          {players.map(player => (
                            <div key={player!.id} className="flex items-center gap-2">
                              <Avatar className="h-8 w-8">
                                <AvatarFallback className="text-lg">{player!.emoji}</AvatarFallback>
                              </Avatar>
                              <span className="font-medium">{player!.name}</span>
                            </div>
                          ))}
                          {isPaired && (
                            <Badge className="bg-pink-500/20 text-pink-300 border-pink-500/30">
                              <Users className="h-3 w-3 mr-1" />
                              Team
                            </Badge>
                          )}
                        </div>

                        {/* Task */}
                        <div className="pl-10">
                          <p className="text-sm text-muted-foreground">Task:</p>
                          <p className="text-base font-medium text-purple-300 italic">
                            "{result.taskText}"
                          </p>
                        </div>

                        {/* Victims */}
                        {trickedPlayers.length > 0 && (
                          <div className="pl-10">
                            <p className="text-sm text-muted-foreground mb-1">Tricked:</p>
                            <div className="flex flex-wrap gap-2">
                              {trickedPlayers.map(victim => (
                                <div
                                  key={victim!.id}
                                  className="flex items-center gap-1 px-2 py-1 rounded-full bg-green-500/10 border border-green-500/30"
                                >
                                  <span className="text-sm">{victim!.emoji}</span>
                                  <span className="text-xs text-green-300">{victim!.name}</span>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>

                      {/* Trick Count */}
                      <div className="text-center">
                        <div className="text-3xl font-bold text-yellow-400">
                          {result.trickCount}
                        </div>
                        <div className="text-xs text-muted-foreground">
                          {result.trickCount === 1 ? 'trick' : 'tricks'}
                        </div>
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          </CardContent>
        </Card>

        {/* Actions */}
        <div className="flex gap-4 justify-center">
          <Button onClick={() => { reset(); navigate('/'); }} variant="outline">
            <Home className="h-4 w-4 mr-2" />
            Back to Home
          </Button>
        </div>
      </div>
    </div>
  )
}
