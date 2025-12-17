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

  // Check if winners form teams by looking at the allResults
  const winningResults = gameResult.allResults.filter(
    r => r.trickCount === gameResult.winner.trickCount
  )

  return (
    <div className="min-h-screen p-4">
      <div className="max-w-4xl mx-auto">
        {/* Winner Banner */}
        <Card className={`game-card mb-8 ${didIWin ? 'border-yellow-500/50 bg-gradient-to-br from-yellow-500/10 to-pink-500/5' : 'border-muted/50'}`}>
          <CardContent className="text-center py-8">
            <div className="flex items-center justify-center gap-3 mb-6">
              <Trophy className={`h-12 w-12 ${didIWin ? 'text-yellow-400 animate-bounce' : 'text-muted-foreground'}`} />
              <h1 className="text-4xl font-bold text-white">
                {didIWin ? 'You Won!' : 'Game Over!'}
              </h1>
            </div>

            <div className="space-y-4">
              {/* Display winners grouped by team */}
              <div className="flex items-center justify-center gap-4 flex-wrap">
                {winningResults.map((result, idx) => {
                  const teamPlayers = result.playerIds
                    .map(id => session.players.find(p => p.id === id))
                    .filter(Boolean)
                  const isPairedTeam = teamPlayers.length > 1

                  return (
                    <div
                      key={idx}
                      className={`flex flex-col items-center gap-2 px-5 py-3 rounded-2xl ${
                        isPairedTeam
                          ? 'bg-pink-500/15 border border-pink-500/30'
                          : 'bg-white/10 border border-white/20'
                      }`}
                    >
                      {isPairedTeam && result.teamName && (
                        <div className="text-sm font-bold text-pink-400">
                          {result.teamName}
                        </div>
                      )}
                      <div className="flex items-center gap-2">
                        {teamPlayers.map((player, playerIdx) => (
                          <div key={player!.id} className="flex items-center gap-2">
                            {playerIdx > 0 && (
                              <span className="text-pink-400 font-bold">&</span>
                            )}
                            <Avatar className={`h-10 w-10 ring-2 ${isPairedTeam ? 'ring-pink-400' : 'ring-white/50'}`}>
                              <AvatarFallback className="text-xl">{player!.emoji}</AvatarFallback>
                            </Avatar>
                            <span className="font-bold text-white">{player!.name}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )
                })}
              </div>

              <p className="text-2xl font-bold text-yellow-400">
                {gameResult.winner.trickCount} trick{gameResult.winner.trickCount !== 1 ? 's' : ''}
              </p>
              <p className="text-sm text-muted-foreground">Most Deceptive!</p>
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
                              <Avatar className={`h-8 w-8 ${isPaired ? 'ring-1 ring-pink-400/50' : ''}`}>
                                <AvatarFallback className="text-lg">{player!.emoji}</AvatarFallback>
                              </Avatar>
                              <span className="font-medium text-white">{player!.name}</span>
                            </div>
                          ))}
                          {isPaired && result.teamName && (
                            <Badge className="bg-pink-500/20 text-pink-300 border-pink-500/30">
                              <Users className="h-3 w-3 mr-1" />
                              {result.teamName}
                            </Badge>
                          )}
                          {isPaired && !result.teamName && (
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
