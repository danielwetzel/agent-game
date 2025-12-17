import {
  SessionState,
  GamePhase,
  PlayerId,
  PrivateTask,
  GameEndResult,
  Scoreboard,
  PlayerScore,
  Task,
  PlayerTask,
  TrickedSelection,
  RevealViewState
} from '../types';
import { gameStore } from './store';
import tasksData from '../words/tasks.json';
import teamNamesData from '../words/team-names.json';

const allTasks: Task[] = tasksData as Task[];
const allTeamNames: string[] = teamNamesData as string[];

export class GameEngine {
  private io: any;

  constructor(io: any) {
    this.io = io;
  }

  startGame(sessionCode: string): void {
    const session = gameStore.getSession(sessionCode);
    if (!session || session.state.phase !== 'lobby') return;

    const { state } = session;

    // Validate minimum players
    if (state.players.length < 3) {
      this.emitError(sessionCode, 'Need at least 3 players to start');
      return;
    }

    // Filter tasks by environment
    const availableTasks = allTasks.filter(task =>
      task.environment === 'any' || task.environment === state.settings.environment
    );

    if (availableTasks.length === 0) {
      this.emitError(sessionCode, 'No tasks available for this environment');
      return;
    }

    // Assign tasks based on team mode
    const playerTasks: PlayerTask[] = [];
    const shuffledPlayers = [...state.players].sort(() => Math.random() - 0.5);

    // Shuffle tasks to ensure random but UNIQUE assignment
    const shuffledTasks = [...availableTasks].sort(() => Math.random() - 0.5);
    let taskIndex = 0;

    if (state.settings.teamMode === 'solo') {
      // Each player gets their own UNIQUE task
      shuffledPlayers.forEach(player => {
        const task = shuffledTasks[taskIndex % shuffledTasks.length];
        taskIndex++;
        playerTasks.push({
          taskId: task.id,
          assignedTo: [player.id]
        });
      });
    } else {
      // Paired mode - every 2 players share a UNIQUE task
      // Shuffle team names for random assignment
      const shuffledTeamNames = [...allTeamNames].sort(() => Math.random() - 0.5);
      let teamNameIndex = 0;

      for (let i = 0; i < shuffledPlayers.length; i += 2) {
        const task = shuffledTasks[taskIndex % shuffledTasks.length];
        taskIndex++;

        if (i + 1 < shuffledPlayers.length) {
          // Pair of players - assign a funny team name
          const teamName = shuffledTeamNames[teamNameIndex % shuffledTeamNames.length];
          teamNameIndex++;
          playerTasks.push({
            taskId: task.id,
            assignedTo: [shuffledPlayers[i].id, shuffledPlayers[i + 1].id],
            teamName
          });
        } else {
          // Odd player gets solo task (no team name)
          playerTasks.push({
            taskId: task.id,
            assignedTo: [shuffledPlayers[i].id]
          });
        }
      }
    }

    state.tasks = playerTasks;
    state.selections = [];
    state.currentRevealIndex = null;
    state.revealViewState = null;

    gameStore.updateState(sessionCode, state);

    // Send private tasks to each player
    state.players.forEach(player => {
      const playerTask = playerTasks.find(pt => pt.assignedTo.includes(player.id));
      if (!playerTask) return;

      const task = allTasks.find(t => t.id === playerTask.taskId);
      if (!task) return;

      const partnerId = playerTask.assignedTo.find(id => id !== player.id);
      const privateTask: PrivateTask = {
        taskId: task.id,
        taskText: task.text,
        partnerId,
        teamName: playerTask.teamName
      };

      this.emitToPlayer(sessionCode, player.id, 'game/task_assigned', privateTask);
    });

    // Transition to action_phase
    state.phase = 'action_phase';
    gameStore.updateState(sessionCode, state);

    this.emitToRoom(sessionCode, 'session/state', this.sanitizeStateFor(state));
    this.emitToRoom(sessionCode, 'game/action_started', {});
  }

