import type { Handler } from '@netlify/functions'
import { Marp } from '@marp-team/marp-core'
import chromium from '@sparticuz/chromium'
import puppeteer from 'puppeteer-core'
import fs from 'node:fs'
import path from 'node:path'

const read = (p: string) => fs.readFileSync(p)

export const handler: Handler = async (event) => {
  try {
    if (event.httpMethod !== 'POST') {
      return { statusCode: 405, body: 'Method Not Allowed' }
    }

    const { markdown } = JSON.parse(event.body || '{}')
    if (!markdown) return { statusCode: 400, body: 'Missing markdown' }

    const cwd = process.cwd()
    const themeCssPath = path.join(cwd, 'public', 'marp_themes', 'viu.css')
    const themeCSS = read(themeCssPath).toString('utf-8')

    // Embed fonts as base64 if available
    const fontRegularPath = path.join(cwd, 'public', 'fonts', 'HelveticaNowDisplay.ttf')
    const fontBoldPath = path.join(cwd, 'public', 'fonts', 'HelveticaNowDisplayBold.ttf')
    const fontBlackPath = path.join(cwd, 'public', 'fonts', 'HelveticaNowDisplayBlack.ttf')

    const fontFaceParts: string[] = []
    if (fs.existsSync(fontRegularPath)) {
      const buf = read(fontRegularPath)
      fontFaceParts.push(`@font-face { font-family: 'HelNow'; src: url('data:font/ttf;base64,${buf.toString('base64')}') format('truetype'); font-weight: 400; font-style: normal; font-display: swap; }`)
    }
    if (fs.existsSync(fontBoldPath)) {
      const buf = read(fontBoldPath)
      fontFaceParts.push(`@font-face { font-family: 'HelNow'; src: url('data:font/ttf;base64,${buf.toString('base64')}') format('truetype'); font-weight: 600; font-style: normal; font-display: swap; }`)
    }
    if (fs.existsSync(fontBlackPath)) {
      const buf = read(fontBlackPath)
      fontFaceParts.push(`@font-face { font-family: 'HelNow'; src: url('data:font/ttf;base64,${buf.toString('base64')}') format('truetype'); font-weight: 800; font-style: normal; font-display: swap; }`)
    }

    const fontFace = fontFaceParts.join('\n')

    const marp = new Marp({ html: true, emoji: { shortcode: true, unicode: true } })
    marp.themeSet.add(themeCSS)

    const { html, css } = marp.render(markdown)

    const adjustedCSS = css
      .replace(/div\.marpit\s*>\s*svg\s*>\s*foreignObject\s*>\s*section/g, 'section')
      .replace(/div\.marpit\s*>\s*svg\s*>\s*foreignObject/g, 'div')

    const doc = `<!DOCTYPE html>
<html>
<head>
<meta charSet="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<style>
${fontFace}
${themeCSS}
${adjustedCSS}
html, body { margin: 0; padding: 0; background: #fff; }
</style>
</head>
<body>
<div class="marp">
${html}
</div>
</body>
</html>`

    const executablePath = await chromium.executablePath()

    const browser = await puppeteer.launch({
      args: chromium.args,
      defaultViewport: chromium.defaultViewport,
      executablePath,
      headless: chromium.headless,
    })

    const page = await browser.newPage()
    await page.setContent(doc, { waitUntil: 'networkidle0' })
    const pdf = await page.pdf({ printBackground: true, preferCSSPageSize: true })
    await browser.close()

    return {
      statusCode: 200,
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': 'attachment; filename="slides.pdf"',
      },
      body: pdf.toString('base64'),
      isBase64Encoded: true,
    }
  } catch (err: any) {
    console.error(err)
    return { statusCode: 500, body: `Export failed: ${err?.message || 'Unknown error'}` }
  }
}
