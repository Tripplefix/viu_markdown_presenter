'use client'

import { useState } from 'react'
import MarkdownEditor from '@/components/MarkdownEditor'
import ImageBrowser from '@/components/ImageBrowser'
import SlidePreview from '@/components/SlidePreview'
import Instruction from '@/components/Instruction'

async function exportPdf(markdown: string) {
  const res = await fetch('/.netlify/functions/export-pdf', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ markdown }),
  })
  if (!res.ok) throw new Error(await res.text())
  const blob = await res.blob()
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = 'slides.pdf'
  a.click()
  URL.revokeObjectURL(url)
}

export default function Home() {
  const [markdown, setMarkdown] = useState(`---
marp: true
theme: viu
lang: "de-CH"

---
# Titelslides

---
#### Mit Untertitel
# Titelslides **Highlight**

---
## Zwischenslides

---
#### Mit Untertitel
## Zwischenslides **Highlight**

---
### Inhaltsslides

---
#### Mit Untertitel
### Inhaltslides **Highlight**

---
#### Mit Untertitel
### Contentslides
> 2-Spaltiges Layout

---
#### Mit Untertitel
### Contentslides
> - Mit Aufzählung
> - Lorem Ipsum
> - Dolorem sit Amet

---
<!-- _class: switched -->
#### Mit Untertitel
### Contentslides Geswitched
> 2-Spaltiges Layout

---
<!-- _class: wide -->
#### Mit Untertitel
### Contentslides
> 2-Spaltiges Layout (breit)

---
<!-- _class: small-h -->
#### Mit Untertitel
## Inhaltslides mit kleineren Titeln

---
<!-- _class: small-p -->
#### Mit Untertitel
### Contentslides
> 2-Spaltiges Layout mit kleinerem Lauftext`)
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
        <button className="secondary" onClick={() => exportPdf(markdown)}>as PDF</button>
        <button className="primary">as HTML (coming soon)</button>
      </div>
    </div>
    <Instruction />
  </>
  )
}
