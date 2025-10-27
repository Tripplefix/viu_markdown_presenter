'use client'

import { useEffect, useRef } from 'react'
import { Marp } from '@marp-team/marp-core'

interface SlidePreviewProps {
  markdown: string
}

export default function SlidePreview({ markdown }: SlidePreviewProps) {
  const previewRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (previewRef.current) {
      const marp = new Marp()
      const { html, css } = marp.render(markdown)
      
      previewRef.current.innerHTML = `
        <style>${css}</style>
        <div class="marp">${html}</div>
      `
    }
  }, [markdown])

  return (
    <div className="h-full overflow-auto">
      <div ref={previewRef} className="h-full" />
    </div>
  )
}
