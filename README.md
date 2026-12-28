# IdeaVault

**Your messy ideas, turned into plans.** Paste a half-formed thought and IdeaVault saves it instantly, then adds a summary, a rough plan and next steps in the background. It links related ideas by meaning, suggests one thing to focus on each week, and brings learning goals back on a spaced-repetition schedule.

[![Live demo](https://img.shields.io/badge/live%20demo-ideavault--gilt.vercel.app-059669?style=flat)](https://ideavault-gilt.vercel.app/)
![Node](https://img.shields.io/badge/Node.js-22-339933?style=flat&logo=node.js&logoColor=white)
![Python](https://img.shields.io/badge/Python-3.11-3776AB?style=flat&logo=python&logoColor=white)
![Postgres](https://img.shields.io/badge/Postgres-pgvector-4169E1?style=flat&logo=postgresql&logoColor=white)
![Redis](https://img.shields.io/badge/Redis-BullMQ-DC382D?style=flat&logo=redis&logoColor=white)

**Live demo: https://ideavault-gilt.vercel.app/**

> The demo runs on free tiers. After a period of inactivity, the first request can take a minute or more while services wake up. Enrichment is limited to 10 ideas per user per hour.

---

## What it does

| Feature | What you get |
|---|---|
| **Ideas** | Dump a raw thought. It saves immediately, and a background job adds a category, summary, viability note, phases, estimated hours, next steps and domain-specific insights. The result appears live. |
| **Idea Graph** | Ideas are embedded as vectors, and similar ones are linked in an interactive force-directed graph. |
| **Weekly Focus** | Enter your available hours, energy level and an optional domain to get one focus for the week and a first action. |
| **Learning Goals** | Spaced repetition with the SM-2 algorithm. Rate your recall from 0 to 5 and the next review date adjusts. |

A failed enrichment shows a "failed" state with a retry button.

## How an idea flows through the system

```mermaid
sequenceDiagram
    participant U as Browser
    participant A as Fastify API
    participant R as Redis
    participant W as Worker
    participant P as Python AI service
    participant D as Postgres + pgvector

    U->>A: POST /ideas (Clerk JWT)
    A->>D: save idea (PENDING)
    A->>R: enqueue enrichment job
    A-->>U: 201 (before any AI work)
    W->>R: take job
    W->>P: enrich + embed (shared secret)
    P-->>W: structured enrichment + 384-dim vector
    W->>D: one transaction: enrichment + embedding + status
    W->>R: publish "enrichment complete"
    R-->>A: pub/sub message
    A-->>U: Socket.io event to the user's room
```

## Architecture

```mermaid
flowchart LR
    B["Browser<br/>Next.js 16 + React 19"] -->|"REST + Clerk JWT"| API["Fastify API<br/>Socket.io + BullMQ worker"]
    B <-->|"WebSocket (token verified)"| API
    API --> PG[("Postgres<br/>pgvector")]
    API --> RD[("Redis<br/>queue, cache, pub/sub, rate limits")]
    API -->|"enrich / embed / focus"| AI["FastAPI AI service<br/>Groq + fastembed"]
    API -.->|optional traces| J["Jaeger"]
    AI -.->|optional traces| J
```

- **Web:** Next.js App Router, Clerk sign-in, d3 graph, Socket.io client.
- **API:** REST endpoints with Clerk JWT checks, Zod validation, a Redis cache for the ideas list, a BullMQ queue and Socket.io on the same port.
- **Worker:** calls the AI service, saves results in one transaction, then notifies the user. Hosted, it runs inside the API process (`RUN_WORKERS=true`); locally, it runs separately.
- **AI service:** Groq (`openai/gpt-oss-120b`) for enrichment and weekly focus, and `BAAI/bge-small-en-v1.5` through fastembed for embeddings.

## Engineering decisions

The full reasoning is in [DECISION_LOG.md](./DECISION_LOG.md).

- **Queue instead of inline AI calls.** The API returns right after saving. The worker makes up to 3 attempts, with exponential backoff and jitter: the first retry comes after 10 to 20 seconds and the second after 20 to 40.
- **Separate `Enrichment` table.** User-written and AI-generated data stay apart.
- **pgvector instead of a separate vector database.** One less service. Search is currently an exact scan.
- **Local embeddings.** No paid embedding API, at the cost of CPU-only speed.
- **SM-2 as a pure function.** Easy to unit test.
- **Per-route auth.** Each protected route declares its own `preHandler`.
- **Redis pub/sub between worker and sockets.** It works whether or not they share a process.

## Reliability and safety

- The enrichment, embedding and status change are saved in one transaction, without overwriting a status the user chose.
- After 3 failed attempts an idea is marked `FAILED` and can be retried.
- If the job cannot be queued, the saved idea is marked `FAILED` too, so it is not left pending.
- Socket connections are authenticated, and users join only their own room.
- Accounts are created on the first authenticated request, so sign-up does not depend on webhook timing.
- Enrichment is limited per user with a fixed window (one Redis script, so the count and its expiry are set together).
- The AI service checks a shared secret when `AI_WORKER_SECRET` is set.
- The queue dashboard is password-protected in production.
- Common prompt-injection phrases are stripped from user text. This is best-effort only.

## Tech stack

| Layer | Technology |
|---|---|
| Frontend | Next.js 16, React 19, Tailwind CSS 4, d3, Clerk, socket.io-client |
| API | Fastify 5, TypeScript, Zod, Socket.io 4, BullMQ 5, Prisma 7 |
| AI service | Python 3.11, FastAPI, Groq, fastembed |
| Data | PostgreSQL + pgvector, Redis |
| Observability | OpenTelemetry, Jaeger |
| Tests | Vitest |
| Hosting | Vercel (web), Render (API, AI service, Redis), Neon (Postgres) |

## Run it locally

**You need:** Docker, Node.js 22, pnpm, Python 3.11, a [Clerk](https://clerk.com) account and a [Groq](https://console.groq.com) API key.

```bash
# 1. Postgres, Redis, Jaeger
docker compose up -d

# 2. Dependencies
pnpm install

# 3. Env files: fill them in using the table below
cp apps/api/.env.example apps/api/.env
cp services/ai-worker/.env.example services/ai-worker/.env
touch apps/web/.env.local

# 4. Database
cd apps/api && npx prisma migrate dev && npx prisma generate && cd ../..

# 5. AI service (new terminal)
cd services/ai-worker
python -m venv .venv
source .venv/bin/activate        # Windows PowerShell: .venv\Scripts\Activate.ps1
pip install -r requirements.txt
uvicorn main:app --reload --port 8000

# 6. API and worker (separate terminals)
pnpm --filter api dev            # http://localhost:3001
pnpm --filter api worker

# 7. Web (another terminal)
pnpm --filter web dev            # http://localhost:3000
```

Tests: `pnpm --filter api test`

Jaeger: http://localhost:16686. Queue dashboard: http://localhost:3001/admin/queues

### Environment variables

| Where | Variable | Purpose |
|---|---|---|
| API | `DATABASE_URL` | Postgres connection string |
| API | `REDIS_URL` | Redis connection string |
| API | `CLERK_SECRET_KEY` | Verify Clerk tokens |
| API | `CLERK_WEBHOOK_SECRET` | Verify Clerk webhooks |
| API | `AI_WORKER_URL` | AI service URL, without a trailing slash |
| API, AI | `AI_WORKER_SECRET` | Shared secret, same value on both |
| API | `WEB_ORIGIN` | Allowed web origins, comma-separated |
| API | `PORT` | HTTP port (default 3001) |
| API | `RUN_WORKERS` | `true` to run the worker inside the API |
| API | `ADMIN_PASSWORD` | Password for `/admin/queues` |
| API, AI | `OTEL_EXPORTER_OTLP_ENDPOINT` | Optional, enables tracing |
| AI | `GROQ_API_KEY` | Groq API key |
| Web | `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`, `CLERK_SECRET_KEY` | Clerk keys |
| Web | `NEXT_PUBLIC_API_BASE_URL` | API URL for REST |
| Web | `NEXT_PUBLIC_SOCKET_URL` | API URL for live updates |
| Web | `NEXT_PUBLIC_DEMO_VIDEO_URL` | Optional demo video link |

## Project structure

```
idea-vault/
  apps/
    api/            Fastify API, BullMQ worker, Prisma schema + migrations
    web/            Next.js app
  services/
    ai-worker/      FastAPI AI service
  packages/
    types/          Shared TypeScript types
```

## Known limitations

- Free services sleep when idle, and free Redis can lose queued jobs on restart. There is no automatic recovery for lost jobs.
- The Groq free quota is shared by all users, with no global cap.
- The similarity threshold (0.65) has not been tuned.
- The demo uses Clerk development keys.
- The app has a responsive layout for phones but has not been widely tested on real devices.

## Roadmap

- Semantic search bar in the UI (the API endpoint already exists)
- HNSW index on the embedding column
- Recovery for stuck jobs
- Load testing

---

Built by Janhavi. [GitHub](https://github.com/janhavi-ghanghav) · [LinkedIn](https://linkedin.com/in/janhavi-ghanghav)