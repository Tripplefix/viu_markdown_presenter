'use client'

import { useState } from 'react'
import MarkdownEditor from '@/components/MarkdownEditor'
import ImageBrowser from '@/components/ImageBrowser'
import SlidePreview from '@/components/SlidePreview'
import { defaultMarkdown } from '@/data/defaultMarkdown'
import { aiInstructions } from '@/data/ai-instructions'

export default function Home() {
  const [markdown, setMarkdown] = useState(defaultMarkdown)
  return (
  <>
    <div id="grid-container">
      <h2>Editor</h2>
      <h2>Images</h2>
      <h2>Preview</h2>
      <MarkdownEditor value={markdown} onChange={setMarkdown} />
      <ImageBrowser />
      <SlidePreview markdown={markdown} />
      <h2 id="export-title">Export</h2>
      <div id="export-controls">
        <button className="primary" onClick={() => {}}>→ as PDF</button>
        <button>→ as HTML (coming soon)</button>
      </div>
    </div>
    <div id="ai-instructions">
      {aiInstructions}
    </div>
  </>
  )
}
