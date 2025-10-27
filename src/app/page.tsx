'use client'

import { useState } from 'react'
import MarkdownEditor from '@/components/MarkdownEditor'
import ImageBrowser from '@/components/ImageBrowser'
import SlidePreview from '@/components/SlidePreview'

export default function Home() {
  const [markdown, setMarkdown] = useState(`---
theme: default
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
    <main className="h-screen flex">
      {/* Left Column - Markdown Editor */}
      <div className="w-1/3 border-r border-gray-300">
        <div className="p-4 border-b border-gray-300">
          <h2 className="text-lg font-semibold">Markdown Editor</h2>
        </div>
        <MarkdownEditor 
          value={markdown} 
          onChange={setMarkdown} 
        />
      </div>

      {/* Middle Column - Image Browser (Placeholder) */}
      <div className="w-1/3 border-r border-gray-300">
        <div className="p-4 border-b border-gray-300">
          <h2 className="text-lg font-semibold">Images</h2>
        </div>
        <ImageBrowser />
      </div>

      {/* Right Column - Slide Preview */}
      <div className="w-1/3 flex flex-col">
        <div className="p-4 border-b border-gray-300">
          <h2 className="text-lg font-semibold">Preview</h2>
        </div>
        <div className="flex-1 overflow-auto">
          <SlidePreview markdown={markdown} />
        </div>
        
        {/* Export Controls */}
        <div className="p-4 border-t border-gray-300">
          <div className="flex gap-2">
            <button className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700">
              Export PDF
            </button>
            <button className="px-4 py-2 bg-green-600 text-white rounded hover:bg-green-700">
              Export HTML
            </button>
          </div>
        </div>
      </div>
    </main>
  )
}
