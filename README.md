# 🏏 KRIKBUZZ LIVE
### Every Ball. Every Moment. Every Fan.

**An AI-powered, real-time cricket experience built for the India AI Open Round 2 – Full Stack Developer Challenge.**

Krikbuzz Live brings cricket fans closer to the game through live score updates, ball-by-ball commentary, match predictions, interactive fan discussions, leaderboards, and AI-powered match insights.

Built with a full-stack architecture, persistent match data, real-time WebSocket communication, and Google Gemini integration, the platform delivers an engaging cricket experience.

---

## 📸 Screenshots

| Homepage | Live Match Centre |
|---|---|
| ![Krikbuzz Homepage](docs/screenshots/screenshot-1.jpg) | ![Live Match Centre](docs/screenshots/screenshot-2.jpg) |

| AI Match Assistant | Leaderboard |
|---|---|
| ![AI Match Assistant](docs/screenshots/screenshot-3.jpg) | ![Leaderboard](docs/screenshots/screenshot-4.jpg) |

### Mobile Experience

![Krikbuzz Mobile View](docs/screenshots/screenshot-5.jpg)

---

## ✨ Key Features

### 🏟️ Live Match Centre
- Real-time cricket scoreboard.
- Ball-by-ball match updates.
- Automatic match simulation for the demo match.
- Accurate runs, wickets, overs, and run-rate tracking.
- Live match state synchronization.

### 📊 Smart Match Predictions
- Predict the runs scored in the next over.
- Three prediction buckets: `0-5`, `6-10`, and `11+`.
- Predictions lock when the over begins.
- Automatic points calculation.
- Personal and global leaderboards.

### 🤖 AI-Powered Match Assistant
- Ask questions about the ongoing match.
- Get answers using structured match data.
- AI-generated ball-by-ball commentary.
- Deterministic fallback responses when Gemini is unavailable.
- Responses are grounded in available match information.

### 💬 Fan Chat
- Interactive match discussions.
- Real-time chat updates.
- AI-assisted content moderation.
- Rate limiting to reduce spam and abuse.

### 🔐 Authentication & Authorization
- User registration and login.
- JWT-based authentication.
- Password hashing using bcrypt.
- Role-based access control for fans and administrators.
- Server-side authorization for administrative operations.

### 🏆 Leaderboard
- Track prediction performance.
- Compare scores with other fans.
- View match-specific and global rankings.

### 📱 Responsive Experience
- Mobile-first interface.
- Progressive Web App support.
- Responsive match centre and dashboard.
- Interactive UI with Framer Motion.

---

## 🛠️ Technology Stack

| Layer | Technologies |
|---|---|
| Frontend | React 18, Vite, TypeScript |
| Styling | Tailwind CSS |
| Animations | Framer Motion |
| Routing | React Router |
| Charts | Recharts |
| Icons | Lucide |
| Backend | Node.js, Express.js, TypeScript |
| Database | PostgreSQL |
| ORM | Prisma |
| Authentication | JWT, bcrypt |
| Real-time Communication | WebSockets (`ws`) |
| AI Integration | Google Gemini |
| Testing | Vitest, Supertest, WebSocket Integration Tests |
| Deployment | Vercel, Railway / Render / Fly.io |
| Optional Scaling | Redis Pub/Sub |

---

## 🏗️ System Architecture

```text
                  ┌──────────────────────────────┐
                  │         React SPA            │
                  │          :5173               │
                  │                              │
                  │ Home · Matches · Match Centre│
                  │ Leaderboard · Profile        │
                  │                              │
                  │ Scoreboard · Predictions     │
                  │ Commentary · Chat · Ask AI   │
                  └──────────────┬───────────────┘
                                 │
                     HTTPS /api  │  WSS /ws
                                 │
                  ┌──────────────▼───────────────┐
                  │       Express API           │
                  │        + WS Hub              │
                  │           :4000             │
                  │                             │
                  │ Authentication              │
                  │ Match Management            │
                  │ Match Engine & Simulator    │
                  │ Prediction Service          │
                  │ Leaderboard                 │
                  │ Chat & Moderation           │
                  │ AI Service                  │
                  │ WebSocket Replay            │
                  └──────────────┬───────────────┘
                                 │
                              Prisma
                                 │
                  ┌──────────────▼──────────────┐
                  │        PostgreSQL           │
                  │                             │
                  │ Users                       │
                  │ Matches                     │
                  │ Innings                     │
                  │ Balls                       │
                  │ Predictions                 │
                  │ Chat Messages               │
                  └─────────────────────────────┘

                  Optional Redis Pub/Sub
                  for multi-instance fan-out
```

