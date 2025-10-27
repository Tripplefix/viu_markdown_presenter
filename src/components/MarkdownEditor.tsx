'use client'

interface MarkdownEditorProps {
  value: string
  onChange: (value: string) => void
}

export default function MarkdownEditor({ value, onChange }: MarkdownEditorProps) {
  return (
    <textarea
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="w-full h-full p-4 border-0 resize-none focus:outline-none font-mono text-sm"
      placeholder="Write your slides in Markdown..."
    />
  )
}
