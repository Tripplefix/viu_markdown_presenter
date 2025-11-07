import { NextRequest, NextResponse } from 'next/server'

export const runtime = 'nodejs' // Use Node.js runtime for API route
export const maxDuration = 30 // Maximum execution time (Netlify limit is 26s for functions)

interface ExportRequest {
  format: 'pdf' | 'html'
  markdown: string
  theme?: string
}

export async function POST(request: NextRequest) {
  try {
    const body: ExportRequest = await request.json()
    const { format, markdown, theme = 'viu' } = body

    // Validate request
    if (!format || !markdown) {
      return NextResponse.json(
        { error: 'Missing required fields: format and markdown' },
        { status: 400 }
      )
    }

    if (format !== 'pdf' && format !== 'html') {
      return NextResponse.json(
        { error: 'Invalid format. Must be "pdf" or "html"' },
        { status: 400 }
      )
    }

    // Check markdown size (max 1MB)
    if (markdown.length > 1_000_000) {
      return NextResponse.json(
        { error: 'Markdown content too large (max 1MB)' },
        { status: 413 }
      )
    }

    // Call Netlify function
    // In local dev, call the deployed production function
    // In production, call the local Netlify function
    const isProduction = process.env.NETLIFY === 'true'
    const productionUrl = process.env.NEXT_PUBLIC_SITE_URL || process.env.URL
    
    const netlifyFunction = isProduction
      ? '/.netlify/functions/export-pdf' // Production: use local function
      : productionUrl 
        ? `${productionUrl}/.netlify/functions/export-pdf` // Local: use deployed function
        : '/.netlify/functions/export-pdf' // Fallback to local

    const functionResponse = await fetch(netlifyFunction, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ format, markdown, theme }),
    })

    if (!functionResponse.ok) {
      const error = await functionResponse.text()
      console.error('Netlify function error:', error)
      return NextResponse.json(
        { error: 'Export function failed' },
        { status: 500 }
      )
    }

    // Forward the response from Netlify function
    const buffer = await functionResponse.arrayBuffer()
    
    // Set appropriate content type
    const contentType = format === 'pdf' 
      ? 'application/pdf' 
      : 'text/html'
    
    return new NextResponse(buffer, {
      headers: {
        'Content-Type': contentType,
        'Content-Disposition': `attachment; filename="presentation.${format}"`,
      },
    })
  } catch (error) {
    console.error('Export API error:', error)
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Internal server error' },
      { status: 500 }
    )
  }
}
