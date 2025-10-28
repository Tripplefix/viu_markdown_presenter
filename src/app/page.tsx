'use client'

import { useState } from 'react'
import MarkdownEditor from '@/components/MarkdownEditor'
import ImageBrowser from '@/components/ImageBrowser'
import SlidePreview from '@/components/SlidePreview'
import Instruction from '@/components/Instruction'

export default function Home() {
  const [markdown, setMarkdown] = useState(`---
theme: viu
---

# Welcome to VIU Markdown Presenter

Create beautiful presentations with Markdown!

---

## Features

- **Live Preview**: See your slides update in real-time
- **Markdown Support**: Write slides using simple Markdown syntax
- **Export Options**: Export to PDF or HTML

---

## Getting Started

1. Write your slides in the editor
2. Preview them on the right
3. Export when ready!

---

# Thank you!`)
return (
  <>
    <div id="grid-container">
      <h2>Editor</h2>
      <h2>Images</h2>
      <h2>Preview</h2>
      <MarkdownEditor value={markdown} onChange={setMarkdown} />
      <ImageBrowser />
      <SlidePreview markdown={markdown} />
      <h2>Export</h2>
      <div id="export-controls">
        <button className="primary">as PDF</button>
        <button className="secondary">as HTML</button>
      </div>
    </div>
    <Instruction />
  </>
)
}
