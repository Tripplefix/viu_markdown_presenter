/**
 * Yjs Collaboration Service
 * 
 * Provides real-time collaboration features using Yjs CRDT.
 * Features:
 * - Real-time text synchronization
 * - Presence awareness (who's online)
 * - Cursor positions
 * - Conflict-free editing
 */

import * as Y from 'yjs'
import { WebsocketProvider } from 'y-websocket'

export interface CollaborationUser {
  id: string
  name: string
  email: string
  color: string
  cursor?: { line: number; ch: number }
  lastSeen: number
}

export interface CollaborationSession {
  id: string
  doc: Y.Doc
  provider: WebsocketProvider
  text: Y.Text
  awareness: any
}

const WEBSOCKET_URL = process.env.NEXT_PUBLIC_COLLABORATION_WS_URL || 'wss://demos.yjs.dev'
const COLORS = [
  '#FF6B6B', '#4ECDC4', '#45B7D1', '#FFA07A', 
  '#98D8C8', '#F7DC6F', '#BB8FCE', '#85C1E2',
  '#F8B88B', '#A8E6CF', '#FFD3B6', '#FFAAA5'
]

let colorIndex = 0

/**
 * Generate a unique color for a user
 */
function getUserColor(): string {
  const color = COLORS[colorIndex % COLORS.length]
  colorIndex++
  return color
}

/**
 * Create a new collaboration session
 */
export function createCollaborationSession(
  sessionId: string,
  user: { name: string; email: string }
): CollaborationSession {
  // Create Yjs document
  const doc = new Y.Doc()
  
  // Get or create shared text
  const text = doc.getText('markdown')
  
  // Create WebSocket provider
  console.log('[Yjs] Creating WebSocket connection to:', WEBSOCKET_URL)
  console.log('[Yjs] Room name:', `viu-marp-${sessionId}`)
  
  const provider = new WebsocketProvider(
    WEBSOCKET_URL,
    `viu-marp-${sessionId}`,
    doc
  )
  
  // Add connection event listeners for debugging
  provider.on('status', (event: { status: string }) => {
    console.log('[Yjs] Connection status:', event.status)
  })
  
  provider.on('connection-error', (error: any) => {
    console.error('[Yjs] Connection error:', error)
  })
  
  provider.on('connection-close', (event: any) => {
    console.log('[Yjs] Connection closed:', event)
  })
  
  // Set up awareness (presence)
  const awareness = provider.awareness
  awareness.setLocalStateField('user', {
    id: user.email,
    name: user.name,
    email: user.email,
    color: getUserColor(),
    lastSeen: Date.now()
  })
  
  // Update last seen timestamp periodically
  const lastSeenInterval = setInterval(() => {
    const currentState = awareness.getLocalState()
    if (currentState?.user) {
      awareness.setLocalStateField('user', {
        ...currentState.user,
        lastSeen: Date.now()
      })
    }
  }, 5000)
  
  // Clean up on disconnect
  provider.on('status', (event: { status: string }) => {
    if (event.status === 'disconnected') {
      clearInterval(lastSeenInterval)
    }
  })
  
  return {
    id: sessionId,
    doc,
    provider,
    text,
    awareness
  }
}

/**
 * Join an existing collaboration session
 */
export function joinCollaborationSession(
  sessionId: string,
  user: { name: string; email: string }
): CollaborationSession {
  return createCollaborationSession(sessionId, user)
}

/**
 * Leave a collaboration session
 */
export function leaveCollaborationSession(session: CollaborationSession): void {
  session.provider.disconnect()
  session.doc.destroy()
}

/**
 * Get all active users in a session
 */
export function getActiveUsers(session: CollaborationSession): CollaborationUser[] {
  const states = session.awareness.getStates()
  const users: CollaborationUser[] = []
  const now = Date.now()
  
  states.forEach((state: any) => {
    if (state.user) {
      // Consider user active if seen in last 30 seconds
      const isActive = (now - state.user.lastSeen) < 30000
      if (isActive) {
        users.push(state.user)
      }
    }
  })
  
  return users
}

/**
 * Update cursor position for local user
 */
export function updateCursorPosition(
  session: CollaborationSession,
  cursor: { line: number; ch: number }
): void {
  const currentState = session.awareness.getLocalState()
  if (currentState?.user) {
    session.awareness.setLocalStateField('user', {
      ...currentState.user,
      cursor,
      lastSeen: Date.now()
    })
  }
}

/**
 * Generate shareable session link
 */
export function generateSessionLink(sessionId: string): string {
  const baseUrl = typeof window !== 'undefined' 
    ? window.location.origin 
    : process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:8888'
  
  return `${baseUrl}?session=${sessionId}`
}

/**
 * Extract session ID from URL
 */
export function getSessionIdFromUrl(): string | null {
  if (typeof window === 'undefined') return null
  
  const params = new URLSearchParams(window.location.search)
  return params.get('session')
}

/**
 * Generate random session ID
 */
export function generateSessionId(): string {
  return `${Date.now()}-${Math.random().toString(36).substring(2, 9)}`
}
