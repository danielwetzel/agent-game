import { Socket } from 'socket.io';
import { gameStore } from '../game/store';
import { GameEngine } from '../game/engine';

export function setupSocketEvents(io: any) {
  const gameEngine = new GameEngine(io);

  io.on('connection', (socket: Socket) => {
    console.log('Client connected:', socket.id);

    // Join session room
    socket.on('ws/join_session', async (data: { code: string; playerToken: string }) => {
      try {
        const { code, playerToken } = data;
        const session = gameStore.getSession(code);

        if (!session) {
          socket.emit('error', { code: 404, message: 'Session not found' });
          return;
        }

        const playerId = gameStore.getPlayerIdFromToken(code, playerToken);
        if (!playerId) {
          socket.emit('error', { code: 401, message: 'Invalid token' });
          return;
        }

        // Join the session room
        await socket.join(code);

        // Track socket connection
        gameStore.addSocket(code, playerId, socket.id);

        // Update player connection status
        const player = session.state.players.find(p => p.id === playerId);
        if (player) {
          player.isConnected = true;
          gameStore.updateState(code, session.state);
        }

        // Send current session state
        socket.emit('session/state', session.state);

        // Broadcast player connection update
        socket.to(code).emit('session/players_update', session.state.players);

        // If game is in action_phase or later and player needs their task
        if ((session.state.phase === 'action_phase' ||
             session.state.phase === 'selection' ||
             session.state.phase === 'reveal') && player) {

          // Find and resend the player's task
          const playerTask = session.state.tasks.find(pt => pt.assignedTo.includes(playerId));
          if (playerTask) {
            const tasksData = await import('../words/tasks.json');
            const task = (tasksData as any).default.find((t: any) => t.id === playerTask.taskId);

            if (task) {
              const partnerId = playerTask.assignedTo.find(id => id !== playerId);
              socket.emit('game/task_assigned', {
                taskId: task.id,
                taskText: task.text,
                partnerId,
                teamName: playerTask.teamName
              });
            }
          }
        }

        console.log(`Player ${playerId} joined session ${code}`);

      } catch (error) {
        console.error('Error joining session:', error);
        socket.emit('error', { code: 500, message: 'Internal server error' });
      }
    });

    // Host advances from action_phase to selection
    socket.on('ws/host/advance_to_selection', (data: { code: string; playerToken: string }) => {
      try {
        const { code, playerToken } = data;
        const playerId = gameStore.getPlayerIdFromToken(code, playerToken);

        if (!playerId) {
          socket.emit('error', { code: 401, message: 'Invalid token' });
          return;
        }

        gameEngine.advanceToSelection(code, playerId);

      } catch (error) {
        console.error('Error advancing to selection:', error);
        socket.emit('error', { code: 500, message: 'Internal server error' });
      }
    });

    // Alias for frontend compatibility
    socket.on('ws/host/recall_players', (data: { code: string; playerToken: string }) => {
      try {
        const { code, playerToken } = data;
        const playerId = gameStore.getPlayerIdFromToken(code, playerToken);

        if (!playerId) {
          socket.emit('error', { code: 401, message: 'Invalid token' });
          return;
        }

        gameEngine.advanceToSelection(code, playerId);

      } catch (error) {
        console.error('Error advancing to selection:', error);
        socket.emit('error', { code: 500, message: 'Internal server error' });
      }
    });

    // Player updates their selection (real-time sync with partner)
    socket.on('ws/update_selection', (data: { code: string; playerToken: string; trickedPlayerIds: string[] }) => {
      try {
        const { code, playerToken, trickedPlayerIds } = data;
        const playerId = gameStore.getPlayerIdFromToken(code, playerToken);

        if (!playerId) {
          socket.emit('error', { code: 401, message: 'Invalid token' });
          return;
        }

        gameEngine.updateSelection(code, playerId, trickedPlayerIds);

      } catch (error) {
        console.error('Error updating selection:', error);
        socket.emit('error', { code: 500, message: 'Internal server error' });
      }
    });

    // Player submits who they tricked
    socket.on('ws/submit_tricks', (data: { code: string; playerToken: string; trickedPlayerIds: string[] }) => {
      try {
        const { code, playerToken, trickedPlayerIds } = data;
        const playerId = gameStore.getPlayerIdFromToken(code, playerToken);

        if (!playerId) {
          socket.emit('error', { code: 401, message: 'Invalid token' });
          return;
        }

        gameEngine.submitTricks(code, playerId, trickedPlayerIds);

      } catch (error) {
        console.error('Error submitting tricks:', error);
        socket.emit('error', { code: 500, message: 'Internal server error' });
      }
    });

    // Host advances from selection to reveal
    socket.on('ws/host/advance_to_reveal', (data: { code: string; playerToken: string }) => {
      try {
        const { code, playerToken } = data;
        const playerId = gameStore.getPlayerIdFromToken(code, playerToken);

        if (!playerId) {
          socket.emit('error', { code: 401, message: 'Invalid token' });
          return;
        }

        gameEngine.advanceToReveal(code, playerId);

      } catch (error) {
        console.error('Error advancing to reveal:', error);
        socket.emit('error', { code: 500, message: 'Internal server error' });
      }
    });

    // Host navigates reveal forward
    socket.on('ws/host/next_reveal', (data: { code: string; playerToken: string }) => {
      try {
        const { code, playerToken } = data;
        const playerId = gameStore.getPlayerIdFromToken(code, playerToken);

        if (!playerId) {
          socket.emit('error', { code: 401, message: 'Invalid token' });
          return;
        }

        gameEngine.nextReveal(code, playerId);

      } catch (error) {
        console.error('Error advancing reveal:', error);
        socket.emit('error', { code: 500, message: 'Internal server error' });
      }
    });

    // Smart reveal advance (frontend compatibility)
    socket.on('ws/host/advance_reveal', (data: { code: string; playerToken: string }) => {
      try {
        const { code, playerToken } = data;
        const session = gameStore.getSession(code);

        if (!session) {
          socket.emit('error', { code: 404, message: 'Session not found' });
          return;
        }

        const playerId = gameStore.getPlayerIdFromToken(code, playerToken);
        if (!playerId) {
          socket.emit('error', { code: 401, message: 'Invalid token' });
          return;
        }

        // If in selection phase, start reveal
        if (session.state.phase === 'selection') {
          gameEngine.advanceToReveal(code, playerId);
        }
        // If in reveal phase, go to next reveal
        else if (session.state.phase === 'reveal') {
          gameEngine.nextReveal(code, playerId);
        }

      } catch (error) {
        console.error('Error advancing reveal:', error);
        socket.emit('error', { code: 500, message: 'Internal server error' });
      }
    });

    // Host navigates reveal backward
    socket.on('ws/host/prev_reveal', (data: { code: string; playerToken: string }) => {
      try {
        const { code, playerToken } = data;
        const playerId = gameStore.getPlayerIdFromToken(code, playerToken);

        if (!playerId) {
          socket.emit('error', { code: 401, message: 'Invalid token' });
          return;
        }

        gameEngine.previousReveal(code, playerId);

      } catch (error) {
        console.error('Error going back in reveal:', error);
        socket.emit('error', { code: 500, message: 'Internal server error' });
      }
    });

    // Handle disconnection
    socket.on('disconnect', () => {
      console.log('Client disconnected:', socket.id);

      // Find and update player connection status
      for (const code of gameStore.getAllActiveCodes()) {
        const sessionData = gameStore.getSession(code);
        if (!sessionData) continue;

        for (const [playerId, sockets] of sessionData.sockets) {
          if (sockets.has(socket.id)) {
            gameStore.removeSocket(code, playerId, socket.id);

            const isStillConnected = gameStore.isPlayerConnected(code, playerId);
            if (!isStillConnected) {
              const player = sessionData.state.players.find(p => p.id === playerId);
              if (player) {
                // In lobby phase, remove the player entirely
                if (sessionData.state.phase === 'lobby') {
                  const playerIndex = sessionData.state.players.findIndex(p => p.id === playerId);
                  if (playerIndex !== -1) {
                    sessionData.state.players.splice(playerIndex, 1);
                    console.log(`Player ${player.name} removed from lobby ${code}`);

                    // If the removed player was the host, assign a new host
                    if (sessionData.state.hostPlayerId === playerId) {
                      if (sessionData.state.players.length > 0) {
                        sessionData.state.hostPlayerId = sessionData.state.players[0].id;
                        console.log(`New host assigned: ${sessionData.state.players[0].name}`);
                      } else {
                        // No players left, delete the session
                        console.log(`No players left in session ${code}, deleting`);
                        gameStore.deleteSession(code);
                        break;
                      }
                    }

                    // Remove the player's token
                    for (const [token, pId] of sessionData.tokens.entries()) {
                      if (pId === playerId) {
                        sessionData.tokens.delete(token);
                        break;
                      }
                    }

                    gameStore.updateState(code, sessionData.state);

                    // Broadcast updated player list and state
                    io.to(code).emit('session/players_update', sessionData.state.players);
                    io.to(code).emit('session/state', sessionData.state);
                  }
                } else {
                  // During game, just mark as disconnected (don't remove - allow rejoin)
                  player.isConnected = false;
                  gameStore.updateState(code, sessionData.state);

                  // Broadcast player disconnection
                  socket.to(code).emit('session/players_update', sessionData.state.players);
                }
              }
            }
            break;
          }
        }
      }
    });
  });
}
