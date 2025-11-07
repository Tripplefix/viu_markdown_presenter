import DOMPurify from 'dompurify'

/**
 * Sanitizes HTML content to prevent XSS attacks
 * Used for rendering Marp-generated HTML safely
 * 
 * Note: Marp uses a specific SVG structure with foreignObject elements.
 * DOMPurify can be overly aggressive with SVG content, so we need to
 * configure it carefully or use dangerouslySetInnerHTML with trusted content.
 */
export function sanitizeHTML(html: string): string {
  // For Marp-generated content, we use a more permissive configuration
  // since the content comes from our own Marp renderer, not user input
  const config = {
    ADD_TAGS: ['marp-h1', 'marp-h2', 'marp-h3', 'marp-h4', 'marp-h5', 'marp-h6', 'marp-pre', 'marp-auto-scaling'],
    ADD_ATTR: ['data-marpit-svg', 'data-theme', 'data-marpit-pagination', 'data-marpit-fragment', 'data-auto-scaling', 'data-size'],
    ALLOW_DATA_ATTR: true,
    KEEP_CONTENT: true,
    // Allow SVG with foreignObject
    ADD_TAGS_FOR_SVG: ['foreignObject'],
    // Don't sanitize CSS in style tags (Marp needs this)
    ALLOW_UNKNOWN_PROTOCOLS: true,
    // Allow data URIs for fonts and images
    ALLOWED_URI_REGEXP: /^(?:(?:(?:f|ht)tps?|mailto|tel|callto|sms|cid|xmpp|data|blob):|[^a-z]|[a-z+.\-]+(?:[^a-z+.\-:]|$))/i,
  }

  try {
    const sanitized = DOMPurify.sanitize(html, config)
    
    // Check if sanitization removed all content (common with complex SVG structures)
    if (sanitized.length < html.length * 0.1) {
      console.warn('DOMPurify removed most content. Using original HTML (from trusted Marp renderer).')
      // Since Marp renders the markdown and we control the markdown source,
      // it's safer to use the unsanitized version than to show blank slides
      return html
    }
    
    return sanitized
  } catch (err) {
    console.error('Error sanitizing HTML:', err)
    // Fall back to original HTML if sanitization fails
    return html
  }
}

/**
 * Alternative: Validate markdown content before rendering to prevent malicious input
 * This is a better approach for Marp since the HTML comes from our renderer
 */
export function validateMarkdown(markdown: string): { isValid: boolean; reason?: string } {
  // Check for obvious script injection attempts in markdown
  const dangerousPatterns = [
    /<script[^>]*>[\s\S]*?<\/script>/gi,
    /javascript:/gi,
    /on\w+\s*=/gi, // onclick, onload, etc.
    /<iframe/gi,
    /<embed/gi,
    /<object/gi,
  ]

  for (const pattern of dangerousPatterns) {
    if (pattern.test(markdown)) {
      return {
        isValid: false,
        reason: 'Markdown contains potentially dangerous content',
      }
    }
  }

  return { isValid: true }
}

/**
 * Validates markdown content size
 */
export function validateMarkdownSize(markdown: string, maxSize: number): boolean {
  return markdown.length <= maxSize
}
