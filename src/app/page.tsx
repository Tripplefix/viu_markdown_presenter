'use client'

import { useState, useCallback } from 'react'
import MarkdownEditor from '@/components/MarkdownEditor'
import ImageBrowser from '@/components/ImageBrowser'
import SlidePreview from '@/components/SlidePreview'
import { ErrorBoundary } from '@/components/ui/ErrorBoundary'
import { PresenceBar } from '@/components/collaboration/PresenceBar'
import { ShareModal } from '@/components/collaboration/ShareModal'
import { defaultMarkdown } from '@/data/defaultMarkdown'
import { aiInstructions } from '@/data/ai-instructions'
import { useDebounce } from '@/hooks/useDebounce'
import { useCollaboration } from '@/hooks/useCollaboration'
import { EDITOR_DEBOUNCE_DELAY } from '@/lib/constants'
import { exportPresentation } from '@/services/export'
import toast from 'react-hot-toast'

export default function Home() {
  const [markdown, setMarkdown] = useState(defaultMarkdown)
  const [isExporting, setIsExporting] = useState(false)
  const [showShareModal, setShowShareModal] = useState(false)
  
  // Collaboration hook
  const { session, users, isConnected, startSession, leaveSession } = useCollaboration()
  
  // Debounced markdown for preview rendering
  const debouncedMarkdown = useDebounce(markdown, EDITOR_DEBOUNCE_DELAY)

  const handleExport = useCallback(async (format: 'pdf' | 'html') => {
    setIsExporting(true)
    try {
      await exportPresentation({
        format,
        markdown,
        filename: 'viu-presentation',
      })
    } catch (error) {
      // Error is already handled in exportPresentation with toast
      console.error('Export failed:', error)
    } finally {
      setIsExporting(false)
    }
  }, [markdown])

  const handleStartCollaboration = useCallback(() => {
    const sessionId = startSession()
    if (sessionId) {
      setShowShareModal(true)
      toast.success('Collaboration started! Share the link with others.')
    }
  }, [startSession])

  const handleShare = useCallback(() => {
    setShowShareModal(true)
  }, [])

  const handleLeave = useCallback(() => {
    leaveSession()
    toast.success('Left collaboration session')
  }, [leaveSession])

  return (
    <>
      {/* Presence Bar */}
      {session && (
        <PresenceBar
          users={users}
          isConnected={isConnected}
          onShare={handleShare}
          onLeave={handleLeave}
        />
      )}

      {/* Share Modal */}
      {session && (
        <ShareModal
          sessionId={session.id}
          isOpen={showShareModal}
          onClose={() => setShowShareModal(false)}
        />
      )}

      <div id="grid-container">
        <h2>Editor</h2>
        <h2>Images</h2>
        <h2>Preview</h2>
        
        <ErrorBoundary
          fallback={
            <div className="flex items-center justify-center h-full bg-black text-red-500">
              <p>Editor failed to load</p>
            </div>
          }
        >
          <MarkdownEditor 
            value={markdown} 
            onChange={setMarkdown}
            session={session}
          />
        </ErrorBoundary>
        
        <ErrorBoundary
          fallback={
            <div className="flex items-center justify-center h-full bg-black text-red-500">
              <p>Image browser failed to load</p>
            </div>
          }
        >
          <ImageBrowser />
        </ErrorBoundary>
        
        <ErrorBoundary
          fallback={
            <div className="flex items-center justify-center h-full bg-black text-red-500">
              <p>Preview failed to load</p>
            </div>
          }
        >
          <SlidePreview markdown={debouncedMarkdown} />
        </ErrorBoundary>
        
        <h2 id="export-title">Export</h2>
        <div id="export-controls">
          {/* Collaboration Button */}
          {!session && (
            <button 
              className="primary"
              onClick={handleStartCollaboration}
              style={{ marginBottom: '1rem' }}
            >
              🤝 Start Collaboration
            </button>
          )}
          
          <button 
            className="primary" 
            onClick={() => handleExport('pdf')}
            disabled={isExporting}
            style={{ opacity: isExporting ? 0.5 : 1, cursor: isExporting ? 'not-allowed' : 'pointer' }}
          >
            {isExporting ? '⏳ Exporting...' : '→ as PDF'}
          </button>
          <button 
            onClick={() => handleExport('html')}
            disabled={isExporting}
            style={{ opacity: isExporting ? 0.5 : 1, cursor: isExporting ? 'not-allowed' : 'pointer' }}
          >
            {isExporting ? '⏳ Exporting...' : '→ as HTML'}
          </button>
        </div>
      </div>
      <div id="ai-instructions">
        {aiInstructions}
      </div>
    </>
  )
}