### Ball Processing Flow

Every simulated delivery follows this flow:

```text
Ball Simulator
      ↓
Match Engine
      ↓
Generate Next Delivery
      ↓
Persist Ball in PostgreSQL
      ↓
Assign Unique Sequence Number
      ↓
Broadcast Through WebSocket
      ↓
Generate AI Commentary Asynchronously
      ↓
Update Connected Clients
```

**PostgreSQL is the source of truth.** Persisting each delivery before broadcasting makes it possible for reconnecting clients to retrieve missed balls from the database.

---

## 🚀 Getting Started

Follow these steps to run Krikbuzz Live locally.

### Prerequisites

Make sure you have installed:

- Node.js
- npm
- Docker and Docker Compose
- PostgreSQL (or use the provided Docker setup)
- Google Gemini API key (optional)

### 1. Clone the Repository

```bash
git clone <YOUR_GITHUB_REPOSITORY_URL>
cd krikbuzz-live
```

Replace the repository URL with your actual GitHub repository URL.

### 2. Start the Database

```bash
docker compose up -d
```

### 3. Configure the Backend

```bash
cd backend
cp .env.example .env
```

Configure the required environment variables in `backend/.env`.

### 4. Install Dependencies and Initialize Database

```bash
npm install
npx prisma migrate dev
npm run db:seed
```

### 5. Start the Backend

```bash
npm run dev
```

The backend API runs on:

```text
http://localhost:4000
```

The WebSocket endpoint is:

```text
ws://localhost:4000/ws
```

### 6. Start the Frontend

Open another terminal:

```bash
cd frontend
npm install
npm run dev
```

The frontend runs on:

```text
http://localhost:5173
```

### 7. Open the Demo Match

```text
http://localhost:5173/matches/demo
```

The demo match automatically simulates deliveries continuously.

---

## 🔑 Demo Accounts

The following accounts are intended for local demonstration and testing.

| Role | Email | Password |
|---|---|---|
| Admin | `admin@krikbuzz.live` | `Admin#Krikbuzz1` |
| Fan | `fan@krikbuzz.live` | `Fan#Password1` |
| Fan | `critic@krikbuzz.live` | `Fan#Password1` |

**Security note:** These are development credentials. Never use default demo passwords in a production deployment. Configure secure credentials through environment variables.

---

## ⚙️ Environment Variables

### Backend – `backend/.env` 

| Variable | Required | Description |
|---|---|---|
| `DATABASE_URL` | Yes | PostgreSQL connection string |
| `JWT_SECRET` | Yes | Secret used to sign JWT tokens |
| `CLIENT_ORIGIN` | Yes | Frontend origin for CORS |
| `ADMIN_EMAIL` | Yes | Administrator account email |
| `ADMIN_PASSWORD` | Yes | Administrator account password |
| `GEMINI_API_KEY` | Optional | Enables Google Gemini integration |
| `GEMINI_MODEL` | Optional | Gemini model; default: `gemini-2.0-flash` |
| `PORT` | Optional | Backend port; default: `4000` |
| `SYNC_AI` | Optional | Set to `1` to await AI operations in tests |

### Frontend

No environment variables are required for the standard local development setup.

For a separate frontend/backend deployment, configure:

```env
VITE_API_URL=https://your-backend-domain.com
```

---

## 📡 API Reference

Base URL:

```text
http://localhost:4000/api
```

Protected endpoints use:

```http
Authorization: Bearer <token>
```

### 1. Health Check

**GET** `/api/health` 

```bash
curl http://localhost:4000/api/health
```

Expected response:

```json
{
  "status": "ok"
}
```

### 2. Authentication

**POST** `/api/auth/signup` 

```json
{
  "email": "fan@example.com",
  "password": "password123",
  "name": "Navya"
}
```

**POST** `/api/auth/login` 

```json
{
  "email": "fan@example.com",
  "password": "password123"
}
```

Successful authentication returns a token and user information:

```json
{
  "token": "<jwt-token>",
  "user": {
    "id": "<user-id>",
    "email": "fan@example.com",
    "name": "Navya",
    "role": "FAN"
  }
}
```

**GET** `/api/auth/me` 

