# IdeaVault

**Your messy ideas, turned into plans.** Paste a half-formed thought and IdeaVault saves it instantly, then adds a summary, a rough plan and next steps in the background. It links related ideas by meaning, picks one thing for you to focus on each week, and brings learning goals back on a spaced-repetition schedule.

[![Live demo](https://img.shields.io/badge/live%20demo-ideavault--gilt.vercel.app-059669?style=flat)](https://ideavault-gilt.vercel.app/)
![Node](https://img.shields.io/badge/Node.js-20-339933?style=flat&logo=node.js&logoColor=white)
![Python](https://img.shields.io/badge/Python-3.11-3776AB?style=flat&logo=python&logoColor=white)
![Postgres](https://img.shields.io/badge/Postgres-16-4169E1?style=flat&logo=postgresql&logoColor=white)
![Redis](https://img.shields.io/badge/Redis-7-DC382D?style=flat&logo=redis&logoColor=white)

**Live demo: https://ideavault-gilt.vercel.app/**

> The demo runs entirely on free tiers. If nobody has used it for a while, the first request can take up to a minute while services wake up. AI use is capped: 10 enrichments per user per hour, and 100 per day across all visitors.

---

## What it does

| Feature | What you get |
|---|---|
| **Ideas** | Dump a raw thought. It saves immediately. A background job adds a category, summary, viability note, phases (MVP / V1 / V2), estimated hours, next steps and domain-specific insights. The result appears on your screen live, with no refresh. |
| **Idea Graph** | Every idea is embedded as a vector. Ideas with similar meaning are linked in an interactive force-directed graph. The idea panel also lists similar ideas. |
| **Weekly Focus** | Enter your available hours, energy level and an optional domain. Get one thing to focus on this week and the first action to take, based on your active ideas and learning goals. |
| **Learning Goals** | Spaced repetition with the SM-2 algorithm. Rate your recall from 0 to 5 and the next review date adjusts. A daily job surfaces due goals when you have been capturing few ideas. |

Failed enrichments show a clear "failed" state with a retry button. Nothing stays stuck on "Enriching...".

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
    W->>P: enrich + embed (internal key)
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
    API --> PG[("Postgres 16<br/>pgvector")]
    API --> RD[("Redis 7<br/>queue, cache, pub/sub, rate limits")]
    API -->|"enrich / embed / focus"| AI["FastAPI AI service<br/>Groq + fastembed"]
    API -.->|traces| J["Jaeger"]
    AI -.->|traces| J
```

- **Next.js** (web): App Router, Clerk for sign-in, d3 for the graph, Socket.io client for live updates.
- **Fastify API**: REST endpoints, Clerk JWT check on every protected route, Zod validation on input, Redis cache on the ideas list, BullMQ job queue, and a Socket.io server on the same port.
- **Worker**: takes enrichment jobs, calls the AI service, saves results in one database transaction, then notifies the user. It runs inside the API process in production (`RUN_WORKER=true`) and as a separate process locally.
- **Python AI service**: calls Groq (`openai/gpt-oss-120b`) for enrichment and weekly focus, and runs `BAAI/bge-small-en-v1.5` locally with fastembed for 384-dimension embeddings. Only the API can call it (shared secret header).
- **Postgres + pgvector**: users, ideas, enrichments, goals, weekly check-ins, and the embedding column used for cosine similarity.
- **Redis**: job queue, ideas-list cache (5-minute TTL), pub/sub between worker and Socket.io, rate-limit counters.
- **Jaeger + OpenTelemetry**: one trace follows a request from the Node worker into the Python service.

## Engineering decisions

The full reasoning is in [DECISION_LOG.md](./DECISION_LOG.md): 9 decisions, each with the trade-offs and what changes at 10x scale. The short version:

- **Queue instead of inline AI calls.** The first version called the AI inside the request. It was slow and held database connections. Now the API returns right after saving and a worker does the AI step, with 3 attempts and exponential backoff.
- **Separate `Enrichment` table.** User-written data and AI-generated data stay apart, so enrichment can be regenerated without touching the idea.
- **pgvector instead of a separate vector database.** One less service and fast enough at this scale. Search is an exact scan today (no HNSW index yet).
- **Local embeddings.** fastembed removes a paid dependency. The trade-off is lower quality than hosted models and CPU-only speed.
- **SM-2 as a pure function.** No side effects, so it is unit-tested without mocks.
- **Per-route auth instead of a global hook.** Fastify's plugin scoping silently skipped a global hook during development, so every protected route declares its own `preHandler`.
- **Redis pub/sub between worker and sockets.** The worker and API are separate processes, so they cannot share memory.
- **OpenTelemetry across two languages.** The W3C `traceparent` header carries one trace from Node into Python.

### Reliability and safety

- **Atomic saves.** The worker writes the enrichment, the embedding and the status change in a single transaction. It never overwrites a status the user chose while waiting.
- **Failure handling.** After 3 failed attempts an idea moves to `FAILED` (pushed live to the browser) and can be retried from the UI.
- **Lost-job recovery.** Ideas stuck in `PENDING` are re-queued on a schedule, because free Redis can restart and drop jobs.
- **Auth.** Clerk JWT on every protected route. Socket connections are authenticated with the same token, and users join only their own room. Accounts are created on first request, so sign-up does not depend on webhook timing.
- **Input validation.** Zod schemas on all idea, search and check-in input, with a global error handler (bad input returns 400, not 500).
- **Limits.** 10 enrichments per user per hour (Redis `INCR` + `EXPIRE`, a fixed window) plus a global daily cap to protect the shared free AI quota.
- **Service-to-service.** The Python service rejects requests without the internal key. The Bull Board admin UI uses basic auth in production.
- **Prompt hygiene.** User text is trimmed and has common injection phrases removed before it reaches the model. This is best-effort, not a guarantee.

## Tech stack

| Layer | Technology |
|---|---|
| Frontend | Next.js 16, React 19, Tailwind CSS 4, d3, Clerk, socket.io-client |
| API | Fastify 5, TypeScript, Zod, Socket.io 4, BullMQ 5, Prisma 7 |
| AI service | Python 3.11, FastAPI, Groq (`openai/gpt-oss-120b`), fastembed (`BAAI/bge-small-en-v1.5`, 384-dim) |
| Data | PostgreSQL 16 + pgvector, Redis 7 |
| Observability | OpenTelemetry, Jaeger |
| Tests | Vitest (SM-2 algorithm, request validation) |
| Hosting | Vercel (web), Render (API + Redis), Neon (Postgres), Koyeb (AI service), all on free tiers |

## Run it locally

**You need:** Docker, Node.js 20, pnpm, Python 3.11, a [Clerk](https://clerk.com) account (free dev keys) and a [Groq](https://console.groq.com) API key (free).

```bash
# 1. Postgres (with pgvector), Redis, Jaeger
docker compose up -d

# 2. Install JS dependencies
pnpm install

# 3. Create env files, then fill in your keys (see the table below)
cp apps/api/.env.example apps/api/.env
cp apps/web/.env.example apps/web/.env
cp services/ai-worker/.env.example services/ai-worker/.env

# 4. Database migrations
cd apps/api && npx prisma migrate dev && cd ../..

# 5. AI service (new terminal)
cd services/ai-worker
python -m venv .venv
source .venv/bin/activate        # Windows PowerShell: .venv\Scripts\Activate.ps1
pip install -r requirements.txt
uvicorn main:app --reload --port 8000

# 6. API and worker (two more terminals)
pnpm --filter api dev            # http://localhost:3001 (REST + Socket.io)
pnpm --filter api worker         # enrichment worker

# 7. Web (another terminal)
pnpm --filter web dev            # http://localhost:3000
```

Tests: `pnpm --filter api test`

Jaeger UI is at http://localhost:16686. The queue dashboard is at http://localhost:3001/admin/queues (open in development, password-protected in production).

> **Clerk webhook (optional locally):** users are created on their first API request, so you don't need a webhook tunnel to develop. The webhook (`/api/webhooks/clerk`) is used to delete users when their Clerk account is deleted.

### Environment variables

| Where | Variable | Purpose |
|---|---|---|
| API | `DATABASE_URL` | Postgres connection string |
| API | `REDIS_URL` | Redis connection string |
| API | `CLERK_SECRET_KEY` | Verify Clerk tokens |
| API | `CLERK_WEBHOOK_SECRET` | Verify Clerk webhooks |
| API | `AI_WORKER_URL` | URL of the Python service |
| API | `AI_INTERNAL_KEY` | Shared secret sent to the Python service |
| API | `WEB_ORIGIN` | Allowed web origin(s) for CORS and sockets, comma-separated |
| API | `PORT` | HTTP port (default 3001) |
| API | `RUN_WORKER` | `true` to run the enrichment worker inside the API process |
| API | `WORKER_CONCURRENCY` | Parallel enrichment jobs (default 1) |
| API | `AI_DAILY_CAP` | Max enrichments per day across all users (default 100) |
| API | `ADMIN_PASSWORD` | Basic-auth password for `/admin/queues` in production |
| API | `OTEL_EXPORTER_OTLP_ENDPOINT` | Optional. Enables tracing in production |
| AI | `GROQ_API_KEY` | Groq API key |
| AI | `INTERNAL_API_KEY` | Must match the API's `AI_INTERNAL_KEY` |
| AI | `OTEL_EXPORTER_OTLP_TRACES_ENDPOINT` | Optional. Where to send traces |
| Web | `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`, `CLERK_SECRET_KEY` | Clerk keys |
| Web | `NEXT_PUBLIC_API_BASE_URL` | API URL (REST and sockets) |
| Web | `NEXT_PUBLIC_DEMO_VIDEO_URL` | Optional. Link for the landing page video button |

## Project structure

```
idea-vault/
  apps/
    api/            Fastify API, BullMQ worker, Prisma schema + migrations
    web/            Next.js app (landing page, dashboard, graph, focus, goals)
  services/
    ai-worker/      Python FastAPI service (enrichment, embeddings, weekly focus)
  packages/
    types/          Shared TypeScript types
  DECISION_LOG.md   Architecture decisions and trade-offs
  docker-compose.yml  Local Postgres + pgvector, Redis, Jaeger
```

## Known limitations

- **Free hosting.** Services sleep when idle, so the first request can be slow. The free Redis can lose queued jobs on restart (recovered automatically, within about 30 minutes).
- **Shared AI budget.** The free Groq quota is shared by every visitor, hence the daily cap.
- **Similarity threshold (0.65) is not tuned.** It was picked by eye. The graph may link too much or too little on different data.
- **"Cognitive load" is a simple proxy.** Goal reminders are only surfaced if you captured fewer than 5 ideas in the last 7 days.
- **Dev authentication.** The demo uses Clerk development keys, so a "Development mode" badge appears on sign-in.
- **The app is desktop-first.** The landing page is responsive, the dashboard is not yet.

## Roadmap

- Semantic search bar in the UI (the `/api/ideas/search` endpoint already exists)
- HNSW index on the embedding column
- Load test with real numbers
- Mobile layout for the app
- CI (type-check, tests, build)

---

Built by Janhavi. [GitHub](https://github.com/quynx-dot) · [LinkedIn](https://linkedin.com/in/janhavi-ghanghav)
