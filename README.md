## Secret Agent — The Ultimate Deception Party Game

Welcome to Secret Agent, a social party game of secret missions and outrageous deception. Each player receives a secret task to perform on other players without getting caught. Can you trick your friends, complete your mission, and emerge as the most deceptive agent?

### Why you'll love it
- **Quick to learn**: 2 minutes and you're scheming.
- **Hilarious chaos**: Watch players execute absurd secret tasks in real life.
- **Memory required**: The game pauses for an hour while players complete their tasks—then everyone reconvenes.
- **Zero installs**: Open a link and play on phones, tablets, laptops.
- **Perfect for parties**: Works great with Discord, Zoom, or in-person gatherings.

## How the game works

1. **Task Assignment**: Each player receives a secret task (e.g., "Make someone say the word 'banana' without using the word yourself").
2. **The Gap**: Players leave the browser and go perform their tasks on each other over the next hour (or however long you choose).
3. **Return & Report**: When the host recalls everyone, players return to the app and select who they successfully tricked.
4. **The Grand Reveal**: The host reveals each player's task one by one, showing who tricked whom.
5. **Winner**: The player(s) who tricked the most people wins!

## Game Modes

### Solo Mode
- Every player gets their own unique task
- Compete individually to trick the most people

### Paired Mode (Teams of 2)
- Players are randomly paired into teams
- Both partners receive the same task and work together
- Teams compete to trick the most people collectively

### Environment Settings
- **Virtual**: Tasks designed for video calls (Discord, Zoom, etc.)
- **Outdoors**: Tasks designed for in-person outdoor activities

## Screens you'll see

- **Lobby**: Share a session code, configure settings (Solo/Paired, Virtual/Outdoors), and start when ready.
- **Task Assignment**: Each player reveals their secret task privately on their device.
- **Action Phase**: A waiting screen while players go complete their tasks in the real world.
- **Selection**: Players return and select who they successfully tricked.
- **Reveal**: The host controls a dramatic reveal showing each task and its success rate.
- **Results**: Final scoreboard with the winner and all task results.

### Start screen
![Start](./img/start.png)
Enter your name and either create a new game or join an existing session with the code.

### Lobby
![Lobby](./img/lobby.png)
See who's in, configure game settings, and the host starts when ready.

### Secret Task
Players receive their secret mission and can close the browser to go perform it.

### Selection Phase
After returning, players select which other players they successfully tricked.

### Results
![Results](./img/end.png)
See who tricked the most people and view all the secret tasks revealed!

## Tech stack
- **Frontend**: React + Vite, Zustand, Tailwind, shadcn/ui, Lucide icons, Socket.IO client
- **Backend**: Fastify + Socket.IO, TypeScript, Zod validation
- **State Management**: In-memory sessions with 12-hour persistence for long action phases
- **Runtime**: Dockerized services; Nginx serves the SPA and proxies WebSocket/API

## Quickstart (local development)
Prereqs: Node 20+, npm/pnpm, Docker (optional), macOS/Linux/Windows.

### Start backend
```bash
cd backend
npm install
npm run dev
# Defaults to PORT=8080 (change via env):
# PORT=8082 npm run dev
```

### Start frontend (Vite)
```bash
cd frontend
npm install
npm run dev
# If backend runs on a non-default port, start Vite like:
# VITE_API_URL=http://localhost:8082/api \
# VITE_SOCKET_URL=http://localhost:8082 \
# npm run dev
```

Open the app at `http://localhost:5173`.

## Run with Docker Compose

This repo includes a ready-to-run stack: `frontend` (Nginx + SPA) and `backend` (Fastify + Socket.IO). The services communicate over a shared external network.

### 1) Create the external network once
```bash
docker network create shared-bridge
```

### 2) Configure allowed origins (CORS)
Edit `docker-compose.yml` and set backend `ALLOWED_ORIGINS` to your public URL(s), comma-separated.
```yaml
environment:
  - ALLOWED_ORIGINS=https://your-domain.example
```

### 3) Start the stack
```bash
docker compose up -d
```

- Frontend: `http://localhost:8081`
- Backend health: `http://localhost:8080/health`

### Notes for Portainer
- Create a network named `shared-bridge` in Portainer (or via CLI).
- Deploy the stack from this repo's `docker-compose.yml`.
- If you use a reverse proxy (Traefik / Nginx) in your cluster, you can remove the `ports` section and route:
  - `https://your-domain` → service `frontend:80`
  - Frontend internally proxies `/api` and `/socket.io` to service `backend:8080`.

## Build and push images to Docker Hub (amd64)

```bash
# Set your Docker Hub username and a tag
export DOCKERHUB_USER=your_dockerhub_username
export TAG=$(date +%Y%m%d-%H%M)

# Login
docker login

# Create and use a builder that supports cross-build
docker buildx create --name secretagentbuilder --driver docker-container --bootstrap --use

# Backend
docker buildx build \
  --platform linux/amd64 \
  -t ${DOCKERHUB_USER}/secret-agent-backend:latest \
  -t ${DOCKERHUB_USER}/secret-agent-backend:${TAG} \
  -f backend/Dockerfile ./backend \
  --push

# Frontend
docker buildx build \
  --platform linux/amd64 \
  -t ${DOCKERHUB_USER}/secret-agent-frontend:latest \
  -t ${DOCKERHUB_USER}/secret-agent-frontend:${TAG} \
  -f frontend/Dockerfile ./frontend \
  --push
```

Update `docker-compose.yml` to pull from Docker Hub if you prefer images over local builds:
```yaml
image: your_dockerhub_username/secret-agent-backend:latest
image: your_dockerhub_username/secret-agent-frontend:latest
```

## Configuration reference

### Backend env
- `PORT` (default `8080`)
- `HOST` (default `0.0.0.0`)
- `ALLOWED_ORIGINS` — comma-separated list of allowed origins for CORS

### Frontend
- No runtime envs required in containers. The SPA uses relative paths (`/api`, `/socket.io`) and Nginx proxies to the backend service.
- For local Vite dev, you may set `VITE_API_URL` and `VITE_SOCKET_URL` as shown above.

## Example Tasks

**Virtual (Video Call) Tasks:**
- "Make someone say the word 'banana' without saying it yourself"
- "Get someone to show you their pet or mention a pet"
- "Convince someone to turn their camera off briefly"
- "Get someone to use an emoji in chat"

**Outdoors Tasks:**
- "Get someone to tie their shoe"
- "Make someone point at something in the distance"
- "Convince someone to do a jumping jack"
- "Get someone to check their phone"

## Tips for great games

- **Be subtle**: The best agents complete tasks without others suspecting.
- **Play along**: Even if you suspect someone's task, going along makes it more fun.
- **Choose the right environment**: Virtual tasks for online play, Outdoors for in-person gatherings.
- **Give enough time**: 30 minutes to 1 hour is ideal for the action phase.
- **Use voice chat**: The game is designed to work alongside Discord/Zoom where players speak their clues.

Have fun, and may your deception be legendary!
