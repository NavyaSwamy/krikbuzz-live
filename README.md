# KRIKBUZZ LIVE

AI-powered cricket platform for the India AI Open Round 2 Full Stack Developer Challenge.

## Stack

- **Frontend**: React 18 + Vite + TypeScript, Tailwind CSS, Framer Motion, React Router, Recharts, Lucide, PWA
- **Backend**: Node.js + Express + TypeScript, Prisma ORM, PostgreSQL, JWT + bcrypt, native `ws` WebSockets
- **AI**: Google Gemini (commentary, Ask-the-Match, chat moderation) with deterministic fallbacks
- **Tests**: Vitest + Supertest + WebSocket integration tests

## Screenshots

![Krikbuzz Live](docs/screenshots/screenshot-1.jpg)

![Krikbuzz Live](docs/screenshots/screenshot-2.jpg)

![Krikbuzz Live](docs/screenshots/screenshot-3.jpg)

![Krikbuzz Live](docs/screenshots/screenshot-4.jpg)

![Krikbuzz Live](docs/screenshots/screenshot-5.jpg)

## Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                        React SPA (:5173)                         │
│  Pages: Home · Matches · Match Centre · Leaderboard · Profile    │
│  Components: Scoreboard · Commentary · Predictions · Chat · Ask  │
└──────────────┬──────────────────────────────┬───────────────────┘
               │ HTTPS /api/*                  │ WSS /ws?matchId&since
               ▼                               ▼
┌─────────────────────────────────────────────────────────────────┐
│                     Express API + WS Hub (:4000)                 │
│  Routes → Controllers → Services → Domain (pure engine/scoring)  │
│  ┌──────────┐  ┌───────────┐  ┌──────────┐  ┌────────────────┐  │
│  │ auth/JWT │  │ match svc │  │ engine   │  │ prediction svc │  │
│  │ bcrypt   │  │ snapshot  │  │ simulator│  │ scoring/leader │  │
│  └──────────┘  └───────────┘  └──────────┘  └────────────────┘  │
│  ┌──────────┐  ┌───────────┐  ┌──────────┐  ┌────────────────┐  │
│  │ chat+AI  │  │ aiService │  │ ws hub   │  │ admin ops      │  │
│  │ moderate │  │ Gemini    │  │ replay   │  │ stats/moderate │  │
│  └──────────┘  └───────────┘  └──────────┘  └────────────────┘  │
└──────┬──────────────────────────────────────┬───────────────────┘
       │ Prisma                                │ pub/sub bus
       ▼                                       ▼
┌──────────────┐                      ┌────────────────┐
│ PostgreSQL   │                      │ Redis (opt.)   │
│ matches,     │                      │ cross-instance │
│ balls, inns, │                      │ fan-out        │
│ predictions, │                      └────────────────┘
│ chat, users  │
└──────────────┘
```

**Data flow per ball:** `simulator → engine.planNext → Ball row (Postgres, unique sequence) → WS broadcast {type:"ball",seq} → AI commentary queued async`. The database is the source of truth; WebSocket replay reads from it, so reconnects never miss or duplicate deliveries.

## Quick start

```bash
# 1. Database (Docker)
docker compose up -d

# 2. Backend
cd backend
cp .env.example .env   # fill JWT_SECRET; GEMINI_API_KEY optional
npm install
npx prisma migrate dev
npm run db:seed
npm run dev            # API :4000, WS /ws

# 3. Frontend
cd frontend
npm install
npm run dev            # :5173 (proxies /api and /ws)
```

Demo match: `http://localhost:5173/matches/demo` — auto-simulates a ball every 2s forever.

## Demo accounts

| Role | Email | Password |
|------|-------|----------|
| **Admin** | `admin@krikbuzz.live` | `Admin#Krikbuzz1` |
| Fan | `fan@krikbuzz.live` | `Fan#Password1` |
| Fan | `critic@krikbuzz.live` | `Fan#Password1` |

> Defaults come from `ADMIN_EMAIL` / `ADMIN_PASSWORD` env vars — change them for any real deployment.

## Environment variables

### Backend (`backend/.env`)

| Variable | Required | Description |
|---|---|---|
| `DATABASE_URL` | ✅ | PostgreSQL connection string |
| `JWT_SECRET` | ✅ | Long random string for signing tokens |
| `CLIENT_ORIGIN` | ✅ | Frontend origin for CORS |
| `ADMIN_EMAIL` | ✅ | Seed admin email |
| `ADMIN_PASSWORD` | ✅ | Seed admin password (quote if it contains `#`) |
| `GEMINI_API_KEY` | optional | Enables Gemini AI; app degrades gracefully without it |
| `GEMINI_MODEL` | optional | Default `gemini-2.0-flash` |
| `PORT` | optional | Default `4000` |
| `SYNC_AI` | optional | `1` = await AI in tests |

### Frontend

No env vars needed — API calls go through `/api` proxy (dev) or `VITE_API_URL` if you split deployments.

## API reference

Base: `https://<backend>/api` · Auth: `Authorization: Bearer <token>`

### Health

```bash
curl http://localhost:4000/api/health
# {"status":"ok"}
```

### Auth

```bash
# Signup — contract shape
curl -X POST /api/auth/signup -H 'Content-Type: application/json' \
  -d '{"email":"fan@example.com","password":"password123","name":"Navya"}'
# → {"token":"...","user":{"id","email","name","role":"FAN",...}}

# Login
curl -X POST /api/auth/login -H 'Content-Type: application/json' \
  -d '{"email":"fan@example.com","password":"password123"}'
# → {"token":"...","user":{...}}

curl /api/auth/me -H "Authorization: Bearer $TOKEN"
```

### Matches & balls

```bash
curl /api/matches                              # all matches with snapshots
curl /api/matches/demo                         # match by slug or id
curl "/api/matches/demo/balls?since=0&limit=100"
# → {"matchId","since","count","latestSequence","balls":[{sequence,...}]}
# sequence is a strictly increasing integer per match
```

### Predictions

```bash
curl -X POST /api/matches/demo/predictions \
  -H "Authorization: Bearer $TOKEN" -H 'Content-Type: application/json' \
  -d '{"innings":1,"over":2,"bucket":"6-10"}'
# buckets: "0-5" | "6-10" | "11+"  (also accepts overNumber + 0|1|2)

curl "/api/matches/demo/leaderboard"           # ranked rows
curl "/api/leaderboard?matchId=<id>"           # or global
```

**Scoring:** exact bucket = **10 pts**, adjacent bucket = **3 pts**, otherwise **0**. One prediction per user per innings+over; locked once the over starts (any delivery bowled).

### Chat

```bash
curl -X POST /api/matches/demo/chat \
  -H "Authorization: Bearer $TOKEN" -H 'Content-Type: application/json' \
  -d '{"text":"Great match!"}'
# → 201 approved · 422 moderated/rejected · 429 rate limited (5 msgs / 10 s per user)
curl "/api/matches/demo/chat?limit=50"         # approved history
```

### Ask the Match

```bash
curl -X POST /api/matches/demo/ask -H 'Content-Type: application/json' \
  -d '{"question":"Who is the top scorer?"}'
# → {"answer":"...","source":"gemini"|"fallback"}
```

### Admin simulation

```bash
curl -X POST /api/matches/demo/simulate \
  -H "Authorization: Bearer $ADMIN_TOKEN" -H 'Content-Type: application/json' \
  -d '{"action":"step"}'        # step | start | stop
# Fans receive 403. speedMs optional (100–10000).
```

## WebSocket protocol

Connect: `wss://<host>/ws?matchId=demo&since=0&token=<jwt>` (`token` optional)

Messages (JSON):

```json
{"type":"snapshot","data":{...}}              // once on connect
{"type":"ball","seq":1,"data":{"ball":{...}}} // one per delivery, seq strictly increasing
{"type":"state"|"chat"|"ai"|"pong"|"error","data":{...}}
```

Client → server: `{"type":"ping"}` → `{"type":"pong"}` · `{"type":"resume","lastSequence":N}` replays missed balls.

**Replay guarantee:** on connect the server sends the snapshot, replays every persisted ball with `sequence > since` from Postgres, then flushes live events buffered during the read — ordered, gap-free, duplicate-free. Measured: 50 simultaneous clients, max delivery latency **9 ms** (contract: < 1 s).

## AI grounding strategy

- **Commentary**: generated asynchronously from the persisted ball row only — never blocks delivery. Gemini optional; deterministic template fallback.
- **Ask-the-Match**: answers are produced from a structured match-context query (score, batsmen, bowler, last over, target). Off-topic questions are refused; unavailable data is stated, never invented.
- **Chat moderation**: Gemini first, local keyword/spam fallback. Rejected messages are persisted for audit, return HTTP 422, and are never broadcast.

## Testing

```bash
cd backend
npm test        # 52 tests — engine unit, API contract, WS integration
npm run typecheck
cd ../frontend && npm run typecheck && npm run build
```

Coverage: health · signup/login · fan/admin roles · match retrieval · ball sequence · scoreboard math · WS live delivery · reconnect replay · **50 simultaneous clients + latency assertion** · prediction locking · duplicate prevention · scoring (10/3/0) · chat rate limit · moderation 422 · Ask factual accuracy · admin-only simulate.

Tests run against a dedicated `krikbuzz_test` database (see `backend/vitest.config.ts`, env `backend/.env.test`).

## Deployment

### Frontend → Vercel

```bash
cd frontend && vercel --prod
```

`vercel.json` handles SPA rewrites and SW cache headers.

### Backend → Railway / Render / Fly.io

Any Node host with **persistent WebSocket support** (not serverless). `Dockerfile` runs `prisma migrate deploy` on start.

### Database → Neon / Supabase / Railway Postgres

```bash
DATABASE_URL="postgresql://..." npx prisma migrate deploy
DATABASE_URL="postgresql://..." npm run db:seed
```

## Limitations & scaling to 100k fans

- **Single instance**: WS rooms, chat rate-limit locks and the simulator are in-process. Horizontal scaling requires the Redis Pub/Sub bus in `src/ws/bus.ts` (abstraction already in place — set `REDIS_URL` and wire the subscriber).
- **Chat rate limit** is per-user serialized in-process + DB count; at multi-instance scale move counters to Redis.
- **Postgres** handles ball writes via unique sequence + per-match lock; read replicas can serve snapshots/leaderboard at scale.
- **AI**: Gemini calls are async and cached per ball; fallback keeps latency at zero when the key is absent.
- **Frontend bundle** ~820 kB — code-split routes if needed.