  advanceToSelection(sessionCode: string, hostPlayerId: PlayerId): void {
    const session = gameStore.getSession(sessionCode);
    if (!session || session.state.phase !== 'action_phase') return;

    const { state } = session;

    // Verify requester is host
    if (state.hostPlayerId !== hostPlayerId) {
      this.emitError(sessionCode, 'Only host can advance phases');
      return;
    }

    state.phase = 'selection';
    gameStore.updateState(sessionCode, state);

    this.emitToRoom(sessionCode, 'session/state', this.sanitizeStateFor(state));
    this.emitToRoom(sessionCode, 'phase/selection_started', {});
  }

  // Update selection in real-time (broadcasts to partner if in pair mode)
  updateSelection(sessionCode: string, playerId: PlayerId, trickedPlayerIds: PlayerId[]): void {
    const session = gameStore.getSession(sessionCode);
    if (!session || session.state.phase !== 'selection') return;

    const { state } = session;

    // Validate player exists
    const player = state.players.find(p => p.id === playerId);
    if (!player) return;

    // Check if player is in a pair
    const playerTask = state.tasks.find(pt => pt.assignedTo.includes(playerId));
    if (!playerTask) return;

    // If in pair mode, broadcast selection update to partner
    if (playerTask.assignedTo.length > 1) {
      const partnerId = playerTask.assignedTo.find(id => id !== playerId);
      if (partnerId) {
        this.emitToPlayer(sessionCode, partnerId, 'selection/partner_update', {
          partnerId: playerId,
          trickedPlayerIds
        });
      }
    }
  }

  submitTricks(sessionCode: string, playerId: PlayerId, trickedPlayerIds: PlayerId[]): void {
    const session = gameStore.getSession(sessionCode);
    if (!session || session.state.phase !== 'selection') return;

    const { state } = session;

    // Validate player exists
    const player = state.players.find(p => p.id === playerId);
    if (!player) return;

    // Validate all tricked players exist
    const invalidIds = trickedPlayerIds.filter(id => !state.players.find(p => p.id === id));
    if (invalidIds.length > 0) return;

    // Check if player is in a pair - both must select same targets
    const playerTask = state.tasks.find(pt => pt.assignedTo.includes(playerId));
    if (!playerTask) return;

    // Remove existing selection for this player (and partner if paired)
    state.selections = state.selections.filter(s => !playerTask.assignedTo.includes(s.playerId));

    // Add new selection(s)
    if (playerTask.assignedTo.length === 1) {
      // Solo player
      state.selections.push({
        playerId,
        trickedPlayerIds
      });
    } else {
      // Paired - both players submit same selection
      playerTask.assignedTo.forEach(pId => {
        state.selections.push({
          playerId: pId,
          trickedPlayerIds
        });
      });

      // Notify partner that submission happened
      const partnerId = playerTask.assignedTo.find(id => id !== playerId);
      if (partnerId) {
        this.emitToPlayer(sessionCode, partnerId, 'selection/partner_submitted', {
          partnerId: playerId,
          trickedPlayerIds
        });
      }
    }

    gameStore.updateState(sessionCode, state);
    this.emitToRoom(sessionCode, 'session/state', this.sanitizeStateFor(state));

    // Check if all players have submitted
    const allSubmitted = state.players.every(p =>
      state.selections.some(s => s.playerId === p.id)
    );

    if (allSubmitted) {
      this.emitToRoom(sessionCode, 'selection/all_submitted', {});
    }
  }

  advanceToReveal(sessionCode: string, hostPlayerId: PlayerId): void {
    const session = gameStore.getSession(sessionCode);
    if (!session || session.state.phase !== 'selection') return;

    const { state } = session;

    // Verify requester is host
    if (state.hostPlayerId !== hostPlayerId) {
      this.emitError(sessionCode, 'Only host can advance phases');
      return;
    }

    // Sort tasks by trick count (ascending - least tricks first)
    const taskResults = state.tasks.map(task => {
      const selections = state.selections.filter(s => task.assignedTo.includes(s.playerId));
      const trickCount = selections.length > 0 ? selections[0].trickedPlayerIds.length : 0;

      return {
        task,
        trickCount,
        trickedPlayerIds: selections.length > 0 ? selections[0].trickedPlayerIds : []
      };
    });

    taskResults.sort((a, b) => a.trickCount - b.trickCount);

    state.phase = 'reveal';
    state.currentRevealIndex = 0;
    state.revealViewState = 'reveal';
    gameStore.updateState(sessionCode, state);

    this.emitToRoom(sessionCode, 'session/state', this.sanitizeStateFor(state));

    // Send first reveal
    this.sendReveal(sessionCode, 0, taskResults);
  }

