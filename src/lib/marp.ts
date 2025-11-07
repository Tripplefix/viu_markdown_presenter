import { Marp } from '@marp-team/marp-core'
import { MARP_THEME_URL, ERROR_MESSAGES } from './constants'

/**
 * Marp service singleton for managing Marp instances and theme loading
 * This prevents recreating Marp instances on every render
 */
class MarpService {
  private static instance: MarpService
  private marpInstance: Marp | null = null
  private themeLoaded: boolean = false
  private themeCSS: string = ''

  private constructor() {}

  /**
   * Get the singleton instance
   */
  static getInstance(): MarpService {
    if (!MarpService.instance) {
      MarpService.instance = new MarpService()
    }
    return MarpService.instance
  }

  /**
   * Initialize Marp instance with configuration
   */
  private createMarpInstance(): Marp {
    return new Marp({
      html: true,
      emoji: {
        shortcode: true,
        unicode: true,
      },
    })
  }

  /**
   * Load custom theme CSS
   */
  async loadTheme(): Promise<void> {
    if (this.themeLoaded) {
      return
    }

    try {
      const res = await fetch(MARP_THEME_URL)
      if (!res.ok) {
        throw new Error(`Failed to fetch theme: ${res.statusText}`)
      }
      this.themeCSS = await res.text()
      this.themeLoaded = true
      console.log('Custom VIU theme loaded successfully')
    } catch (err) {
      console.warn(ERROR_MESSAGES.THEME_LOAD_FAILED, err)
      this.themeLoaded = true // Mark as loaded to prevent retry loops
      this.themeCSS = '' // Will use default theme
    }
  }

  /**
   * Get or create Marp instance
   */
  getMarp(): Marp {
    if (!this.marpInstance) {
      this.marpInstance = this.createMarpInstance()
      
      // Add custom theme if loaded
      if (this.themeCSS) {
        try {
          this.marpInstance.themeSet.add(this.themeCSS)
        } catch (err) {
          console.warn('Failed to add custom theme:', err)
        }
      }
    }
    return this.marpInstance
  }

  /**
   * Render markdown to HTML
   */
  async render(markdown: string): Promise<{ html: string; css: string }> {
    // Ensure theme is loaded
    await this.loadTheme()
    
    const marp = this.getMarp()
    const { html, css } = marp.render(markdown)
    
    return { html, css }
  }

  /**
   * Reset the Marp instance (useful for testing or reloading)
   */
  reset(): void {
    this.marpInstance = null
    this.themeLoaded = false
    this.themeCSS = ''
  }
}

// Export singleton instance
export const marpService = MarpService.getInstance()