Returns the authenticated user's information.

### 3. Matches and Ball History

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/matches` | Retrieve available matches |
| GET | `/api/matches/:id` | Retrieve a specific match |
| GET | `/api/matches/:id/balls` | Retrieve ball history |

Example:

```bash
curl "http://localhost:4000/api/matches/demo/balls?since=0&limit=100"
```

The response contains:

- Match ID
- Requested sequence position
- Number of returned deliveries
- Latest sequence number
- Ball history

Each delivery has a strictly increasing integer sequence number within its match.

### 4. Predictions

**POST** `/api/matches/:id/predictions` 

Example request:

```json
{
  "innings": 1,
  "over": 2,
  "bucket": "6-10"
}
```

Supported buckets:

```text
0-5
6-10
11+
```

Prediction scoring:

| Prediction Result | Points |
|---|---:|
| Exact bucket | 10 |
| Adjacent bucket | 3 |
| Incorrect bucket | 0 |

Rules:
- One prediction per user per innings and over.
- Predictions lock when the over starts.
- A delivery starting the over locks predictions, including an illegal delivery if applicable.

### 5. Leaderboard

**GET** `/api/matches/:id/leaderboard` 

Returns match-specific prediction rankings.

**GET** `/api/leaderboard` 

Supports global rankings and an optional `matchId` query parameter.

### 6. Fan Chat

**POST** `/api/matches/:id/chat` 

Example:

```json
{
  "text": "Great match!"
}
```

Possible responses:

| HTTP Status | Meaning |
|---|---|
| 201 | Message approved |
| 422 | Message rejected by moderation |
| 429 | Rate limit exceeded |

Rate limit: 5 messages per 10 seconds per user.

**GET** `/api/matches/:id/chat` 

Retrieves approved chat history.

### 7. Ask the Match

**POST** `/api/matches/:id/ask` 

Example:

```json
{
  "question": "Who is the top scorer?"
}
```

Example response:

```json
{
  "answer": "The answer based on the available match data.",
  "source": "gemini"
}
```

The response source can be `gemini` or `fallback`.

### 8. Admin Match Simulation

**POST** `/api/matches/:id/simulate` 

Example:

```json
{
  "action": "step"
}
```

Supported actions:

- `step` 
- `start` 
- `stop` 

Only authorized administrators can control match simulation. Fan accounts receive HTTP 403.

---

## 🔌 WebSocket Protocol

Krikbuzz Live uses WebSockets to deliver match updates to connected clients.

### Connection

```text
ws://localhost:4000/ws?matchId=demo&since=0&token=<jwt>
```

The token is optional for public match updates.

### Server Messages

**Snapshot**

```json
{
  "type": "snapshot",
  "data": {}
}
```

**Ball Update**

```json
{
  "type": "ball",
  "seq": 1,
  "data": {
    "ball": {}
  }
}
```

Other supported message types include:

```text
state
chat
ai
pong
error
```

### Client Messages

Ping:

```json
{
  "type": "ping"
}
```

Resume:

```json
{
  "type": "resume",
  "lastSequence": 10
}
```

### Reconnection and Replay Strategy

The WebSocket replay mechanism is designed to prevent missed or duplicated deliveries during reconnection.

1. Client connects with its last received sequence number.
2. Server sends the current match snapshot.
3. Server retrieves persisted deliveries with sequence numbers greater than the client's last sequence.
4. New live events received during replay are temporarily buffered.
5. Buffered events are flushed in sequence order.
6. Live delivery continues.

This design uses PostgreSQL as the source of truth and supports ordered replay of missed deliveries.

---

## 🧠 AI Integration and Grounding

Google Gemini powers three major AI features.

### 1. AI Ball-by-Ball Commentary

- Commentary is generated asynchronously.
- The persisted delivery data is used as the input.
- AI processing does not block the delivery pipeline.
- Deterministic fallback commentary is available when Gemini is unavailable.

### 2. Ask the Match

The assistant uses structured match context, including available information about:

- Current score
- Batters
- Bowler
- Recent over
- Match target

The assistant is designed to answer questions using available match facts, refuse unrelated questions, and communicate when information is unavailable rather than inventing statistics.

### 3. AI Chat Moderation

- Gemini-based moderation when configured.
- Local keyword and spam fallback.
- Rejected messages are not broadcast.
- Moderation outcomes can be retained for auditing.

---

## 🧪 Testing and Quality Assurance

The project uses Vitest, Supertest, and WebSocket integration tests.

### Run Backend Tests

```bash
cd backend
npm test
```

### Run Backend Type Checking

```bash
npm run typecheck
```

### Run Frontend Checks

```bash
cd frontend
npm run typecheck
npm run build
```

### Test Coverage

The documented test suite covers:

- Health endpoint.
- User signup and login.
- Authentication and role authorization.
- Match retrieval.
- Ball sequencing.
- Scoreboard calculations.
- WebSocket live delivery.
- Reconnection and missed-ball replay.
- Concurrent WebSocket clients.
- Prediction locking and duplicate prevention.
- Prediction scoring.
- Chat rate limiting.
- AI moderation responses.
- Ask-the-Match factual behavior.
- Administrator-only simulation.

The backend tests use a dedicated test database:

```text
krikbuzz_test
```

Configuration:

```text
backend/vitest.config.ts
backend/.env.test
```

**Testing note:** Keep the reported test count and performance measurements synchronized with the latest successful test run.

---

## 🚀 Deployment

### Frontend – Vercel

```bash
cd frontend
vercel --prod
```

The frontend deployment uses SPA rewrites and service-worker cache headers configured in `vercel.json`.

### Backend – Railway / Render / Fly.io

The backend requires a Node.js hosting environment that supports persistent WebSocket connections. A serverless-only deployment is not suitable for the current persistent WebSocket architecture.

The Dockerfile handles application startup and Prisma migration deployment.

### Database – PostgreSQL

Supported deployment options include:

- Neon
- Supabase
- Railway PostgreSQL

Run production migrations:

```bash
npx prisma migrate deploy
```

Seed the database if required:

```bash
npm run db:seed
```

Configure production environment variables securely through your hosting provider. Never commit `.env` files or API keys.

---

## 📈 Engineering Highlights

| Engineering Area | Implementation |
|---|---|
| Persistent Match Data | PostgreSQL with Prisma ORM |
| Delivery Ordering | Unique per-match ball sequence |
| Live Communication | WebSocket-based updates |
| Reconnection | Database-backed missed-ball replay |
| Authentication | JWT and bcrypt |
| Authorization | Server-side role checks |
| Predictions | Per-over locking and scoring |
| Chat Safety | Rate limiting and AI moderation |
| AI Commentary | Asynchronous generation |
| AI Grounding | Structured match context |
| Reliability | Deterministic AI fallbacks |
| Quality Assurance | API and WebSocket integration tests |

---

## ⚖️ Current Limitations and Future Improvements

Krikbuzz Live is designed with a foundation for future scalability. The current implementation has some single-instance limitations.

### Current Limitations

- **Single-instance WebSocket rooms:** Match fan-out and connection management currently operate within one backend instance.
- **In-memory coordination:** Chat rate-limit locks and simulation coordination are not yet distributed across multiple backend instances.
- **Redis integration:** A Redis bus abstraction exists, but complete Redis subscriber wiring and deployment configuration are required for distributed fan-out.
- **Database scaling:** PostgreSQL read replicas and additional query optimization can help support larger workloads.
- **Frontend bundle size:** The documented production bundle is approximately 820 kB; route-level code splitting is a planned optimization.

### Future Enhancements

- Complete Redis Pub/Sub integration for horizontal scaling.
- Distributed chat rate limiting.
- Scalable match simulation workers.
- Push notifications for important match events.
- Enhanced offline PWA scorecards.
- Voice-based match queries.
- Frontend route-level code splitting.
- Advanced analytics and match insights.

---

## 🎯 Project Objective

The goal of Krikbuzz Live is to combine real-time full-stack engineering with AI-powered cricket experiences.

The project demonstrates how modern web technologies can work together to provide:

- Real-time data synchronization.
- Persistent match state.
- Interactive fan engagement.
- Prediction-based gamification.
- AI-assisted information retrieval.
- Secure authentication and authorization.
- Reliable reconnection and event replay.

---

## 👩‍💻 Built For

**India AI Open Round 2 – Full Stack Developer Challenge**

**Project:** Krikbuzz Live  
**Category:** Full Stack Development + Artificial Intelligence  
**Focus:** Real-Time Systems, AI Integration, Cricket Analytics, and Fan Engagement

---

### 🏏 KRIKBUZZ LIVE

**The game never stops. Neither should the experience.**
