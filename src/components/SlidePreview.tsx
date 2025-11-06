'use client'

import { useEffect, useRef } from 'react'
import { Marp } from '@marp-team/marp-core'

interface SlidePreviewProps {
  markdown: string
}

export default function SlidePreview({ markdown }: SlidePreviewProps) {
  const previewRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const loadAndRender = async () => {
      try {
        const marp = new Marp({
          html: true,
          emoji: {
            shortcode: true,
            unicode: true,
          },
        })

        // Load custom theme
        try {
          const themeUrl = '/marp_themes/viu.css'
          const res = await fetch(themeUrl)
          const themeCSS = await res.text()
          marp.themeSet.add(themeCSS)
          console.log('Custom theme loaded successfully')
        } catch (err) {
          console.warn('Could not load custom theme, using default:', err)
        }

        const { html, css } = marp.render(markdown)

        // Adjust CSS for better display in preview
        const adjustedCSS = css
          .replace(/div\.marpit\s*>\s*svg\s*>\s*foreignObject\s*>\s*section/g, 'section')
          .replace(/div\.marpit\s*>\s*svg\s*>\s*foreignObject/g, 'div')

        // Create final HTML with styling
        const finalHtml = `
          <style>
            .preview-content {
              font-size: 16px;
            }
            ${adjustedCSS}
            .slide-wrapper {
              width: 100%;
              margin-bottom: 2rem;
            }
            svg[data-marpit-svg] {
              border: 1px solid #000000 !important;
              border-radius: 0px !important;
              box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15) !important;
              display: block !important;
            }
            .slide-wrapper section {
              width: 100%;
              aspect-ratio: 16 / 9;
            }
          </style>
          ${html.replace(/<section/g, '<div class="slide-wrapper"><section').replace(/<\/section>/g, '</section></div>')}
        `

        if (previewRef.current) {
          previewRef.current.innerHTML = finalHtml
        }
      } catch (err) {
        console.error('Error rendering Marp:', err)
      }
    }

    loadAndRender()
  }, [markdown])

  return (
    <div className="h-full overflow-auto">
      <div ref={previewRef} className="h-full" />
    </div>
  )
}
