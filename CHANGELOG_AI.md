# CHANGELOG AI

## [2026-09-24] - Corrección de Estado de Pago Pendiente, Deduplicación de Órdenes y Validación de Fechas en Eventos
### Corregido
- **Validación y Bloqueo de Fechas en Eventos (`components/checkout/step-service-details.tsx`, `app/checkout/page.tsx`, `components/events-slider.tsx`, `app/eventos/page.tsx`, `components/checkout/add-service-modal.tsx`)**:
  - **Causa Raíz:** Los eventos sin fecha fija en Sanity (como los tickets del *Paseo en barquito por el río Sena* donde `date` y `time` son `null`) quedaban con campos `date: ""` y `time: ""` en el estado del carrito. Sin embargo, en `step-service-details.tsx` el campo se deshabilitaba incondicionalmente para cualquier evento con `disabled={isEventItem}` y la etiqueta `🔒 Fecha fija del evento (no editable)`. Al pulsar "Ir a pagar", la validación marcaba en rojo `Fecha requerida` y `Hora requerida`, bloqueando la compra sin permitir al usuario editar la fecha ni continuar.
  - **Solución implementada:**
    - Se diferencian eventos con fecha fija real (`hasFixedEventDate = isEventItem && (item.hasFixedDate === true || Boolean(item.eventFixedDate || item.eventDoc?.date))`) de eventos con fecha abierta/flexible.
    - Si el evento tiene fecha fija en Sanity (ej. *Tour a Brujas*): se bloquea con la etiqueta `🔒 Fecha fija del evento` y se envía la fecha/hora fija sin dar error.
    - Si el evento es de fecha abierta (ej. *Paseo en barquito*): la fecha y hora permanecen **editables** (sin candado bloqueante), se pre-inicializan con la fecha actual segura para evitar campos vacíos, y la validación en el checkout nunca bloquea al cliente con errores falsos de campo requerido.
- **`app/api/mollie/webhook/route.ts`**:
  - Se corrigió la causa raíz por la cual los pagos quedaban como pendientes: el webhook de Mollie no actualizaba el estado en Sanity (`status: 'paid'`, `payment.status: 'paid'`). Ahora actualiza tanto la orden publicada como su borrador (`drafts.`).
  - Se excluyeron los documentos borradores (`!(_id in path("drafts.**"))`) de las consultas GROQ para evitar duplicaciones al calcular totales, crear eventos en Calendar o enviar correos.
- **`app/api/orders/sync/route.ts`**:
  - Se agregaron filtros para excluir borradores en `POST` y `PUT`.
  - Se garantiza la actualización de `status: 'paid'` y `payment.status: 'paid'` tanto en el documento publicado como en el draft de Sanity.
  - Se pasa `locale` y `addons` recuperados de Sanity a las plantillas de correo (`renderAdminNewServicesEmailMulti` y `renderClientThanksEmailMulti`).
- **`app/api/orders/by-payment/route.ts`**:
  - Se excluyeron borradores de Sanity y se agregó deduplicación por `orderNumber` para garantizar que nunca se devuelvan órdenes duplicadas al cliente.
- **`app/api/mollie/create/route.ts`**:
  - **Resolución dinámica de `siteUrl`:** Anteriormente se leía directamente `process.env.NEXT_PUBLIC_SITE_URL` (que por defecto en `.env.local` es `http://localhost:3000`). Si esa variable de entorno se cargaba en producción o no estaba configurada en el hosting, Mollie redirigía al cliente a `http://localhost:3000/gracias`. Ahora se resuelve el origen dinámico de la petición (`req.headers.get('origin')` o `x-forwarded-host`) y, si está en producción o es localhost, se protege con fallback estricto a `https://www.redeservieuropa.com`.
  - Deduplicación de servicios: si viene `carrito`, no se agrega redundantemente `booking`.
  - ID determinista `order_${payment.id}` con `serverClient.createOrReplace` para asegurar unicidad e idempotencia.
- **`app/gracias/page.tsx`**:
  - Prioridad de URL: `?pid=` ahora tiene prioridad sobre `localStorage.getItem('lastPaymentId')` para evitar cargar reservas anteriores.
  - Se eliminó la sobreescritura errónea del estado: si Mollie o la orden confirman `paid`, nunca se degrada a `open` / `pending`.
  - Deduplicación de órdenes en memoria para asegurar que las tarjetas de abordaje (boarding passes) nunca se muestren repetidas.
  - Limpieza adecuada de `localStorage` (`carritoState`, `bookingData`, `lastCheckoutPayload`).
  - Eliminación de la llamada redundante sin lock a `/api/orders/send-translated-email` que provocaba correos duplicados.
- **`app/api/orders/send-translated-email/route.ts`**:
  - Incorporación de `acquireMailLock` y `markMailSent` atómicos para evitar reenvíos de correos duplicados si es invocado concurrentemente.
- **`app/checkout/page.tsx`**:
  - Protección con `if (isProcessing) return;` en `handleConfirm` para prevenir múltiples envíos por clics rápidos o eventos de teclado.
- **`app/mensajes/page.tsx`** & **`app/api/orders/calendar/create/route.ts`** & **`app/api/orders/resend-emails/route.ts`**:
  - Filtro contra documentos borradores (`!(_id in path("drafts.**"))`).

## [2026-09-17] - Configuración Completa del Funnel de Eventos Meta Pixel y Analítica
### Añadido
- **`lib/fpixel.ts`**:
  - Implementación completa y tipada de los eventos estándar de Meta Pixel:
    - `trackViewContent` (con `view_item` para GA4)
    - `trackAddToCart` (con `add_to_cart` para GA4)
    - `trackInitiateCheckout` (con `begin_checkout` para GA4)
    - `trackLead` (con `generate_lead` para GA4)
    - `trackAddPaymentInfo` (con `add_payment_info` para GA4)
    - `trackPurchase` (con `purchase` para GA4 y protección contra duplicados con `sessionStorage`)
    - `trackContact` (para clics de WhatsApp)
- **`app/gracias/page.tsx`**:
  - Disparo del evento `Purchase` con el ID de la orden/pago, valor monetario en EUR, número de ítems y detalle de servicios contratados.
- **`app/checkout/page.tsx`**:
  - Disparo de `InitiateCheckout` al entrar al checkout con ítems en el carrito.
  - Disparo de `Lead` al completar válidamente los datos de contacto en el Paso 1.
  - Disparo de `AddToCart` al agregar servicios adicionales o retorno en el checkout.
  - Disparo de `AddPaymentInfo` al confirmar el método de pago y procesar con Mollie.
- **`components/hero.tsx`**:
  - Disparo de `AddToCart` al cotizar y solicitar reserva de traslados y tours.
- **`components/transfers-section.tsx`**:
  - Disparo de `AddToCart` al reservar desde el listado/carrusel de traslados.
- **`app/tour/[id]/page.tsx`**:
  - Disparo de `ViewContent` al ver los detalles del tour.
  - Disparo de `AddToCart` al presionar "Reservar ahora".
- **`app/transfer/[slug]/page.tsx`**:
  - Disparo de `ViewContent` al ver los detalles del traslado.
  - Disparo de `AddToCart` al presionar "Reservar ahora".
- **`components/events-slider.tsx` & `app/eventos/page.tsx`**:
  - Disparo de `ViewContent` en la página de eventos.
  - Disparo de `AddToCart` al reservar cupo de evento.
- **`components/contact.tsx` & `components/scroll-to-top-button.tsx`**:
  - Disparo de `Lead` al enviar formulario de contacto.
  - Disparo de `Contact` en clics de WhatsApp.
