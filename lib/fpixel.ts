export const FB_PIXEL_ID =
  process.env.NEXT_PUBLIC_FACEBOOK_PIXEL_ID || "1045757311628290"

declare global {
  interface Window {
    fbq: ((...args: any[]) => void) & {
      callMethod?: (...args: any[]) => void
      queue?: any[]
      loaded?: boolean
      version?: string
      push?: (...args: any[]) => void
    }
    _fbq?: any
  }
}

/**
 * Dispara un evento PageView en Meta Pixel
 */
export const pageview = () => {
  if (typeof window !== "undefined" && typeof window.fbq === "function") {
    window.fbq("track", "PageView")
  }
}

/**
 * Dispara eventos estándar o personalizados en Meta Pixel
 * @example event('Lead', { content_name: 'Formulario Contacto' })
 */
export const event = (name: string, options: Record<string, any> = {}) => {
  if (typeof window !== "undefined" && typeof window.fbq === "function") {
    window.fbq("track", name, options)
  }
}
