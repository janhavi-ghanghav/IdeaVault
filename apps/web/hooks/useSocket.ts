'use client'
import { useAuth } from '@clerk/nextjs'
import { useEffect, useRef } from 'react'
import { io, Socket } from 'socket.io-client'

const SOCKET_URL = process.env.NEXT_PUBLIC_SOCKET_URL ?? 'http://localhost:3001'

let socket: Socket | null = null
let tokenGetter: (() => Promise<string | null>) | null = null

interface SocketHandlers {
  onEnrichmentComplete: (data: { ideaId: string; enrichment: any }) => void
  onGoalsDue?: (data: { goals: any[] }) => void
   onEnrichmentFailed?: (data: { ideaId: string }) => void
  
}

export function useSocket(handlers: SocketHandlers) {
  const { userId, getToken } = useAuth()
  const handlersRef = useRef(handlers)
  handlersRef.current = handlers

  useEffect(() => {
    if (!userId) {
      socket?.disconnect()
      return
    }

    tokenGetter = getToken

    if (!socket) {
      socket = io(SOCKET_URL, {
        transports: ['websocket'],
        reconnection: true,
        reconnectionAttempts: 5,
        reconnectionDelay: 1000,
        autoConnect: false,
        // Called on every (re)connect, so the token is always fresh.
        auth: cb => {
          const get = tokenGetter
          if (!get) return cb({})
          get().then(token => cb({ token })).catch(() => cb({}))
        },
      })
    }

    if (!socket.connected) socket.connect()

    const onEnrichment = (data: { ideaId: string; enrichment: any }) =>
      handlersRef.current.onEnrichmentComplete(data)
    const onGoalsDue = (data: { goals: any[] }) => handlersRef.current.onGoalsDue?.(data)
     const onFailed = (data: { ideaId: string }) => handlersRef.current.onEnrichmentFailed?.(data)
    socket.on('enrichment:failed', onFailed)

    socket.on('enrichment:complete', onEnrichment)
    socket.on('goals:due', onGoalsDue)

    return () => {
      socket?.off('enrichment:complete', onEnrichment)
      socket?.off('goals:due', onGoalsDue)
     socket?.off('enrichment:failed', onFailed)
    }
  }, [userId, getToken])
}