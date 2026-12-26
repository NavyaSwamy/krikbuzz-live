# KRIKBUZZ LIVE

AI-powered cricket platform for the India AI Open Round 2 Full Stack Developer Challenge.

## Stack

- **Frontend**: React 18 + Vite + TypeScript, Tailwind CSS, Framer Motion, React Router, Recharts, Lucide
- **Backend**: Node.js + Express + TypeScript, Prisma ORM, PostgreSQL, JWT + bcrypt, native `ws` WebSockets
- **AI**: Google Gemini (commentary, Ask-the-Match, chat moderation) with deterministic fallbacks
- **Tests**: Vitest + Supertest + WebSocket integration tests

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

> Defaults come from `ADMIN_EMAIL` / `ADMIN_PASSWORD` env vars in `backend/.env` — change them for any real deployment.

## Environment variables

### Backend (`backend/.env`)

| Variable | Required | Description |
|---|---|---|
| `DATABASE_URL` | ✅ | PostgreSQL connection string |
| `JWT_SECRET` | ✅ | Long random string for signing tokens |
| `CLIENT_ORIGIN` | ✅ | Frontend origin for CORS (e.g. `https://krikbuzz.vercel.app`) |
| `ADMIN_EMAIL` | ✅ | Seed admin email |
| `ADMIN_PASSWORD` | ✅ | Seed admin password (quote if it contains `#`) |
| `GEMINI_API_KEY` | optional | Enables Gemini AI; app degrades gracefully without it |
| `GEMINI_MODEL` | optional | Default `gemini-2.0-flash` |
| `PORT` | optional | Default `4000` |
| `SYNC_AI` | optional | `1` = await AI in tests |

### Frontend

No env vars needed — API calls go through `/api` proxy (dev) or `VITE_API_URL` if you split deployments.

## Deployment

### Frontend → Vercel

```bash
cd frontend
vercel --prod
```

`vercel.json` handles SPA rewrites and SW cache headers.

### Backend → Railway / Render / Fly.io

Any Node host with **persistent WebSocket support** (not serverless). Recommended: **Railway** or **Render**.

```bash
docker build -t krikbuzz-backend backend/
```

Set env vars in the host dashboard. `Dockerfile` runs `prisma migrate deploy` on start.

### Database → Neon / Supabase / Railway Postgres

Create a managed Postgres, set `DATABASE_URL`, run migrations:

```bash
cd backend
DATABASE_URL="postgresql://..." npx prisma migrate deploy
DATABASE_URL="postgresql://..." npm run db:seed
```

## Demo accounts (after seed)

- Admin: `admin@krikbuzz.live` / value of `ADMIN_PASSWORD` in `backend/.env`
- Fan: `fan@krikbuzz.live` / `Fan#Password1`

## API overview

Base: `https://<backend>/api`

- `POST /auth/signup` · `POST /auth/login` · `GET /auth/me` · `PATCH /auth/me`
- `GET /matches` · `GET /matches/:id` · `GET /matches/:id/balls?since=` · `POST /matches/:id/simulate` (admin)
- `POST /matches/:id/predictions` · `GET /matches/:id/leaderboard` · `GET /leaderboard`
- `POST /chat` · `GET /matches/:id/chat`
- `POST /matches/:id/ask` · `GET /matches/:id/ai-commentary`
- `GET /admin/stats` · `GET /admin/overview` · `GET /admin/chat` · `GET /admin/users` (admin)
- `WS /ws?matchId=<id>&since=<seq>` — `{type:"ball",seq,data}` events

## Features

- Live match centre: real-time scoreboard, ball-by-ball commentary, over-wise run chart
- Ball simulator engine (deterministic, seedable) with admin controls (step / auto / speed)
- Prediction system: fans predict runs per over buckets (0–5 / 6–10 / 11+); 10/3/0 points
- Live leaderboard (global + per-match) with rank movement and avatars
- Fan chat with AI moderation (Gemini + local fallback), 5 msgs/10s rate limit
- Ask-the-Match AI assistant grounded in stored match data
- User profiles, prediction history, achievements
- Admin dashboard: stats, live ops (WS clients, deliveries, activity), match creation, simulator control, chat moderation
- PWA: installable, offline shell, cached scorecard with stale-data indicator

## Testing

```bash
cd backend
npm test        # 47 tests: engine unit, API (supertest), WebSocket integration
npm run typecheck
cd ../frontend && npm run typecheck && npm run build
```

Tests run against a dedicated `krikbuzz_test` database (see `backend/vitest.config.ts`).
