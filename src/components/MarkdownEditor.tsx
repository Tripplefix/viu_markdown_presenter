'use client'

import { useCallback, useState, useEffect, useRef } from 'react'
import CodeMirror from '@uiw/react-codemirror'
import { markdown } from '@codemirror/lang-markdown'
import { boysAndGirls } from 'thememirror'
import { EditorView } from '@codemirror/view'
import { minimalSetup } from 'codemirror'
import { useDebounce } from '@/hooks/useDebounce'
import { EDITOR_DEBOUNCE_DELAY, MAX_MARKDOWN_SIZE, ERROR_MESSAGES } from '@/lib/constants'
import { validateMarkdownSize } from '@/lib/sanitize'
import toast from 'react-hot-toast'
import { CollaborationSession } from '@/services/collaboration/yjs'
import { yCollab } from 'y-codemirror.next'
import { EditorState } from '@codemirror/state'

interface MarkdownEditorProps {
  value: string
  onChange: (value: string) => void
  session?: CollaborationSession | null
}

const editorBg = EditorView.theme(
  {
    '&': { backgroundColor: 'var(--col-bg)' },          // editor root
    '.cm-scroller': { backgroundColor: 'var(--col-bg)' } // scrolling area
  },
  { dark: true }                                    // keep dark contrast rules
)

export default function MarkdownEditor({ value, onChange, session }: MarkdownEditorProps) {
  // Local state for immediate updates (no lag in editor)
  const [localValue, setLocalValue] = useState(value)
  const [extensions, setExtensions] = useState<any[]>([])
  const isCollaborating = useRef(false)
  const hasInitialized = useRef(false)
  
  // Debounced value that triggers the parent onChange
  const debouncedValue = useDebounce(localValue, EDITOR_DEBOUNCE_DELAY)

  // Update parent when debounced value changes (only if not collaborating)
  useEffect(() => {
    if (!isCollaborating.current) {
      onChange(debouncedValue)
    }
  }, [debouncedValue, onChange])

  // Set up collaboration extensions
  useEffect(() => {
    const baseExtensions = [
      minimalSetup,
      markdown(),
      boysAndGirls,
      editorBg,
      EditorView.lineWrapping,
    ]

    if (session) {
      isCollaborating.current = true
      
      // Initialize Yjs text with current content if empty AND we haven't initialized yet<
      if (session.text.length === 0 && value && !hasInitialized.current) {
        console.log('[Editor] Initializing Yjs text with current content:', value.substring(0, 50) + '...')
        session.text.insert(0, value)
        hasInitialized.current = true
      } else if (session.text.length > 0 && !hasInitialized.current) {
        // If Yjs has content, update local state
        const yjsContent = session.text.toString()
        console.log('[Editor] Loading existing Yjs content:', yjsContent.substring(0, 50) + '...')
        setLocalValue(yjsContent)
        onChange(yjsContent)
        hasInitialized.current = true
      }

      // Add Yjs collaboration extension
      const collabExtension = yCollab(session.text, session.awareness)
      setExtensions([...baseExtensions, collabExtension])

      // Sync changes from Yjs to parent
      const updateHandler = () => {
        const yjsContent = session.text.toString()
        onChange(yjsContent)
        setLocalValue(yjsContent)
      }
      
      session.text.observe(updateHandler)

      return () => {
        session.text.unobserve(updateHandler)
        isCollaborating.current = false
        hasInitialized.current = false
      }
    } else {
      isCollaborating.current = false
      hasInitialized.current = false
      setExtensions(baseExtensions)
    }
  }, [session, value, onChange])

  const handleChange = useCallback((val: string) => {
    // Validate content size
    if (!validateMarkdownSize(val, MAX_MARKDOWN_SIZE)) {
      toast.error(ERROR_MESSAGES.CONTENT_TOO_LARGE)
      return
    }
    
    // Only update local state if not collaborating
    // (Yjs handles updates when collaborating)
    if (!isCollaborating.current) {
      setLocalValue(val)
    }
  }, [])

  return (
    <div id="editor">
      <CodeMirror
        value={localValue}
        height="100%"
        basicSetup={false}
        extensions={extensions}
        onChange={handleChange}
      />
    </div>
  )
}