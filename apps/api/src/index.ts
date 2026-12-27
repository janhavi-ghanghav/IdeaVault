import './lib/tracing'
import './lib/env'
import Fastify from 'fastify'
import cors from '@fastify/cors'
import helmet from '@fastify/helmet'
import { ideasRoutes } from './routes/ideas'
import { webhookRoutes } from './routes/webhooks'
import { createServer } from 'http'
import { Server } from 'socket.io'
import { subscriber } from './lib/cache'
import { focusRoutes } from './routes/focus'
import { goalsRoutes } from './routes/goals'
import { setupBullBoard } from './queue/board'
import { graphRoutes } from './routes/graph'
import { scheduleDailyReviewCheck } from './queue/review.worker'
import { prisma } from './lib/prisma'
import { redis } from './queue'
import { ZodError } from 'zod'
import { verifyToken } from '@clerk/backend'
const isDev = process.env.NODE_ENV !== 'production'

const server = Fastify({
  logger: isDev
    ? {
      transport: {
        target: 'pino-pretty'
      }
    }
    : true
})

const WEB_ORIGINS = (process.env.WEB_ORIGIN ?? 'http://localhost:3000')
  .split(',')
  .map(origin => origin.trim().replace(/\/$/, ''))

console.log('[CORS] allowed origins:', JSON.stringify(WEB_ORIGINS))
export const io = new Server(server.server, {
  cors: { origin: WEB_ORIGINS, methods: ['GET', 'POST'] }
})

server.addContentTypeParser('application/json', { parseAs: 'string' }, function (req, body, done) {
  try {
    const json = JSON.parse(body as string)
      ; (req as any).rawBody = body
    done(null, json)
    } catch (err: any) {
    err.statusCode = 400
    done(err, undefined)
  }
})

server.decorateRequest('userId', '')

server.register(cors, {
  origin: WEB_ORIGINS,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
})

server.setErrorHandler((err, request, reply) => {
  if (err instanceof ZodError) {
    return reply.status(400).send({
      error: 'Invalid request',
      issues: err.issues.map(i => ({ path: i.path.join('.'), message: i.message })),
    })
  }
  request.log.error(err)
  const status = (err as { statusCode?: number }).statusCode ?? 500
  return reply.status(status).send({
    error: status >= 500 ? 'Internal server error' : (err as Error).message,
  })
})
server.register(helmet)
server.register(webhookRoutes, { prefix: '/api' })
server.register(ideasRoutes, { prefix: '/api' })
server.register(focusRoutes, { prefix: '/api' })
server.register(goalsRoutes, { prefix: '/api' })
const bullBoardAdapter = setupBullBoard()
server.register(async scoped => {
  scoped.addHook('onRequest', async (req, reply) => {
    if (process.env.NODE_ENV === 'development') return // open only when explicitly in development
    const expected =
      'Basic ' + Buffer.from(`admin:${process.env.ADMIN_PASSWORD ?? ''}`).toString('base64')
    if (!process.env.ADMIN_PASSWORD || req.headers.authorization !== expected) {
      reply.header('WWW-Authenticate', 'Basic realm="queues"')
      return reply.status(401).send('Unauthorized')
    }
  })
  scoped.register(bullBoardAdapter.registerPlugin(), { prefix: '/admin/queues' })
})
server.register(graphRoutes, { prefix: '/api' })

io.use(async (socket, next) => {
  try {
    const token = socket.handshake.auth?.token
    const payload = await verifyToken(token, { secretKey: process.env.CLERK_SECRET_KEY! })
    socket.data.clerkId = payload.sub
    next()
  } catch {
    next(new Error('unauthorized'))
  }
})

io.on('connection', (socket) => {
  // Room comes from the verified token, never from the client.
  socket.join(`user:${socket.data.clerkId}`)
  console.log(`[Socket.IO] Client connected: ${socket.id}`)

  socket.on('disconnect', () => {
    console.log(`[Socket.IO] Client disconnected: ${socket.id}`)
  })
})

subscriber.subscribe('enrichment:complete', (err) => {
  if (err)
    console.error('[PubSub] Subscribe error: ', err)
  else
    console.log(`[PubSub] Subscribed to enrichment:complete`)
})

subscriber.subscribe('goals:due', (err) => {
  if (err) console.error('[PubSub] Subscribe error:', err)
  else console.log('[PubSub] Subscribed to goals:due')
})
subscriber.subscribe('enrichment:failed', (err) => {
  if (err) console.error('[PubSub] Subscribe error:', err)
  else console.log('[PubSub] Subscribed to enrichment:failed')
})

subscriber.on('message', (channel, message) => {
  if (channel === 'enrichment:complete') {
    const { clerkId, ideaId, enrichment } = JSON.parse(message)
    console.log(`[PubSub] Received enrichment:complete for idea ${ideaId}`)

    io.to(`user:${clerkId}`).emit('enrichment:complete', {
      ideaId,
      enrichment
    })
    console.log(`[PubSub] Emitted enrichment:complete to user ${clerkId} for idea ${ideaId}`)
  }

  if (channel === 'goals:due') {
    const { clerkId, goals } = JSON.parse(message)
    console.log(`[PubSub] Received goals:due for user ${clerkId}`)
    io.to(`user:${clerkId}`).emit('goals:due', { goals })
  }

  if (channel === 'enrichment:failed') {
    const { clerkId, ideaId } = JSON.parse(message)
    console.log(`[PubSub] Received enrichment:failed for idea ${ideaId}`)
    io.to(`user:${clerkId}`).emit('enrichment:failed', { ideaId })
  }
})

server.get('/health', async () => {
  return {
    status: 'ok',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
  }
})

server.get('/ready', async (request, reply) => {
  const checks = {
    postgres: false,
    redis: false,
  }

  try {
    await prisma.$queryRaw`SELECT 1`
    checks.postgres = true
  } catch (err) {
    server.log.error('Readiness check: Postgres unreachable')
  }

  try {
    await redis.ping()
    checks.redis = true
  } catch (err) {
    server.log.error('Readiness check: Redis unreachable')
  }

  const isReady = checks.postgres && checks.redis

  return reply.status(isReady ? 200 : 503).send({
    status: isReady ? 'ready' : 'not ready',
    checks,
    timestamp: new Date().toISOString(),
  })
})

const start = async () => {
  try {
    await server.listen({ port: Number(process.env.PORT ?? 3001), host: '0.0.0.0' })

    if (process.env.RUN_WORKERS === 'true') await import('./queue/worker')
  } catch (err) {
    server.log.error(err)
    process.exit(1)
  }
}

scheduleDailyReviewCheck().catch(console.error)
start()
