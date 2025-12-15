import { create } from 'zustand'
import { SessionState, PlayerId, PrivateTask, GameEndResult } from '@/types'
import { socketManager } from './socket'
import { toast } from './use-toast'

// Session expiration time: 12 hours in milliseconds
const SESSION_EXPIRATION_MS = 12 * 60 * 60 * 1000;

// Helper function to check if stored session is expired
export function isSessionExpired(): boolean {
  try {
    const savedSession = localStorage.getItem('spyhunt_session');
    if (!savedSession) return true;

    const sessionData = JSON.parse(savedSession);
    if (!sessionData.createdAt) return true;

    const age = Date.now() - sessionData.createdAt;
    return age > SESSION_EXPIRATION_MS;
  } catch {
    return true;
  }
}

// Helper function to get stored session data if valid
export function getStoredSession(): {
  playerId: string;
  token: string;
  name: string;
  emoji: string;
} | null {
  if (isSessionExpired()) {
    localStorage.removeItem('spyhunt_session');
    return null;
  }

  try {
    const savedSession = localStorage.getItem('spyhunt_session');
    if (!savedSession) return null;

    const sessionData = JSON.parse(savedSession);
    if (!sessionData.playerId || !sessionData.token) return null;

    return {
      playerId: sessionData.playerId,
      token: sessionData.token,
      name: sessionData.name || '',
      emoji: sessionData.emoji || '',
    };
  } catch {
    localStorage.removeItem('spyhunt_session');
    return null;
  }
}

export interface RevealData {
  index: number
  total: number
  playerIds: PlayerId[]
  taskText: string
  trickCount: number
  trickedPlayerIds: PlayerId[]
}

interface SessionStore {
  // State
  session: SessionState | null
  gameResult: GameEndResult | null
  reveals: RevealData[]
  me: {
    playerId: PlayerId | null
    token: string | null
    task: PrivateTask | null
    name: string | null
    emoji: string | null
  }
  isConnected: boolean

  // Actions
  setSession: (session: SessionState) => void
  setGameResult: (result: GameEndResult) => void
  addReveal: (reveal: RevealData) => void
  setMe: (me: Partial<SessionStore['me']>) => void
  setTask: (task: PrivateTask) => void
  setConnected: (connected: boolean) => void
  connect: (code: string, token: string) => void
  disconnect: () => void
  submitTricks: (trickedPlayerIds: PlayerId[]) => void
  advanceReveal: () => void
  recallPlayers: () => void
  reset: () => void
}

export const useSessionStore = create<SessionStore>((set, get) => ({
  session: null,
  gameResult: null,
  reveals: [],
  me: {
    playerId: null,
    token: null,
    task: null,
    name: null,
    emoji: null,
  },
  isConnected: false,

  setSession: (session) => set({ session }),

  setGameResult: (result) => set({ gameResult: result }),

  addReveal: (reveal) => set((state) => ({
    reveals: [...state.reveals.filter(r => r.index !== reveal.index), reveal].sort((a, b) => a.index - b.index)
  })),

  setMe: (me) => set((state) => {
    const newMe = { ...state.me, ...me }
    // Update localStorage with latest session data
    const savedSession = localStorage.getItem('spyhunt_session')
    if (savedSession || (me.playerId && me.token)) {
      try {
        const sessionData = savedSession ? JSON.parse(savedSession) : {}
        const updatedSession = {
          ...sessionData,
          ...me,
          // Add timestamp when first creating the session
          createdAt: sessionData.createdAt || Date.now()
        }
        localStorage.setItem('spyhunt_session', JSON.stringify(updatedSession))
      } catch (error) {
        console.error('Failed to update session storage:', error)
      }
    }
    return { me: newMe }
  }),

  setTask: (task) => set((state) => ({
    me: { ...state.me, task }
  })),

  setConnected: (connected) => set({ isConnected: connected }),

  connect: (code, token) => {
    const socket = socketManager.connect()

    // Only set up event handlers once to prevent duplicate listeners
    if (socketManager.hasListeners()) {
      // Already set up, just join the session
      socketManager.joinSession(code, token)
      return
    }

    socketManager.markListenersSetup()

    // Session state updates
    socket.on('session/state', (state: SessionState) => {
      get().setSession(state)
    })

    socket.on('session/players_update', (players) => {
      const currentSession = get().session
      if (currentSession) {
        get().setSession({ ...currentSession, players })
      }
    })

    // Task assignment event
    socket.on('game/task_assigned', (privateTask: PrivateTask) => {
      get().setTask(privateTask)
      toast({
        title: 'Secret Task Assigned!',
        description: 'Click to reveal your task'
      })
    })

    // Action phase started
    socket.on('game/action_started', () => {
      const currentSession = get().session
      if (currentSession) {
        get().setSession({
          ...currentSession,
          phase: 'action_phase'
        })
      }
      toast({
        title: 'Action Phase Started!',
        description: 'Go complete your task! Return when ready.'
      })
    })

    // Reveal phase updates
    socket.on('game/reveal_update', (data: { currentRevealIndex: number | null }) => {
      const currentSession = get().session
      if (currentSession) {
        get().setSession({
          ...currentSession,
          currentRevealIndex: data.currentRevealIndex
        })
      }
    })

    // Individual reveal data
    socket.on('reveal/show', (reveal: RevealData) => {
      get().addReveal(reveal)
    })

    // Game ended
    socket.on('game/ended', (result: GameEndResult) => {
      get().setGameResult(result)
      const didIWin = result.winner.playerIds.includes(get().me.playerId || '')

      toast({
        title: didIWin ? 'You won! 🎉' : 'Game Over!',
        description: didIWin
          ? `You tricked the most people with ${result.winner.trickCount} tricks!`
          : 'Better luck next time!',
        variant: didIWin ? 'default' : 'destructive'
      })
    })

    // Connection events
    socket.on('connect', () => {
      get().setConnected(true)
    })

    socket.on('disconnect', () => {
      get().setConnected(false)
    })

    // Error handling
    socket.on('error', (error: { code: number; message: string }) => {
      console.error('Socket error:', error)

      // If session not found or invalid token, clear session and disconnect
      if (error.code === 404 || error.code === 401) {
        console.log('Session invalid, clearing stored session')
        localStorage.removeItem('spyhunt_session')
        socketManager.disconnect()
        get().reset()
        // Redirect to home - we use window.location since we can't use navigate here
        window.location.href = '/'
      }
    })

    socketManager.joinSession(code, token)
  },

  disconnect: () => {
    socketManager.disconnect()
    set({ isConnected: false })
  },

  submitTricks: (trickedPlayerIds) => {
    const { session, me } = get()
    if (session && me.token) {
      socketManager.submitTricks(session.code, me.token, trickedPlayerIds)
      toast({
        title: 'Tricks Submitted!',
        description: 'Waiting for other players...'
      })
    }
  },

  advanceReveal: () => {
    const { session, me } = get()
    if (session && me.token) {
      socketManager.advanceReveal(session.code, me.token)
    }
  },

  recallPlayers: () => {
    const { session, me } = get()
    if (session && me.token) {
      socketManager.recallPlayers(session.code, me.token)
      toast({
        title: 'Players Recalled!',
        description: 'Transitioning to selection phase...'
      })
    }
  },

  reset: () => {
    socketManager.disconnect()
    localStorage.removeItem('spyhunt_session')
    set({
      session: null,
      gameResult: null,
      reveals: [],
      me: {
        playerId: null,
        token: null,
        task: null,
        name: null,
        emoji: null,
      },
      isConnected: false,
    })
  },
}))