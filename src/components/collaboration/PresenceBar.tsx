/**
 * Presence Bar - Shows active collaborators
 * 
 * Displays avatars and indicators for users currently editing
 */

'use client'

import React from 'react'
import { CollaborationUser } from '@/services/collaboration/yjs'

interface PresenceBarProps {
  users: CollaborationUser[]
  isConnected: boolean
  onShare?: () => void
  onLeave?: () => void
}

export function PresenceBar({ users, isConnected, onShare, onLeave }: PresenceBarProps) {
  if (users.length === 0) return null

  return (
    <div className="flex items-center gap-2 px-4 py-2 bg-white border-b border-gray-200">
      {/* Connection Status */}
      <div className="flex items-center gap-2">
        <div className={`w-2 h-2 rounded-full ${isConnected ? 'bg-green-500' : 'bg-gray-400'}`} />
        <span className="text-sm text-gray-600">
          {isConnected ? 'Connected' : 'Connecting...'}
        </span>
      </div>

      {/* Divider */}
      <div className="w-px h-6 bg-gray-300" />

      {/* Active Users */}
      <div className="flex items-center gap-2">
        <span className="text-sm text-gray-600">
          {users.length === 1 ? 'Just you' : `${users.length} collaborators`}
        </span>
        <div className="flex -space-x-2">
          {users.slice(0, 5).map((user, index) => (
            <UserAvatar key={user.id} user={user} />
          ))}
          {users.length > 5 && (
            <div className="w-8 h-8 rounded-full bg-gray-200 border-2 border-white flex items-center justify-center">
              <span className="text-xs text-gray-600 font-medium">
                +{users.length - 5}
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Actions */}
      <div className="ml-auto flex items-center gap-2">
        {onShare && (
          <button
            onClick={onShare}
            className="px-3 py-1.5 text-sm bg-blue-500 text-white rounded hover:bg-blue-600 transition-colors"
          >
            Share
          </button>
        )}
        {onLeave && (
          <button
            onClick={onLeave}
            className="px-3 py-1.5 text-sm text-gray-600 hover:text-gray-800 transition-colors"
          >
            Leave
          </button>
        )}
      </div>
    </div>
  )
}

function UserAvatar({ user }: { user: CollaborationUser }) {
  // Get initials from name
  const initials = user.name
    .split(' ')
    .map(part => part[0])
    .join('')
    .toUpperCase()
    .substring(0, 2)

  return (
    <div
      className="w-8 h-8 rounded-full border-2 border-white flex items-center justify-center text-xs font-medium text-white"
      style={{ backgroundColor: user.color }}
      title={user.name}
    >
      {initials}
    </div>
  )
}