  nextReveal(sessionCode: string, hostPlayerId: PlayerId): void {
    const session = gameStore.getSession(sessionCode);
    if (!session || session.state.phase !== 'reveal') return;

    const { state } = session;

    // Verify requester is host
    if (state.hostPlayerId !== hostPlayerId) {
      this.emitError(sessionCode, 'Only host can advance reveals');
      return;
    }

    if (state.currentRevealIndex === null) return;

    // Sort tasks by trick count (same as advanceToReveal)
    const taskResults = state.tasks.map(task => {
      const selections = state.selections.filter(s => task.assignedTo.includes(s.playerId));
      const trickCount = selections.length > 0 ? selections[0].trickedPlayerIds.length : 0;

      return {
        task,
        trickCount,
        trickedPlayerIds: selections.length > 0 ? selections[0].trickedPlayerIds : []
      };
    });

    taskResults.sort((a, b) => a.trickCount - b.trickCount);

    const isOnLastReveal = state.currentRevealIndex === taskResults.length - 1;

    // Handle view state transitions on last reveal
    if (isOnLastReveal) {
      if (state.revealViewState === 'reveal') {
        // Move to pre-winner announcement
        state.revealViewState = 'pre-winner';
        gameStore.updateState(sessionCode, state);
        this.emitToRoom(sessionCode, 'game/reveal_view_state', { revealViewState: state.revealViewState });
        return;
      } else if (state.revealViewState === 'pre-winner') {
        // Move to winner announcement
        state.revealViewState = 'winner';
        gameStore.updateState(sessionCode, state);
        this.emitToRoom(sessionCode, 'game/reveal_view_state', { revealViewState: state.revealViewState });
        return;
      } else if (state.revealViewState === 'winner') {
        // End the game
        this.endGame(sessionCode, taskResults);
        return;
      }
    }

    // Not on last reveal, go to next
    const nextIndex = state.currentRevealIndex + 1;
    state.currentRevealIndex = nextIndex;
    state.revealViewState = 'reveal'; // Reset view state for new reveal
    gameStore.updateState(sessionCode, state);

    this.sendReveal(sessionCode, nextIndex, taskResults);
  }

  previousReveal(sessionCode: string, hostPlayerId: PlayerId): void {
    const session = gameStore.getSession(sessionCode);
    if (!session || session.state.phase !== 'reveal') return;

    const { state } = session;

    // Verify requester is host
    if (state.hostPlayerId !== hostPlayerId) {
      this.emitError(sessionCode, 'Only host can navigate reveals');
      return;
    }

    if (state.currentRevealIndex === null) return;

    // Handle going back from pre-winner/winner states
    if (state.revealViewState === 'winner') {
      state.revealViewState = 'pre-winner';
      gameStore.updateState(sessionCode, state);
      this.emitToRoom(sessionCode, 'game/reveal_view_state', { revealViewState: state.revealViewState });
      return;
    } else if (state.revealViewState === 'pre-winner') {
      state.revealViewState = 'reveal';
      gameStore.updateState(sessionCode, state);
      this.emitToRoom(sessionCode, 'game/reveal_view_state', { revealViewState: state.revealViewState });
      return;
    }

    // Can't go back from first reveal
    if (state.currentRevealIndex <= 0) return;

    // Sort tasks by trick count
    const taskResults = state.tasks.map(task => {
      const selections = state.selections.filter(s => task.assignedTo.includes(s.playerId));
      const trickCount = selections.length > 0 ? selections[0].trickedPlayerIds.length : 0;

      return {
        task,
        trickCount,
        trickedPlayerIds: selections.length > 0 ? selections[0].trickedPlayerIds : []
      };
    });

    taskResults.sort((a, b) => a.trickCount - b.trickCount);

    const prevIndex = state.currentRevealIndex - 1;
    state.currentRevealIndex = prevIndex;
    state.revealViewState = 'reveal';
    gameStore.updateState(sessionCode, state);

    this.sendReveal(sessionCode, prevIndex, taskResults);
  }

