/**
 * React hook for real-time collaboration
 * 
 * Usage:
 * const { session, users, isConnected, startSession, joinSession, leaveSession } = useCollaboration()
 */

'use client'

import { useState, useEffect, useCallback } from 'react'
import {
  createCollaborationSession,
  joinCollaborationSession,
  leaveCollaborationSession,
  getActiveUsers,
  generateSessionId,
  getSessionIdFromUrl,
  CollaborationSession,
  CollaborationUser
} from '@/services/collaboration/yjs'
import { useAuth } from '@/lib/auth/authContext'

export function useCollaboration() {
  const { account } = useAuth()
  const [session, setSession] = useState<CollaborationSession | null>(null)
  const [users, setUsers] = useState<CollaborationUser[]>([])
  const [isConnected, setIsConnected] = useState(false)
  const [error, setError] = useState<string | null>(null)

  /**
   * Start a new collaboration session
   */
  const startSession = useCallback(() => {
    if (!account) {
      setError('You must be signed in to start a collaboration session')
      return null
    }

    try {
      const sessionId = generateSessionId()
      const newSession = createCollaborationSession(sessionId, {
        name: account.name || 'Anonymous',
        email: account.username
      })

      setSession(newSession)
      setIsConnected(false) // Start as disconnected, will update via status event
      setError(null)

      // Update URL with session ID
      const url = new URL(window.location.href)
      url.searchParams.set('session', sessionId)
      window.history.pushState({}, '', url.toString())

      return sessionId
    } catch (err) {
      setError('Failed to start collaboration session')
      console.error('Start session error:', err)
      return null
    }
  }, [account])

  /**
   * Join an existing collaboration session
   */
  const joinSession = useCallback((sessionId: string) => {
    if (!account) {
      setError('You must be signed in to join a collaboration session')
      return false
    }

    try {
      const newSession = joinCollaborationSession(sessionId, {
        name: account.name || 'Anonymous',
        email: account.username
      })

      setSession(newSession)
      setIsConnected(false) // Start as disconnected, will update via status event
      setError(null)

      // Update URL with session ID
      const url = new URL(window.location.href)
      url.searchParams.set('session', sessionId)
      window.history.pushState({}, '', url.toString())

      return true
    } catch (err) {
      setError('Failed to join collaboration session')
      console.error('Join session error:', err)
      return false
    }
  }, [account])

  /**
   * Leave current collaboration session
   */
  const leaveSession = useCallback(() => {
    if (session) {
      leaveCollaborationSession(session)
      setSession(null)
      setUsers([])
      setIsConnected(false)

      // Remove session from URL
      const url = new URL(window.location.href)
      url.searchParams.delete('session')
      window.history.pushState({}, '', url.toString())
    }
  }, [session])

  /**
   * Update active users list
   */
  useEffect(() => {
    if (!session) return

    const updateUsers = () => {
      const activeUsers = getActiveUsers(session)
      setUsers(activeUsers)
    }

    // Initial update
    updateUsers()

    // Listen for awareness changes
    const awarenessUpdate = () => updateUsers()
    session.awareness.on('change', awarenessUpdate)

    // Update every 5 seconds
    const interval = setInterval(updateUsers, 5000)

    return () => {
      session.awareness.off('change', awarenessUpdate)
      clearInterval(interval)
    }
  }, [session])

  /**
   * Monitor connection status
   */
  useEffect(() => {
    if (!session) return

    const statusHandler = (event: { status: string }) => {
      setIsConnected(event.status === 'connected')
    }

    session.provider.on('status', statusHandler)

    return () => {
      session.provider.off('status', statusHandler)
    }
  }, [session])

  /**
   * Auto-join session from URL on mount
   */
  useEffect(() => {
    const sessionId = getSessionIdFromUrl()
    if (sessionId && !session && account) {
      joinSession(sessionId)
    }
  }, [account, session, joinSession])

  /**
   * Clean up on unmount
   */
  useEffect(() => {
    return () => {
      if (session) {
        leaveCollaborationSession(session)
      }
    }
  }, [session])

  return {
    session,
    users,
    isConnected,
    error,
    startSession,
    joinSession,
    leaveSession
  }
}
