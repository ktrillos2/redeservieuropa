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
