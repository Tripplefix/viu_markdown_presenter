'use client'

import CodeMirror from '@uiw/react-codemirror'
import { markdown } from '@codemirror/lang-markdown'
import { oneDark } from '@codemirror/theme-one-dark'
import { EditorView } from '@codemirror/view'
import { minimalSetup } from 'codemirror'

interface MarkdownEditorProps {
  value: string
  onChange: (value: string) => void
}

const editorBg = EditorView.theme(
  {
    '&': { backgroundColor: 'var(--col-blue)' },          // editor root
    '.cm-scroller': { backgroundColor: 'var(--col-blue)' } // scrolling area
  },
  { dark: true }                                    // keep dark contrast rules
)

export default function MarkdownEditor({ value, onChange }: MarkdownEditorProps) {
  return (
    <div id="editor">
      <CodeMirror
        value={value}
        height="100%"
        basicSetup={false}
        theme="dark"  
        extensions={[
          minimalSetup,
          markdown(),
          oneDark,
          editorBg,
          EditorView.lineWrapping,
        ]}
        onChange={(val) => onChange(val)}
      />
    </div>
  )
}