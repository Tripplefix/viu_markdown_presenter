'use client'

import { useCallback, useState, useEffect } from 'react'
import CodeMirror from '@uiw/react-codemirror'
import { markdown } from '@codemirror/lang-markdown'
import { boysAndGirls } from 'thememirror'
import { EditorView } from '@codemirror/view'
import { minimalSetup } from 'codemirror'
import { useDebounce } from '@/hooks/useDebounce'
import { EDITOR_DEBOUNCE_DELAY, MAX_MARKDOWN_SIZE, ERROR_MESSAGES } from '@/lib/constants'
import { validateMarkdownSize } from '@/lib/sanitize'
import toast from 'react-hot-toast'

interface MarkdownEditorProps {
  value: string
  onChange: (value: string) => void
}

const editorBg = EditorView.theme(
  {
    '&': { backgroundColor: 'var(--col-bg)' },          // editor root
    '.cm-scroller': { backgroundColor: 'var(--col-bg)' } // scrolling area
  },
  { dark: true }                                    // keep dark contrast rules
)

export default function MarkdownEditor({ value, onChange }: MarkdownEditorProps) {
  // Local state for immediate updates (no lag in editor)
  const [localValue, setLocalValue] = useState(value)
  
  // Debounced value that triggers the parent onChange
  const debouncedValue = useDebounce(localValue, EDITOR_DEBOUNCE_DELAY)

  // Update parent when debounced value changes
  useEffect(() => {
    onChange(debouncedValue)
  }, [debouncedValue, onChange])

  const handleChange = useCallback((val: string) => {
    // Validate content size
    if (!validateMarkdownSize(val, MAX_MARKDOWN_SIZE)) {
      toast.error(ERROR_MESSAGES.CONTENT_TOO_LARGE)
      return
    }
    
    setLocalValue(val)
  }, [])

  return (
    <div id="editor">
      <CodeMirror
        value={localValue}
        height="100%"
        basicSetup={false}
        extensions={[
          minimalSetup,
          markdown(),
          boysAndGirls,
          editorBg,
          EditorView.lineWrapping,
        ]}
        onChange={handleChange}
      />
    </div>
  )
}