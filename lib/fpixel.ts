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
    dataLayer?: any[]
    gtag?: (...args: any[]) => void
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

export interface ProductItem {
  id: string
  name?: string
  quantity?: number
  item_price?: number
}

/**
 * 1. ViewContent: Visualización de un tour, traslado o servicio específico
 */
export const trackViewContent = (params: {
  content_name: string
  content_category?: string
  content_ids?: string[]
  value?: number
  currency?: string
}) => {
  const currency = params.currency || "EUR"
  const value = typeof params.value === "number" && !isNaN(params.value) ? params.value : undefined

  if (typeof window !== "undefined" && typeof window.fbq === "function") {
    window.fbq("track", "ViewContent", {
      content_name: params.content_name,
      content_category: params.content_category || "Servicio",
      content_ids: params.content_ids || [params.content_name],
      content_type: "product",
      value: value,
      currency: currency,
    })
  }

  if (typeof window !== "undefined" && typeof window.gtag === "function") {
    window.gtag("event", "view_item", {
      currency: currency,
      value: value,
      items: [
        {
          item_name: params.content_name,
          item_category: params.content_category,
          price: value,
        },
      ],
    })
  }
}

/**
 * 2. AddToCart: Cuando el usuario selecciona reservar un traslado, tour o evento
 */
export const trackAddToCart = (params: {
  content_name: string
  content_category?: string
  content_ids?: string[]
  value?: number
  currency?: string
}) => {
  const currency = params.currency || "EUR"
  const value = typeof params.value === "number" && !isNaN(params.value) ? params.value : 0

  if (typeof window !== "undefined" && typeof window.fbq === "function") {
    window.fbq("track", "AddToCart", {
      content_name: params.content_name,
      content_category: params.content_category || "Servicio",
      content_ids: params.content_ids || [params.content_name],
      content_type: "product",
      value: value,
      currency: currency,
    })
  }

  if (typeof window !== "undefined" && typeof window.gtag === "function") {
    window.gtag("event", "add_to_cart", {
      currency: currency,
      value: value,
      items: [
        {
          item_name: params.content_name,
          item_category: params.content_category,
          price: value,
        },
      ],
    })
  }
}

/**
 * 3. InitiateCheckout: Cuando el usuario entra al proceso de checkout con servicios en el carrito
 */
export const trackInitiateCheckout = (params: {
  num_items: number
  content_ids?: string[]
  contents?: ProductItem[]
  value: number
  currency?: string
}) => {
  const currency = params.currency || "EUR"
  const value = typeof params.value === "number" && !isNaN(params.value) ? params.value : 0

  if (typeof window !== "undefined" && typeof window.fbq === "function") {
    window.fbq("track", "InitiateCheckout", {
      num_items: params.num_items,
      content_ids: params.content_ids || [],
      contents: params.contents || [],
      content_type: "product",
      value: value,
      currency: currency,
    })
  }

  if (typeof window !== "undefined" && typeof window.gtag === "function") {
    window.gtag("event", "begin_checkout", {
      currency: currency,
      value: value,
      items: params.contents?.map((c) => ({
        item_id: c.id,
        item_name: c.name || c.id,
        price: c.item_price,
        quantity: c.quantity || 1,
      })),
    })
  }
}

/**
 * 4. Lead: Contacto cualificado (Paso 1 del checkout o envío de formulario de contacto)
 */
export const trackLead = (params: {
  content_name: string
  value?: number
  currency?: string
}) => {
  const currency = params.currency || "EUR"
  const value = typeof params.value === "number" && !isNaN(params.value) ? params.value : undefined

  if (typeof window !== "undefined" && typeof window.fbq === "function") {
    window.fbq("track", "Lead", {
      content_name: params.content_name,
      value: value,
      currency: currency,
    })
  }

  if (typeof window !== "undefined" && typeof window.gtag === "function") {
    window.gtag("event", "generate_lead", {
      currency: currency,
      value: value,
      lead_type: params.content_name,
    })
  }
}

/**
 * 5. AddPaymentInfo: Cuando el usuario selecciona su método de pago y procede a pagar
 */
export const trackAddPaymentInfo = (params: {
  value: number
  currency?: string
  payment_method?: string
}) => {
  const currency = params.currency || "EUR"
  const value = typeof params.value === "number" && !isNaN(params.value) ? params.value : 0

  if (typeof window !== "undefined" && typeof window.fbq === "function") {
    window.fbq("track", "AddPaymentInfo", {
      content_category: "Checkout",
      value: value,
      currency: currency,
      payment_method: params.payment_method || "mollie",
    })
  }

  if (typeof window !== "undefined" && typeof window.gtag === "function") {
    window.gtag("event", "add_payment_info", {
      currency: currency,
      value: value,
      payment_type: params.payment_method || "mollie",
    })
  }
}

/**
 * 6. Purchase (COMPRA / RESERVA COMPLETADA)
 * Este es el evento estrella para invertir en publicidad (Meta Ads / Google Ads).
 * Incluye protección con sessionStorage para evitar duplicados si el usuario recarga la página.
 */
export const trackPurchase = (params: {
  order_id: string
  value: number
  currency?: string
  num_items?: number
  content_ids?: string[]
  contents?: ProductItem[]
}) => {
  const currency = params.currency || "EUR"
  const value = typeof params.value === "number" && !isNaN(params.value) ? params.value : 0
  const orderId = params.order_id || `order_${Date.now()}`

  // Deduplicación en sessionStorage para evitar contar compras duplicadas si el cliente recarga /gracias
  if (typeof window !== "undefined") {
    const storageKey = `meta_purchase_tracked_${orderId}`
    try {
      if (sessionStorage.getItem(storageKey)) {
        console.log(`[MetaPixel] Compra ${orderId} ya registrada previamente en esta sesión, evitando evento duplicado.`)
        return
      }
      sessionStorage.setItem(storageKey, "true")
    } catch {
      // Manejo silencioso en navegación privada restrictiva
    }
  }

  if (typeof window !== "undefined" && typeof window.fbq === "function") {
    window.fbq("track", "Purchase", {
      order_id: orderId,
      value: value,
      currency: currency,
      num_items: params.num_items || 1,
      content_ids: params.content_ids || [],
      contents: params.contents || [],
      content_type: "product",
    })
  }

  if (typeof window !== "undefined" && typeof window.gtag === "function") {
    window.gtag("event", "purchase", {
      transaction_id: orderId,
      value: value,
      currency: currency,
      items: params.contents?.map((c) => ({
        item_id: c.id,
        item_name: c.name || c.id,
        price: c.item_price,
        quantity: c.quantity || 1,
      })),
    })
  }
}

/**
 * Contact: Clic a WhatsApp u otro canal de soporte directo
 */
export const trackContact = (method: string = "WhatsApp") => {
  if (typeof window !== "undefined" && typeof window.fbq === "function") {
    window.fbq("track", "Contact", {
      content_name: method,
    })
  }
}
