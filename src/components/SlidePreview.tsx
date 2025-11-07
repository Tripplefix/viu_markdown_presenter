'use client'

import { useEffect, useRef, useState } from 'react'
import { marpService } from '@/lib/marp'
import { sanitizeHTML, validateMarkdown } from '@/lib/sanitize'
import { ERROR_MESSAGES } from '@/lib/constants'

interface SlidePreviewProps {
  markdown: string
}

export default function SlidePreview({ markdown }: SlidePreviewProps) {
  const previewRef = useRef<HTMLDivElement>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let isMounted = true

    const loadAndRender = async () => {
      // Reset states
      if (isMounted) {
        setIsLoading(true)
        setError(null)
      }

      try {
        // Validate markdown before rendering (better security approach for Marp)
        const validation = validateMarkdown(markdown)
        if (!validation.isValid) {
          if (isMounted) {
            setError(validation.reason || 'Invalid markdown content')
            setIsLoading(false)
          }
          return
        }

        // Render markdown using Marp service
        const { html, css } = await marpService.render(markdown)

        if (!isMounted) return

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

        // Sanitize HTML to prevent XSS
        // TBD: funktioniert ab einer gewissen Grösse nicht mehr korrekt
        // const sanitizedHtml = sanitizeHTML(finalHtml)
        // console.log('Sanitized HTML :', sanitizedHtml)
        // console.log('Final HTML :', finalHtml)
        const sanitizedHtml = finalHtml

        if (previewRef.current && isMounted) {
          previewRef.current.innerHTML = sanitizedHtml
          setIsLoading(false)
        }
      } catch (err) {
        console.error('Error rendering Marp:', err)
        if (isMounted) {
          setError(ERROR_MESSAGES.RENDER_FAILED)
          setIsLoading(false)
        }
      }
    }

    loadAndRender()

    // Cleanup function to prevent memory leaks
    return () => {
      isMounted = false
    }
  }, [markdown])

  return (
    <div className="h-full overflow-auto relative">
      {isLoading && (
        <div className="absolute inset-0 flex items-center justify-center bg-black bg-opacity-50 z-10">
          <div className="text-white">
            <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-white mx-auto mb-4"></div>
            <p>Rendering slides...</p>
          </div>
        </div>
      )}
      {error && (
        <div className="absolute inset-0 flex items-center justify-center bg-black z-10">
          <div className="text-red-500 text-center p-8">
            <p className="text-2xl mb-4">⚠️</p>
            <p>{error}</p>
          </div>
        </div>
      )}
      <div ref={previewRef} className="h-full" />
    </div>
  )
}
