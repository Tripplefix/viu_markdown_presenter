/**
 * Application constants and configuration
 */

// Maximum markdown content size (1MB in characters)
export const MAX_MARKDOWN_SIZE = 1_000_000

// Debounce delay for editor changes (milliseconds)
export const EDITOR_DEBOUNCE_DELAY = 100

// Theme configuration
export const MARP_THEME_URL = '/marp_themes/viu.css'

// Error messages
export const ERROR_MESSAGES = {
  CONTENT_TOO_LARGE: `Content is too large. Maximum size is ${(MAX_MARKDOWN_SIZE / 1_000_000).toFixed(1)}MB`,
  RENDER_FAILED: 'Failed to render presentation. Please check your markdown syntax.',
  THEME_LOAD_FAILED: 'Failed to load custom theme. Using default theme.',
  EXPORT_FAILED: 'Export failed. Please try again.',
  DANGEROUS_CONTENT: 'Markdown contains potentially dangerous content (scripts, iframes, or event handlers).',
} as const
