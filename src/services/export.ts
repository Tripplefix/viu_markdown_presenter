import toast from 'react-hot-toast'

export interface ExportOptions {
  format: 'pdf' | 'html'
  markdown: string
  theme?: string
  filename?: string
}

export interface ExportResponse {
  success: boolean
  data?: string // base64 encoded file
  filename?: string
  error?: string
}

/**
 * Export presentation to PDF or HTML
 * Downloads the file automatically on success
 */
export async function exportPresentation(options: ExportOptions): Promise<void> {
  const { format, markdown, filename = 'presentation' } = options

  console.log('Starting export:', { format, markdownLength: markdown.length })

  // Show loading toast
  const loadingToast = toast.loading(`Exporting as ${format.toUpperCase()}...`)

  try {
    console.log('Calling /api/export...')
    // Call the export API
    const response = await fetch('/api/export', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        format,
        markdown,
        theme: options.theme || 'viu',
      }),
    })

    if (!response.ok) {
      const error = await response.json()
      throw new Error(error.error || `Export failed with status ${response.status}`)
    }

    // Get the blob from response
    const blob = await response.blob()
    
    // Create download link
    const url = window.URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `${filename}.${format}`
    document.body.appendChild(a)
    a.click()
    
    // Cleanup
    window.URL.revokeObjectURL(url)
    document.body.removeChild(a)

    // Success toast
    toast.success(`Successfully exported as ${format.toUpperCase()}!`, {
      id: loadingToast,
    })
  } catch (error) {
    console.error('Export error:', error)
    toast.error(
      error instanceof Error ? error.message : 'Failed to export presentation',
      { id: loadingToast }
    )
    throw error
  }
}

/**
 * Check if export is available (server-side rendering check)
 */
export function isExportAvailable(): boolean {
  return typeof window !== 'undefined'
}
