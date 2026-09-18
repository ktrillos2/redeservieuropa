import dotenv from 'dotenv'
dotenv.config({ path: '.env.local' })

import { getMollieClient } from '../app/api/mollie/client'
import { serverClient } from '../sanity/lib/server-client'
import { buildOrderEventPayload, createCalendarEvent, getCalendarEventById } from '../lib/google-calendar'
import { sendMail } from '../lib/mailer'
import { renderClientThanksEmailMulti, renderAdminNewServicesEmailMulti } from '../lib/email-templates'

const C = {
  reset:   '\x1b[0m',
  bold:    '\x1b[1m',
  dim:     '\x1b[2m',
  green:   '\x1b[32m',
  red:     '\x1b[31m',
  yellow:  '\x1b[33m',
  cyan:    '\x1b[36m',
  blue:    '\x1b[34m',
  magenta: '\x1b[35m',
}

const ok   = (msg: string, extra?: string) => console.log(`${C.green}${C.bold}✅ ${msg}${C.reset}${extra ? ` ${C.dim}→ ${extra}${C.reset}` : ''}`)
const fail = (msg: string, extra?: string) => console.log(`${C.red}${C.bold}❌ ${msg}${C.reset}${extra ? ` ${C.dim}→ ${extra}${C.reset}` : ''}`)
const info = (msg: string, extra?: string) => console.log(`${C.cyan}${C.bold}ℹ️  ${msg}${C.reset}${extra ? ` ${C.dim}→ ${extra}${C.reset}` : ''}`)
const step = (n: number, msg: string)     => console.log(`\n${C.blue}${C.bold}═══ PASO ${n}: ${msg} ═══${C.reset}`)
const div  = ()                           => console.log(`${C.dim}${'─'.repeat(60)}${C.reset}`)

