import { serverClient } from '@/sanity/lib/server-client'

/**
 * Deducts booked passenger spots from Sanity event documents when an order is paid.
 * Ensures idempotency by checking and setting `stockDeducted: true` on each service.
 */
export async function deductEventStock(orders: Array<any>) {
  if (!orders || !Array.isArray(orders)) return

  for (const ord of orders) {
    const services = ord.services || []
    for (let idx = 0; idx < services.length; idx++) {
      const service = services[idx]
      const isEvt = service.type === 'evento' || Boolean(service.isEvent) || Boolean(service.eventId)

      if (isEvt && !service.stockDeducted) {
        let eventDocId = service.eventId

        // Si no tenemos eventId directo, intentar buscar por título en la colección de eventos
        if (!eventDocId && service.title) {
          try {
            const foundId = await serverClient.fetch<string | null>(
              `*[_type in ["events", "event"] && (title == $t || _id == $t)][0]._id`,
              { t: service.title }
            )
            if (foundId) eventDocId = foundId
          } catch (err) {
            console.warn('[event-stock] Error buscando evento por título:', err)
          }
        }

        if (eventDocId) {
          const pax = Math.max(1, Number(service.passengers || 1))
          try {
            const currentDoc = await serverClient.getDocument<any>(eventDocId)
            if (currentDoc) {
              const currentAvail = typeof currentDoc.availableSpots === 'number'
                ? currentDoc.availableSpots
                : (typeof currentDoc.capacity === 'number' ? currentDoc.capacity : 12)

              const newAvailable = Math.max(0, currentAvail - pax)
              const isSoldOut = newAvailable <= 0

              await serverClient
                .patch(eventDocId)
                .set({
                  availableSpots: newAvailable,
                  isSoldOut,
                })
                .commit()

              console.log(`🎟️ [event-stock] Descontados ${pax} cupos del evento "${currentDoc.title || eventDocId}". Cupos restantes: ${newAvailable}`)
            }
          } catch (e) {
            console.error(`❌ [event-stock] Error al descontar cupos en evento ${eventDocId}:`, e)
          }
        }

        // Marcar el servicio de la orden como stockDeducted: true para no volver a descontarlo
        try {
          await serverClient
            .patch(ord._id)
            .set({
              [`services[${idx}].stockDeducted`]: true,
            })
            .commit()
        } catch (e) {
          console.warn('[event-stock] No se pudo marcar stockDeducted en la orden:', e)
        }
      }
    }
  }
}
