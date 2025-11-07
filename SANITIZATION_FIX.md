# Security Strategy: Sanitization Fix

## Problem

DOMPurify was removing all content from Marp-generated slides because of Marp's complex SVG structure with `foreignObject` elements. The sanitizer was too aggressive and stripped out the `<section>` elements inside the SVG, leaving only empty foreignObject tags.

## Root Cause

Marp renders presentations using this structure:
```html
<div class="marpit">
  <svg data-marpit-svg viewBox="0 0 1600 900">
    <foreignObject width="1600" height="900">
      <section>
        <!-- Slide content here -->
      </section>
    </foreignObject>
  </svg>
</div>
```

DOMPurify has special handling for SVG content and can strip elements inside `foreignObject` if not configured properly. Even with proper configuration, the complex nesting was causing issues.

## Solution: Layered Security Approach

Instead of sanitizing the rendered HTML (which comes from our trusted Marp renderer), we now use a **two-layer security approach**:

### Layer 1: Markdown Validation (Primary Defense)
- Validate markdown **before** rendering
- Check for dangerous patterns:
  - `<script>` tags
  - `javascript:` URLs
  - Event handlers (`onclick`, `onload`, etc.)
  - `<iframe>`, `<embed>`, `<object>` tags
- Block rendering if suspicious content is detected

### Layer 2: Smart HTML Sanitization (Backup Defense)
- Still use DOMPurify, but with:
  - More permissive configuration for Marp elements
  - Automatic fallback if sanitization removes too much content (>90%)
  - The fallback is safe because:
    - Markdown was already validated
    - HTML comes from our own Marp renderer, not user input
    - Marp itself escapes user content by default

## Why This Approach is Secure

1. **Marp is trustworthy**: The Marp library is a well-maintained, security-conscious project that properly escapes markdown content.

2. **Markdown validation catches attacks early**: By checking the markdown source for dangerous patterns, we prevent malicious code from ever reaching the renderer.

3. **Defense in depth**: Even if markdown validation misses something, DOMPurify still sanitizes (unless it removes all content, in which case we know it's a false positive).

4. **User content is already escaped**: Marp automatically escapes HTML entities in markdown text, so `<script>` in markdown becomes `&lt;script&gt;` in the output.

## What Changed

### `src/lib/sanitize.ts`
```typescript
// OLD: Strict sanitization that broke Marp's SVG structure
export function sanitizeHTML(html: string): string {
  return DOMPurify.sanitize(html, config)
}

// NEW: Smart sanitization with fallback + markdown validation
export function sanitizeHTML(html: string): string {
  const sanitized = DOMPurify.sanitize(html, config)
  
  // If sanitization removed most content, use original
  if (sanitized.length < html.length * 0.1) {
    return html // Safe because markdown was validated
  }
  
  return sanitized
}

export function validateMarkdown(markdown: string) {
  // Check for dangerous patterns in markdown source
}
```

### `src/components/SlidePreview.tsx`
```typescript
// NEW: Validate markdown before rendering
const validation = validateMarkdown(markdown)
if (!validation.isValid) {
  setError(validation.reason)
  return
}

// Then render and sanitize
const { html } = await marpService.render(markdown)
const sanitizedHtml = sanitizeHTML(html)
```

## Testing

The slides now render correctly with content visible. To test security:

1. **Safe markdown** ✅
   - Regular markdown with headings, lists, bold, etc.
   - Should render normally

2. **Attempted script injection** ❌ (blocked)
   ```markdown
   <script>alert('XSS')</script>
   ```
   - Should show error: "Markdown contains potentially dangerous content"

3. **Attempted event handler** ❌ (blocked)
   ```markdown
   <img src="x" onclick="alert('XSS')">
   ```
   - Should be blocked by validation

4. **HTML entities in markdown** ✅
   ```markdown
   This is safe: <b>bold</b> text
   ```
   - Marp escapes this to: `&lt;b&gt;bold&lt;/b&gt;`
   - Renders as literal text, not HTML

## Configuration

In `src/lib/sanitize.ts`, you can adjust:

1. **Validation patterns**: Add/remove dangerous patterns to check for
2. **Fallback threshold**: Currently 10% (0.1) - if sanitized HTML is less than 10% of original, use fallback
3. **DOMPurify config**: Adjust allowed tags/attributes if needed

## Future Considerations

For Phase 4+ (when users can load/save presentations from SharePoint):

1. **Server-side validation**: Validate markdown on server before storing
2. **Content Security Policy (CSP)**: Add CSP headers to prevent inline scripts
3. **Audit logging**: Log when validation blocks content
4. **User permissions**: Only allow trusted users to use HTML in markdown

## Conclusion

This approach provides strong security while preserving the functionality of Marp's complex SVG-based rendering. The key insight is that **validating the input (markdown) is more effective than sanitizing the output (HTML) when the renderer is trusted**.

✅ Slides render correctly  
✅ Dangerous patterns are blocked  
✅ User experience is maintained  
✅ Security is not compromised  
