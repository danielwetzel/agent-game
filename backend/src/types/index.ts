export type SessionCode = string;
export type PlayerId = string;

export interface Player {
  id: PlayerId;
  name: string;
  emoji: string;
  isConnected: boolean;
  isReady: boolean;
}

export type GamePhase =
  | "lobby"
  | "action_phase"
  | "selection"
  | "reveal"
  | "ended";

export type RevealViewState = "reveal" | "pre-winner" | "winner";

export interface Task {
  id: string;
  text: string;
  difficulty: number;
  environment: 'virtual' | 'outdoors' | 'any';
}

export interface PlayerTask {
  taskId: string;
  assignedTo: PlayerId[]; // Array to support paired mode
  teamName?: string; // Funny team name for paired mode
}

export interface TrickedSelection {
  playerId: PlayerId;
  trickedPlayerIds: PlayerId[];
}

export interface SessionState {
  code: SessionCode;
  hostPlayerId: PlayerId;
  createdAt: number;
  phase: GamePhase;
  players: Player[];
  settings: {
    environment: 'virtual' | 'outdoors';
    teamMode: 'solo' | 'paired';
  };
  // Task assignment data
  tasks: PlayerTask[];
  // Selection phase data
  selections: TrickedSelection[];
  // Reveal phase data
  currentRevealIndex: number | null;
  revealViewState: RevealViewState | null;
  scoreboard: Scoreboard | null;
}

export interface CreateSessionRequest {
  name: string;
  settings: {
    environment?: 'virtual' | 'outdoors';
    teamMode?: 'solo' | 'paired';
  };
}

export interface CreateSessionResponse {
  code: SessionCode;
  playerToken: string;
  playerId: PlayerId;
  emoji: string;
}

export interface JoinSessionRequest {
  name: string;
}

export interface JoinSessionResponse {
  playerToken: string;
  playerId: PlayerId;
  emoji: string;
}

export interface PrivateTask {
  taskId: string;
  taskText: string;
  partnerId?: PlayerId; // If in paired mode
  teamName?: string; // Funny team name for paired mode
}

export interface GameEndResult {
  winner: {
    playerIds: PlayerId[];
    trickCount: number;
    teamName?: string;
  };
  allResults: Array<{
    playerIds: PlayerId[];
    taskText: string;
    trickCount: number;
    trickedPlayerIds: PlayerId[];
    teamName?: string;
  }>;
}

export interface PlayerScore {
  playerName: string;
  gamesPlayed: number;
  score: number;
  wins: number;
}

export interface Scoreboard {
  scores: Record<string, PlayerScore>;
  gamesPlayed: number;
}
