'use client'

import { useState, useCallback } from 'react'
import MarkdownEditor from '@/components/MarkdownEditor'
import ImageBrowser from '@/components/ImageBrowser'
import SlidePreview from '@/components/SlidePreview'
import { ErrorBoundary } from '@/components/ui/ErrorBoundary'
import { defaultMarkdown } from '@/data/defaultMarkdown'
import { aiInstructions } from '@/data/ai-instructions'
import { useDebounce } from '@/hooks/useDebounce'
import { EDITOR_DEBOUNCE_DELAY } from '@/lib/constants'
import { exportPresentation } from '@/services/export'

export default function Home() {
  const [markdown, setMarkdown] = useState(defaultMarkdown)
  const [isExporting, setIsExporting] = useState(false)
  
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

  return (
    <>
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
          <MarkdownEditor value={markdown} onChange={setMarkdown} />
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
