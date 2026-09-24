# PROJECT CONTEXT: REDESERVI EUROPA

## 📌 Descripción del Proyecto
Plataforma web para **REDESERVI EUROPA** (París, Francia). Ofrece servicios de transporte privado, traslados puerta a puerta (aeropuertos CDG, Orly, Beauvais, Disneyland, estaciones de tren) y tours turísticos privados por París y alrededores.

## 🛠️ Stack Tecnológico
- **Framework:** Next.js 14+ (App Router)
- **Lenguaje:** TypeScript / React
- **Estilos:** TailwindCSS / Vanilla CSS / shadcn/ui components
- **CMS:** Sanity CMS (Studio embebido / consultas GROQ)
- **Pasarela de Pagos:** Mollie (Tarjetas, PayPal, iDeal, Bancontact, etc.)
- **Emailing:** Resend / Nodemailer
- **Analítica y Tracking:**
  - **Meta Pixel (Facebook Ads):** ID `1045757311628290` (configurable vía `NEXT_PUBLIC_FACEBOOK_PIXEL_ID` en `.env.local`)
  - **Google Analytics 4 (GA4):** ID `G-6RK2YQR7CF`
  - **Microsoft Clarity:** ID `xxamawz8gv`

## 🛒 Embudo de Reserva (Booking Funnel) y Eventos de Conversión
1. **Visualización de Servicios (`ViewContent`):**
   - Tours: `/tour/[id]`
   - Traslados: `/transfer/[slug]`
   - Eventos: `/eventos`
2. **Añadir al Carrito (`AddToCart`):**
   - Formulario del Hero: Al cotizar traslado o tour
   - Sección de Traslados: Al reservar desde las tarjetas/carrusel
   - Detalle de Tour y Detalle de Traslado
   - Eventos Slider y Página de Eventos
   - Modal de Servicios Adicionales en el Checkout
3. **Inicio de Checkout (`InitiateCheckout`):**
   - Al ingresar a `/checkout` con servicios en el carrito
4. **Captura de Contacto (`Lead`):**
   - Al completar el Paso 1 de contacto en `/checkout`
   - Al enviar el formulario de contacto web en `/#contacto`
5. **Añadir Información de Pago (`AddPaymentInfo`):**
   - Al confirmar método de pago y proceder a Mollie en el Paso 3 de `/checkout`
6. **Reserva y Pago Confirmado (`Purchase`):**
   - En la página de confirmación `/gracias` con control de deduplicación vía `sessionStorage` para evitar duplicar conversiones.
7. **Contacto Directo (`Contact`):**
   - Clics a enlaces y botón flotante de WhatsApp.

## 🎯 Evento Clave para Inversión Publicitaria
- **`Purchase` (Compra):** Es el evento de conversión principal para optimizar campañas de ventas en Meta Ads y maximizar el ROAS.

## ⚙️ Ciclo de Vida del Pago y Deduplicación (Mollie + Sanity)
- **Creación (`/api/mollie/create`):**
  - Genera pago en Mollie y crea documento con `_id: order_${payment.id}` vía `createOrReplace` para garantizar idempotencia.
  - No duplica ítems si vienen en el carrito.
- **Confirmación Asíncrona (`/api/mollie/webhook`):**
  - Cuando Mollie confirma el cobro (`paid`), actualiza Sanity (`status: 'paid'`, `payment.status: 'paid'`) en la orden publicada y borrador.
  - Ejecuta sincronización de stock, Google Calendar, y envío de correos con `mailLock` atómico.
- **Sincronización y Pantalla Final (`/gracias` + `/api/orders/sync`):**
  - Consulta directa a Mollie y sincronización con Sanity.
  - El parámetro `?pid=` en la URL tiene prioridad estricta sobre `localStorage`.
  - Exclusión de borradores (`!(_id in path("drafts.**"))`) en todas las consultas para evitar duplicación de tarjetas de reserva en pantalla y correos repetidos.
  - NUNCA se degrada el estado visual a pendiente si Mollie o la orden confirman el pago.

## 🎟️ Eventos y Tratamiento de Fechas
- **Eventos con fecha fija en Sanity** (ej. tours especiales con fecha y hora programada como *Tour a Brujas*):
  - Muestran la etiqueta `🔒 Fecha fija del evento (no editable)`.
  - El input permanece deshabilitado ya que la fecha está prefijada por la empresa.
  - El checkout valida que la fecha provista sea la del evento sin emitir errores de validación.
- **Eventos con fecha abierta / flexible** (ej. *Paseo en barquito por el río Sena* con tickets abiertos donde `date` y `time` son `null` en Sanity):
  - No muestran el candado ni se bloquean.
  - Permiten al cliente seleccionar libremente su fecha y hora deseada.
  - Se pre-cargan con una fecha por defecto segura para evitar estados vacíos y nunca bloquean el avance a la pasarela de pago.
