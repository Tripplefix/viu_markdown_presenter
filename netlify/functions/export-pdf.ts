import type { Handler, HandlerEvent } from '@netlify/functions'
import { Marp } from '@marp-team/marp-core'
import puppeteer from 'puppeteer-core'
import chromium from '@sparticuz/chromium'
import { readFileSync } from 'fs'
import { join } from 'path'

// Configure chromium for AWS Lambda/Netlify
chromium.setHeadlessMode = true
chromium.setGraphicsMode = false

interface ExportRequest {
  format: 'pdf' | 'html'
  markdown: string
  theme?: string
}

/**
 * Load custom VIU theme
 */
function loadTheme(): string {
  try {
    const themePath = join(process.cwd(), 'public', 'marp_themes', 'viu.css')
    return readFileSync(themePath, 'utf-8')
  } catch (error) {
    console.warn('Could not load custom theme:', error)
    return ''
  }
}

/**
 * Load fonts as base64 for embedding
 */
function loadFonts(): { [key: string]: string } {
  const fonts: { [key: string]: string } = {}
  const fontFiles = [
    'HelveticaNowDisplay.ttf',
    'HelveticaNowDisplayBold.ttf',
    'HelveticaNowDisplayBlack.ttf'
  ]

  try {
    for (const fontFile of fontFiles) {
      const fontPath = join(process.cwd(), 'public', 'fonts', fontFile)
      const fontBuffer = readFileSync(fontPath)
      fonts[fontFile] = fontBuffer.toString('base64')
    }
  } catch (error) {
    console.warn('Could not load fonts:', error)
  }

  return fonts
}

/**
 * Generate HTML with embedded fonts and styles
 */
function generateHTML(markdown: string, themeCSS: string): string {
  const marp = new Marp({
    html: true,
    emoji: {
      shortcode: true,
      unicode: true,
    },
  })

  // Add custom theme
  if (themeCSS) {
    marp.themeSet.add(themeCSS)
  }

  const { html, css } = marp.render(markdown)
  const fonts = loadFonts()

  // Convert font URLs to base64 data URIs in CSS
  let modifiedCSS = css
  for (const [filename, base64] of Object.entries(fonts)) {
    const fontFormat = 'truetype'
    const dataUri = `data:font/ttf;base64,${base64}`
    modifiedCSS = modifiedCSS.replace(
      new RegExp(`url\\(['"]?\\.\\./fonts/${filename}['"]?\\)`, 'g'),
      `url('${dataUri}')`
    )
  }

  return `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>VIU Presentation</title>
  <style>
    ${modifiedCSS}
    
    /* Print styles for PDF */
    @media print {
      body {
        margin: 0;
        padding: 0;
      }
    }
    
    /* Presentation styles */
    body {
      margin: 0;
      padding: 0;
      background: #f3f4f6;
    }
  </style>
</head>
<body>
  ${html}
</body>
</html>`
}

/**
 * Generate PDF using Puppeteer
 */
async function generatePDF(html: string): Promise<Buffer> {
  let browser
  
  try {
    // Production (Netlify): use @sparticuz/chromium
    browser = await puppeteer.launch({
      args: chromium.args,
      defaultViewport: chromium.defaultViewport,
      executablePath: await chromium.executablePath(),
      headless: chromium.headless,
    })

    const page = await browser.newPage()
    
    // Set viewport for presentation (16:9 aspect ratio)
    await page.setViewport({
      width: 1600,
      height: 900,
      deviceScaleFactor: 1,
    })

    // Load HTML content
    await page.setContent(html, {
      waitUntil: ['networkidle0', 'load'],
      timeout: 20000,
    })

    // Generate PDF
    const pdf = await page.pdf({
      width: '1600px',
      height: '900px',
      printBackground: true,
      preferCSSPageSize: true,
      margin: {
        top: 0,
        right: 0,
        bottom: 0,
        left: 0,
      },
    })

    return Buffer.from(pdf)
  } finally {
    if (browser) {
      await browser.close()
    }
  }
}

export const handler: Handler = async (event: HandlerEvent) => {
  // Only allow POST
  if (event.httpMethod !== 'POST') {
    return {
      statusCode: 405,
      body: JSON.stringify({ error: 'Method not allowed' }),
    }
  }

  try {
    // Parse request body
    const body: ExportRequest = JSON.parse(event.body || '{}')
    const { format, markdown, theme = 'viu' } = body

    if (!format || !markdown) {
      return {
        statusCode: 400,
        body: JSON.stringify({ error: 'Missing required fields' }),
      }
    }

    // Load theme
    const themeCSS = loadTheme()

    // Generate HTML
    const html = generateHTML(markdown, themeCSS)

    // Generate output based on format
    if (format === 'pdf') {
      const pdf = await generatePDF(html)

      return {
        statusCode: 200,
        headers: {
          'Content-Type': 'application/pdf',
          'Content-Disposition': 'attachment; filename="presentation.pdf"',
        },
        body: pdf.toString('base64'),
        isBase64Encoded: true,
      }
    } else if (format === 'html') {
      return {
        statusCode: 200,
        headers: {
          'Content-Type': 'text/html',
          'Content-Disposition': 'attachment; filename="presentation.html"',
        },
        body: html,
      }
    } else {
      return {
        statusCode: 400,
        body: JSON.stringify({ error: 'Invalid format' }),
      }
    }
  } catch (error) {
    console.error('Export function error:', error)
    return {
      statusCode: 500,
      body: JSON.stringify({
        error: error instanceof Error ? error.message : 'Internal server error',
      }),
    }
  }
}