async function runBookingFlowTest() {
  console.log(`\n${C.magenta}${C.bold}`)
  console.log('╔══════════════════════════════════════════════════════════════════╗')
  console.log('║   PRUEBA COMPLETA: FLUJO DE RESERVA + GOOGLE CALENDAR           ║')
  console.log('╚══════════════════════════════════════════════════════════════════╝')
  console.log(C.reset)

  const timestamp = Date.now()
  const testDate = new Date()
  testDate.setDate(testDate.getDate() + 5)
  const dateStr = testDate.toISOString().split('T')[0]

  const testContact = {
    name: 'Cliente Prueba Flujo',
    email: 'redeservieuropa@gmail.com',
    phone: '+33778706325',
    referralSource: 'google'
  }

  const testService = {
    type: 'traslado',
    title: 'Traslado CDG Terminal 2E → Torre Eiffel (Prueba)',
    date: dateStr,
    time: '14:30',
    totalPrice: 90,
    passengers: 3,
    ninos: 1,
    flightNumber: 'AF-8842',
    pickupAddress: 'Aeropuerto Charles de Gaulle, Terminal 2E',
    dropoffAddress: 'Torre Eiffel, Champ de Mars, París',
    payFullNow: false,
    depositPercent: 10
  }

  const results: Record<string, boolean> = {}

  // ─────────────────────────────────────────────────────────────
  // PASO 1: Pasarela de Pagos Mollie (Creación de sesión)
  // ─────────────────────────────────────────────────────────────
  step(1, 'Generación de pago en Mollie')
  let molliePayment: any = null
  try {
    const mollie = getMollieClient()
    molliePayment = await mollie.payments.create({
      amount: { currency: 'EUR', value: '9.00' },
      description: `[Prueba Flujo] ${testService.title}`,
      redirectUrl: 'https://www.redeservieuropa.com/gracias',
      metadata: {
        source: 'test-script',
        createdAt: new Date().toISOString()
      }
    })

    ok('Pago creado en Mollie Sandbox', `ID: ${molliePayment.id}`)
    ok('Estado del pago en Mollie', molliePayment.status)
    ok('Checkout URL', molliePayment.getCheckoutUrl())
    results.mollie = true
  } catch (err: any) {
    fail('Error en Mollie', err?.message || String(err))
    results.mollie = false
  }

  const paymentId = molliePayment?.id || `TEST-PAY-${timestamp}`

  // ─────────────────────────────────────────────────────────────
  // PASO 2: Creación de la Reserva/Orden en Sanity CMS
  // ─────────────────────────────────────────────────────────────
  step(2, 'Registro de la orden en Sanity CMS')
  let sanityOrder: any = null
  try {
    const orderDoc = {
      _type: 'order',
      orderNumber: `RSE-TEST-${timestamp.toString().slice(-6)}`,
      status: 'paid',
      contact: testContact,
      services: [testService],
      payment: {
        provider: 'mollie',
        paymentId: paymentId,
        status: 'paid',
        amount: 9,
        currency: 'EUR',
        method: 'creditcard',
        paidAt: new Date().toISOString(),
        depositPercent: 10,
        payFullNow: false
      },
      locale: 'es',
      metadata: {
        source: 'automated-test-flow',
        createdAt: new Date().toISOString()
      }
    }

    sanityOrder = await serverClient.create(orderDoc)
    ok('Orden guardada en Sanity', `_id: ${sanityOrder._id}`)
    ok('Número de orden', sanityOrder.orderNumber)
    ok('Estado de la orden', sanityOrder.status)
    results.sanity = true
  } catch (err: any) {
    fail('Error en Sanity', err?.message || String(err))
    results.sanity = false
  }

  // ─────────────────────────────────────────────────────────────
  // PASO 3: Agendamiento y Notificación en Google Calendar
  // ─────────────────────────────────────────────────────────────
  step(3, 'Creación de evento y notificación en Google Calendar')
  let calendarEvent: any = null
  try {
    const payload = buildOrderEventPayload({
      service: testService,
      payment: {
        paidAmount: 9,
        depositPercent: 10,
        payFullNow: false,
        currency: 'EUR'
      },
      contact: testContact
    })

    info('Resumen del evento', payload.summary)
    info('Horario programado', `${payload.start.dateTime} (${payload.start.timeZone})`)
    info('Ubicación / Trayecto', payload.location)

    calendarEvent = await createCalendarEvent(payload, `booking-test-${timestamp}`, true)
    
    if (calendarEvent?.id) {
      ok('Evento creado con éxito en Google Calendar', `ID: ${calendarEvent.id}`)
      ok('Enlace público/directo del evento', calendarEvent.htmlLink)
      results.calendar = true

      // Actualizar la orden en Sanity con el evento
      if (sanityOrder?._id) {
        await serverClient.patch(sanityOrder._id).set({
          calendar: {
            eventId: calendarEvent.id,
            htmlLink: calendarEvent.htmlLink,
            createdAt: new Date().toISOString()
          },
          'services[0].calendarLink': calendarEvent.htmlLink
        }).commit()
        ok('Enlace de Google Calendar vinculado a la orden en Sanity')
      }
    } else {
      fail('Google Calendar no devolvió id de evento')
      results.calendar = false
    }
  } catch (err: any) {
    fail('Error en Google Calendar', err?.message || String(err))
    results.calendar = false
  }

  // ─────────────────────────────────────────────────────────────
  // PASO 4: Verificación Directa en API de Google Calendar
  // ─────────────────────────────────────────────────────────────
  step(4, 'Verificación directa de existencia en Google Calendar')
  try {
    if (calendarEvent?.id) {
      const verified = await getCalendarEventById(calendarEvent.id)
      if (verified) {
        ok('Evento verificado en la cuenta', verified.summary || '')
        info('Estado en Google Calendar', verified.status)
        info('Hora de inicio confirmada', verified.start?.dateTime)
        info('Hora de fin confirmada', verified.end?.dateTime)
        results.calendarVerified = true
      } else {
        fail('No se pudo verificar el evento con getCalendarEventById')
        results.calendarVerified = false
      }
    } else {
      fail('Omitido: sin eventId previo')
      results.calendarVerified = false
    }
  } catch (err: any) {
    fail('Error verificando en Google Calendar', err?.message || String(err))
    results.calendarVerified = false
  }

  // ─────────────────────────────────────────────────────────────
  // PASO 5: Notificación por Correo (Plantilla + Envío SMTP)
  // ─────────────────────────────────────────────────────────────
  step(5, 'Generación de plantilla y envío de correo con enlace de Calendar')
  try {
    const servicesWithLink = [{ ...testService, calendarLink: calendarEvent?.htmlLink }]
    
    const clientHtml = renderClientThanksEmailMulti({
      mollieId: paymentId,
      amount: 9,
      currency: 'EUR',
      contact: testContact,
      services: servicesWithLink,
      locale: 'es'
    })

    const adminHtml = renderAdminNewServicesEmailMulti({
      mollieId: paymentId,
      amount: 9,
      currency: 'EUR',
      contact: testContact,
      services: servicesWithLink,
      locale: 'es'
    })

    ok('Plantillas de email renderizadas correctamente (Cliente y Administrador)')

    // Enviar correo de confirmación a redeservieuropa@gmail.com
    await sendMail({
      to: 'redeservieuropa@gmail.com',
      subject: `[PRUEBA SISTEMA] Reserva Confirmada y Agendada en Calendar: ${testService.title}`,
      html: adminHtml
    })
    ok('Correo de notificación enviado vía SMTP (Brevo) a redeservieuropa@gmail.com')
    results.email = true
  } catch (err: any) {
    fail('Error en envío de correo', err?.message || String(err))
    results.email = false
  }

  // ─────────────────────────────────────────────────────────────
  // RESUMEN FINAL
  // ─────────────────────────────────────────────────────────────
  div()
  console.log(`\n${C.magenta}${C.bold}═══ RESULTADO FINAL DEL FLUJO DE RESERVA ═══${C.reset}\n`)
  console.log(`1. Mollie Checkout:      ${results.mollie ? '✅ OK' : '❌ ERROR'}`)
  console.log(`2. Guardado en Sanity:   ${results.sanity ? '✅ OK' : '❌ ERROR'}`)
  console.log(`3. Google Calendar:      ${results.calendar ? '✅ OK' : '❌ ERROR'}`)
  console.log(`4. Verificación Calendar:${results.calendarVerified ? '✅ OK' : '❌ ERROR'}`)
  console.log(`5. Notificación Correo:  ${results.email ? '✅ OK' : '❌ ERROR'}`)
  
  if (calendarEvent?.htmlLink) {
    console.log(`\n📅 Link del Evento en Google Calendar:\n${C.cyan}${calendarEvent.htmlLink}${C.reset}`)
  }
  if (sanityOrder?._id) {
    console.log(`📦 ID de la Orden en Sanity: ${sanityOrder._id}`)
  }

  const allPassed = Object.values(results).every(v => v === true)
  div()
  if (allPassed) {
    console.log(`\n${C.green}${C.bold}🎉 ¡EL FLUJO COMPLETO DE RESERVA Y AGENDAMIENTO FUNCIONA AL 100%!${C.reset}\n`)
  } else {
    console.log(`\n${C.yellow}${C.bold}⚠️ Hubo advertencias en algunos pasos. Revisa el log detallado.${C.reset}\n`)
  }
}

runBookingFlowTest().then(() => process.exit(0)).catch(e => {
  console.error("Error fatal:", e)
  process.exit(1)
})
