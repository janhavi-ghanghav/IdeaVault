import { FastifyRequest, FastifyReply } from 'fastify'
import { verifyToken, createClerkClient } from '@clerk/backend'
import { prisma } from '../lib/prisma'

declare module 'fastify' {
  interface FastifyRequest {
    userId: string
  }
}

const clerk = createClerkClient({ secretKey: process.env.CLERK_SECRET_KEY! })

export async function authenticate(request: FastifyRequest, reply: FastifyReply) {
  const authHeader = request.headers.authorization
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return reply.status(401).send({ error: 'Missing authorization header' })
  }

  const token = authHeader.replace('Bearer ', '')

  try {
    const payload = await verifyToken(token, {
      secretKey: process.env.CLERK_SECRET_KEY!,
    })
    const clerkId = payload.sub

    let user = await prisma.user.findUnique({ where: { clerkId } })

    // The webhook cannot reach localhost, so create the row on first use.
    if (!user) {
      const clerkUser = await clerk.users.getUser(clerkId)
      const email = clerkUser.emailAddresses[0]?.emailAddress ?? `${clerkId}@unknown.local`
      user = await prisma.user.upsert({
        where: { clerkId },
        update: {},
        create: { clerkId, email },
      })
    }

    request.userId = user.id
  } catch (err) {
    console.log('AUTH FAILED:', err)
    return reply.status(401).send({ error: 'Invalid token' })
  }
}