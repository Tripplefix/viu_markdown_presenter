import type { Handler } from '@netlify/functions'
import { Marp } from '@marp-team/marp-core'
import chromium from '@sparticuz/chromium'
import corePuppeteer from 'puppeteer-core'
import fs from 'node:fs'
import path from 'node:path'

const toBase64 = (buf: ArrayBuffer | Buffer) => Buffer.from(buf as any).toString('base64')

async function loadTextFromPublic(relPath: string, host?: string) {
  if (host) {
    try {
      const proto = host.includes('localhost') ? 'http' : 'https'
      const url = `${proto}://${host}${relPath.startsWith('/') ? relPath : `/${relPath}`}`
      const res = await fetch(url)
      if (res.ok) return await res.text()
    } catch {}
  }
  try {
    const p = path.join(process.cwd(), relPath.startsWith('/') ? relPath.slice(1) : relPath)
    return fs.readFileSync(p, 'utf-8')
  } catch {
    return ''
  }
}

async function loadFontBase64(relPath: string, host?: string) {
  if (host) {
    try {
      const proto = host.includes('localhost') ? 'http' : 'https'
      const url = `${proto}://${host}${relPath.startsWith('/') ? relPath : `/${relPath}`}`
      const res = await fetch(url)
      if (res.ok) {
        const ab = await res.arrayBuffer()
        return toBase64(ab)
      }
    } catch {}
  }
  try {
    const p = path.join(process.cwd(), relPath.startsWith('/') ? relPath.slice(1) : relPath)
    const buf = fs.readFileSync(p)
    return buf.toString('base64')
  } catch {
    return ''
  }
}

export const handler: Handler = async (event) => {
  try {
    if (event.httpMethod !== 'POST') {
      return { statusCode: 405, body: 'Method Not Allowed' }
    }

    const { markdown } = JSON.parse(event.body || '{}')
    if (!markdown) return { statusCode: 400, body: 'Missing markdown' }

    const host = event.headers.host

    const themeCSS = await loadTextFromPublic('/marp_themes/viu.css', host)

    const regular64 = await loadFontBase64('/fonts/HelveticaNowDisplay.ttf', host)
    const bold64 = await loadFontBase64('/fonts/HelveticaNowDisplayBold.ttf', host)
    const black64 = await loadFontBase64('/fonts/HelveticaNowDisplayBlack.ttf', host)

    const fontFaceParts: string[] = []
    if (regular64) fontFaceParts.push(`@font-face {\n  font-family: 'HelNow';\n  src: url('data:font/ttf;base64,${regular64}') format('truetype');\n  font-weight: 400; font-style: normal; font-display: swap;\n}`)
    if (bold64) fontFaceParts.push(`@font-face {\n  font-family: 'HelNow';\n  src: url('data:font/ttf;base64,${bold64}') format('truetype');\n  font-weight: 600; font-style: normal; font-display: swap;\n}`)
    if (black64) fontFaceParts.push(`@font-face {\n  font-family: 'HelNow';\n  src: url('data:font/ttf;base64,${black64}') format('truetype');\n  font-weight: 800; font-style: normal; font-display: swap;\n}`)

    const marp = new Marp({ html: true, emoji: { shortcode: true, unicode: true } })
    if (themeCSS) marp.themeSet.add(themeCSS)

    const { html, css } = marp.render(markdown)

    const doc = `<!DOCTYPE html>
<html>
<head>
<meta charSet="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<style>
${fontFaceParts.join('\n')}
${css}
html, body { margin: 0; padding: 0; background: #fff; }
</style>
</head>
<body>
<div class="marp">
${html}
</div>
</body>
</html>`

    const isLocalHost = (host || '').includes('localhost')

    // Prefer Sparticuz Chromium whenever available
    let execPath: string | undefined
    try {
      // Configure Chromium for serverless environment
      if (!isLocalHost) {
        // Disable graphics mode (optional, but can help in serverless)
        ;(chromium as any).setGraphicsMode = false
        // Try to load fonts if available (optional)
        try {
          await chromium.font('/var/task/fonts')
        } catch (fontErr) {
          // Font path not critical, continue
          console.log('Font path setup skipped')
        }
      }
      execPath = await chromium.executablePath()
      console.log('Chromium executable path:', execPath)
    } catch (err: any) {
      console.error('Failed to get Chromium executable path:', err)
      execPath = undefined
    }

    if (!isLocalHost && execPath) {
      const browser = await corePuppeteer.launch({
        args: [
          ...chromium.args,
          '--no-sandbox',
          '--disable-setuid-sandbox',
          '--disable-dev-shm-usage',
          '--disable-accelerated-2d-canvas',
          '--no-first-run',
          '--no-zygote',
          '--single-process',
          '--disable-gpu',
          '--disable-extensions',
          '--disable-background-networking',
          '--disable-background-timer-throttling',
          '--disable-backgrounding-occluded-windows',
          '--disable-breakpad',
          '--disable-component-extensions-with-background-pages',
          '--disable-features=TranslateUI',
          '--disable-hang-monitor',
          '--disable-ipc-flooding-protection',
          '--disable-popup-blocking',
          '--disable-prompt-on-repost',
          '--disable-renderer-backgrounding',
          '--disable-sync',
          '--disable-web-resources',
          '--enable-features=NetworkService,NetworkServiceInProcess',
          '--force-color-profile=srgb',
          '--hide-scrollbars',
          '--ignore-certificate-errors',
          '--metrics-recording-only',
          '--mute-audio',
          '--no-default-browser-check',
          '--no-pings',
          '--use-mock-keychain',
        ],
        executablePath: execPath,
        headless: true,
      })
      const page = await browser.newPage()
      await page.setContent(doc, { waitUntil: 'networkidle0' })
      const pdfData = await page.pdf({ printBackground: true, preferCSSPageSize: true })
      await browser.close()
      return {
        statusCode: 200,
        headers: {
          'Content-Type': 'application/pdf',
          'Content-Disposition': 'attachment; filename="slides.pdf"',
        },
        body: Buffer.from(pdfData as any).toString('base64'),
        isBase64Encoded: true,
      }
    }

    if (!isLocalHost && !execPath) {
      return { statusCode: 500, body: 'Chromium executablePath was not resolved in production. Ensure @sparticuz/chromium is bundled (see netlify.toml included_files).' }
    }

    // Local dev: use full Puppeteer
    const { default: puppeteer } = await import('puppeteer')
    const browser = await puppeteer.launch({ headless: true })
    const page = await browser.newPage()
    await page.setContent(doc, { waitUntil: 'networkidle0' })
    const pdfData = await page.pdf({ printBackground: true, preferCSSPageSize: true })
    await browser.close()
    return {
      statusCode: 200,
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': 'attachment; filename="slides.pdf"',
      },
      body: Buffer.from(pdfData as any).toString('base64'),
      isBase64Encoded: true,
    }
  } catch (err: any) {
    console.error(err)
    return { statusCode: 500, body: `Export failed: ${err?.message || 'Unknown error'}` }
  }
}
