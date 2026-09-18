# CHANGELOG AI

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
