'use client'

import { useEffect, useState } from 'react'

export default function Instruction() {
  const [markdown, setMarkdown] = useState('')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetch('/ai-instructions.md')
      .then(res => res.text())
      .then(text => {
        setMarkdown(text)
        setLoading(false)
      })
      .catch(err => {
        console.error('Failed to load AI instructions:', err)
        setLoading(false)
      })
  }, [])

  if (loading) {
    return (
      <div id="ai-instructions">
        <p>Loading instructions...</p>
      </div>
    )
  }

  return (
    <div id="ai-instructions">
        {markdown}
    </div>
  )
}