  private sendReveal(sessionCode: string, index: number, taskResults: any[]): void {
    const session = gameStore.getSession(sessionCode);
    if (!session) return;

    const result = taskResults[index];
    const task = allTasks.find(t => t.id === result.task.taskId);
    if (!task) return;

    const revealData = {
      index,
      total: taskResults.length,
      playerIds: result.task.assignedTo,
      taskText: task.text,
      trickCount: result.trickCount,
      trickedPlayerIds: result.trickedPlayerIds,
      teamName: result.task.teamName
    };

    // Emit full reveal data
    this.emitToRoom(sessionCode, 'reveal/show', revealData);

    // Also emit index update for frontend store compatibility
    this.emitToRoom(sessionCode, 'game/reveal_update', { currentRevealIndex: index });
  }

  private endGame(sessionCode: string, taskResults: any[]): void {
    const session = gameStore.getSession(sessionCode);
    if (!session) return;

    const { state } = session;
    state.phase = 'ended';

    // Find winner(s) - highest trick count
    const maxTricks = Math.max(...taskResults.map(r => r.trickCount));
    const winningTasks = taskResults.filter(r => r.trickCount === maxTricks);
    const winnerPlayerIds = winningTasks.flatMap(t => t.task.assignedTo);

    // Update scoreboard
    this.updateScoreboard(state, winnerPlayerIds);

    // Get the team name of the winner(s) if applicable
    const winnerTeamName = winningTasks.length === 1 ? winningTasks[0].task.teamName : undefined;

    const result: GameEndResult = {
      winner: {
        playerIds: winnerPlayerIds,
        trickCount: maxTricks,
        teamName: winnerTeamName
      },
      allResults: taskResults.map(r => {
        const task = allTasks.find(t => t.id === r.task.taskId)!;
        return {
          playerIds: r.task.assignedTo,
          taskText: task.text,
          trickCount: r.trickCount,
          trickedPlayerIds: r.trickedPlayerIds,
          teamName: r.task.teamName
        };
      })
    };

    gameStore.updateState(sessionCode, state);

    this.emitToRoom(sessionCode, 'game/ended', result);
    this.emitToRoom(sessionCode, 'session/state', this.sanitizeStateFor(state));
  }

  private updateScoreboard(state: SessionState, winnerPlayerIds: PlayerId[]): void {
    if (!state.scoreboard) {
      state.scoreboard = {
        scores: {},
        gamesPlayed: 0
      };
    }

    state.scoreboard.gamesPlayed++;

    for (const player of state.players) {
      if (!state.scoreboard.scores[player.name]) {
        state.scoreboard.scores[player.name] = {
          playerName: player.name,
          gamesPlayed: 0,
          score: 0,
          wins: 0
        };
      }

      const playerScore = state.scoreboard.scores[player.name];
      playerScore.gamesPlayed++;

      if (winnerPlayerIds.includes(player.id)) {
        playerScore.wins++;
        playerScore.score += 3;
      }
    }
  }

  restartGame(sessionCode: string): void {
    const session = gameStore.getSession(sessionCode);
    if (!session || session.state.phase !== 'ended') return;

    const { state } = session;

    // Reset game state but keep players and scoreboard
    state.phase = 'lobby';
    state.tasks = [];
    state.selections = [];
    state.currentRevealIndex = null;
    state.revealViewState = null;

    // Reset player states
    state.players.forEach(player => {
      player.isReady = false;
    });

    gameStore.updateState(sessionCode, state);

    this.emitToRoom(sessionCode, 'game/restarted', { scoreboard: state.scoreboard });
    this.emitToRoom(sessionCode, 'session/state', this.sanitizeStateFor(state));
  }

  private sanitizeStateFor(state: SessionState): SessionState {
    // No secret data to hide in this game - tasks are sent privately
    return state;
  }

  private emitToRoom(sessionCode: string, event: string, data: any): void {
    this.io.to(sessionCode).emit(event, data);
  }

  private emitToPlayer(sessionCode: string, playerId: PlayerId, event: string, data: any): void {
    const session = gameStore.getSession(sessionCode);
    if (!session) return;

    const sockets = session.sockets.get(playerId);
    if (sockets) {
      sockets.forEach(socketId => {
        this.io.to(socketId).emit(event, data);
      });
    }
  }

  private emitError(sessionCode: string, message: string): void {
    this.emitToRoom(sessionCode, 'error', { message });
  }
}
