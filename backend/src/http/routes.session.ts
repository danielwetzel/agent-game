import type { FastifyInstance } from 'fastify';
import { SessionState, Player, CreateSessionResponse, JoinSessionResponse } from '../types';
import { gameStore } from '../game/store';
import { generateSessionCode, generatePlayerId, generatePlayerToken } from '../game/ids';
import { assignEmoji, getUsedEmojis } from '../game/emoji';
import {
  createSessionSchema,
  joinSessionSchema,
  updateSeatingSchema,
  kickPlayerSchema,
  updateEmojiSchema,
  updateSettingsSchema
} from './schemas';

export async function sessionRoutes(fastify: FastifyInstance) {
  // Middleware to extract player from bearer token
  fastify.addHook('preHandler', async (request: any, reply: any) => {
    const authHeader = (request.headers as any).authorization as string | undefined;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      const token = authHeader.substring(7);
      const sessionCode = (request.params as any)?.code as string | undefined;

      if (sessionCode) {
        const playerId = gameStore.getPlayerIdFromToken(sessionCode, token);
        if (playerId) {
          request.playerId = playerId;
          request.sessionCode = sessionCode;
        }
      }
    }
  });

  // Create session
  fastify.post('/sessions', async (request: any, reply: any) => {
    // Validate request body
    const validation = createSessionSchema.safeParse(request.body);
    if (!validation.success) {
      reply.status(400);
      return { error: 'Invalid request data', details: validation.error.issues };
    }

    const { name, settings = {} } = validation.data;

    const sessionCode = generateSessionCode(gameStore.getAllActiveCodes());
    const playerId = generatePlayerId();
    const playerToken = generatePlayerToken();
    const emoji = assignEmoji(new Set());

    const defaultSettings = {
      environment: 'virtual' as const,
      teamMode: 'solo' as const,
      ...settings
    };

    const player: Player = {
      id: playerId,
      name,
      emoji,
      isConnected: false,
      isReady: false
    };

    const sessionState: SessionState = {
      code: sessionCode,
      hostPlayerId: playerId,
      createdAt: Date.now(),
      phase: 'lobby',
      players: [player],
      settings: defaultSettings,
      tasks: [],
      selections: [],
      currentRevealIndex: null,
      revealViewState: null,
      scoreboard: null
    };

    const session = gameStore.createSession(sessionState);
    gameStore.addPlayerToken(sessionCode, playerToken, playerId);

    const response: CreateSessionResponse = {
      code: sessionCode,
      playerToken,
      playerId,
      emoji
    };

    return response;
  });

  // Join session
  fastify.post('/sessions/:code/join', async (request: any, reply: any) => {
    // Validate request body
    const validation = joinSessionSchema.safeParse(request.body);
    if (!validation.success) {
      reply.status(400);
      return { error: 'Invalid request data', details: validation.error.issues };
    }

    const { code } = request.params;
    const { name } = validation.data;

    const session = gameStore.getSession(code);
    if (!session) {
      reply.status(404);
      return { error: 'Session not found' };
    }

    // Check if a player with this name already exists (reconnection scenario)
    const existingPlayer = session.state.players.find(p => p.name === name);
    if (existingPlayer) {
      // Check actual socket connections
      const hasActiveSockets = gameStore.isPlayerConnected(code, existingPlayer.id);

      if (!hasActiveSockets) {
        // Player exists but has no active sockets - allow them to rejoin with a new token
        const newToken = generatePlayerToken();
        gameStore.addPlayerToken(code, newToken, existingPlayer.id);

        const response: JoinSessionResponse = {
          playerToken: newToken,
          playerId: existingPlayer.id,
          emoji: existingPlayer.emoji
        };
        return response;
      }

      // Player with same name has active connections - reject
      reply.status(409);
      return { error: 'A player with this name is already in the game' };
    }

    // For NEW players (not reconnecting), check if game has started
    if (session.state.phase !== 'lobby') {
      reply.status(409);
      return { error: 'Game has already started' };
    }

    const playerId = generatePlayerId();
    const playerToken = generatePlayerToken();
    const usedEmojis = getUsedEmojis(session.state.players);
    const emoji = assignEmoji(usedEmojis);

    const player: Player = {
      id: playerId,
      name,
      emoji,
      isConnected: false,
      isReady: false
    };

    session.state.players.push(player);
    gameStore.addPlayerToken(code, playerToken, playerId);
    gameStore.updateState(code, session.state);

    const response: JoinSessionResponse = {
      playerToken,
      playerId,
      emoji
    };

    return response;
  });

  // Get session state
  fastify.get('/sessions/:code', async (request: any, reply: any) => {
    const { code } = request.params;
    const session = gameStore.getSession(code);

    if (!session) {
      reply.status(404);
      return { error: 'Session not found' };
    }

    return session.state;
  });

  // Start game (host only)
  fastify.post('/sessions/:code/start', async (request: any, reply: any) => {
    const { code } = request.params;
    const session = gameStore.getSession(code);

    if (!session) {
      reply.status(404);
      return { error: 'Session not found' };
    }

    if (!request.playerId || request.playerId !== session.state.hostPlayerId) {
      reply.status(403);
      return { error: 'Only the host can start the game' };
    }

    if (session.state.phase !== 'lobby') {
      reply.status(409);
      return { error: 'Game has already started' };
    }

    if (session.state.players.length < 3) {
      reply.status(409);
      return { error: 'Need at least 3 players to start' };
    }

    // Check if all non-host players are ready
    const notReadyPlayers = session.state.players.filter(
      p => p.id !== session.state.hostPlayerId && !p.isReady
    );
    if (notReadyPlayers.length > 0) {
      reply.status(409);
      return { error: `${notReadyPlayers.length} player(s) not ready` };
    }

    // Import and use game engine
    const { GameEngine } = await import('../game/engine');
    const engine = new GameEngine(fastify.io);
    engine.startGame(code);

    return { ok: true };
  });

  // Update seating order (host only)
  fastify.post('/sessions/:code/seating', async (request: any, reply: any) => {
    // Validate request body
    const validation = updateSeatingSchema.safeParse(request.body);
    if (!validation.success) {
      reply.status(400);
      return { error: 'Invalid request data', details: validation.error.issues };
    }

    const { code } = request.params;
    const { playerIds } = validation.data;
    const session = gameStore.getSession(code);

    if (!session) {
      reply.status(404);
      return { error: 'Session not found' };
    }

    if (!request.playerId || request.playerId !== session.state.hostPlayerId) {
      reply.status(403);
      return { error: 'Only the host can update seating' };
    }

    if (session.state.phase !== 'lobby') {
      reply.status(409);
      return { error: 'Cannot change seating after game starts' };
    }

    // Validate that all current players are included
    const currentPlayerIds = new Set(session.state.players.map(p => p.id));
    const newPlayerIds = new Set(playerIds);

    if (currentPlayerIds.size !== newPlayerIds.size ||
        !playerIds.every((id: string) => currentPlayerIds.has(id))) {
      reply.status(400);
      return { error: 'Invalid player arrangement' };
    }

    // Reorder players
    const playerMap = new Map(session.state.players.map(p => [p.id, p]));
    session.state.players = playerIds.map((id: string) => playerMap.get(id)!);

    gameStore.updateState(code, session.state);

    return { ok: true };
  });

  // Restart game (host only)
  fastify.post('/sessions/:code/restart', async (request: any, reply: any) => {
    const { code } = request.params;
    const session = gameStore.getSession(code);

    if (!session) {
      reply.status(404);
      return { error: 'Session not found' };
    }

    if (!request.playerId || request.playerId !== session.state.hostPlayerId) {
      reply.status(403);
      return { error: 'Only the host can restart the game' };
    }

    if (session.state.phase !== 'ended') {
      reply.status(409);
      return { error: 'Game has not ended yet' };
    }

    // Import and use game engine
    const { GameEngine } = await import('../game/engine');
    const engine = new GameEngine(fastify.io);
    engine.restartGame(code);

    return { ok: true };
  });

  // Kick player (host only)
  fastify.post('/sessions/:code/kick', async (request: any, reply: any) => {
    // Validate request body
    const validation = kickPlayerSchema.safeParse(request.body);
    if (!validation.success) {
      reply.status(400);
      return { error: 'Invalid request data', details: validation.error.issues };
    }

    const { code } = request.params;
    const { playerId: targetPlayerId } = validation.data;
    const session = gameStore.getSession(code);

    if (!session) {
      reply.status(404);
      return { error: 'Session not found' };
    }

    if (!request.playerId || request.playerId !== session.state.hostPlayerId) {
      reply.status(403);
      return { error: 'Only the host can kick players' };
    }

    if (targetPlayerId === session.state.hostPlayerId) {
      reply.status(400);
      return { error: 'Cannot kick the host' };
    }

    const playerIndex = session.state.players.findIndex(p => p.id === targetPlayerId);
    if (playerIndex === -1) {
      reply.status(404);
      return { error: 'Player not found' };
    }

    // Remove player
    session.state.players.splice(playerIndex, 1);
    gameStore.updateState(code, session.state);

    return { ok: true };
  });

  // Update player emoji
  fastify.post('/sessions/:code/emoji', async (request: any, reply: any) => {
    // Validate request body
    const validation = updateEmojiSchema.safeParse(request.body);
    if (!validation.success) {
      reply.status(400);
      return { error: 'Invalid request data', details: validation.error.issues };
    }

    const { code } = request.params;
    const { emoji } = validation.data;
    const session = gameStore.getSession(code);

    if (!session) {
      reply.status(404);
      return { error: 'Session not found' };
    }

    if (!request.playerId) {
      reply.status(401);
      return { error: 'Unauthorized' };
    }

    if (session.state.phase !== 'lobby') {
      reply.status(409);
      return { error: 'Cannot change emoji after game starts' };
    }

    // Check if emoji is already used by another player
    const emojiUsedBy = session.state.players.find(
      p => p.emoji === emoji && p.id !== request.playerId
    );

    if (emojiUsedBy) {
      reply.status(409);
      return { error: 'Emoji already taken by another player' };
    }

    // Update player's emoji
    const player = session.state.players.find(p => p.id === request.playerId);
    if (!player) {
      reply.status(404);
      return { error: 'Player not found' };
    }

    player.emoji = emoji;
    gameStore.updateState(code, session.state);

    // Broadcast update to all players
    fastify.io.to(code).emit('session/players_update', session.state.players);

    return { ok: true, emoji };
  });

  // Toggle player ready status
  fastify.post('/sessions/:code/ready', async (request: any, reply: any) => {
    const { code } = request.params;
    const session = gameStore.getSession(code);

    if (!session) {
      reply.status(404);
      return { error: 'Session not found' };
    }

    if (!request.playerId) {
      reply.status(401);
      return { error: 'Unauthorized' };
    }

    if (session.state.phase !== 'lobby') {
      reply.status(409);
      return { error: 'Game has already started' };
    }

    // Find and toggle player's ready status
    const player = session.state.players.find(p => p.id === request.playerId);
    if (!player) {
      reply.status(404);
      return { error: 'Player not found' };
    }

    player.isReady = !player.isReady;
    gameStore.updateState(code, session.state);

    // Broadcast update to all players
    fastify.io.to(code).emit('session/players_update', session.state.players);

    return { ok: true, isReady: player.isReady };
  });

  // Update game settings (host only)
  fastify.post('/sessions/:code/settings', async (request: any, reply: any) => {
    // Validate request body
    const validation = updateSettingsSchema.safeParse(request.body);
    if (!validation.success) {
      reply.status(400);
      return { error: 'Invalid request data', details: validation.error.issues };
    }

    const { code } = request.params;
    const { environment, teamMode } = validation.data;
    const session = gameStore.getSession(code);

    if (!session) {
      reply.status(404);
      return { error: 'Session not found' };
    }

    if (!request.playerId || request.playerId !== session.state.hostPlayerId) {
      reply.status(403);
      return { error: 'Only the host can change settings' };
    }

    if (session.state.phase !== 'lobby') {
      reply.status(409);
      return { error: 'Cannot change settings after game starts' };
    }

    // Update settings
    if (environment) session.state.settings.environment = environment;
    if (teamMode) session.state.settings.teamMode = teamMode;

    gameStore.updateState(code, session.state);

    // Broadcast update to all players
    fastify.io.to(code).emit('session/state', session.state);

    return { ok: true, settings: session.state.settings };
  });
}
