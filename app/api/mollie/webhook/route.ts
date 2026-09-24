// /app/api/mollie/webhook/route.ts
import { NextResponse } from 'next/server'
export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

import { getMollieClient } from '@/app/api/mollie/client'
import { serverClient } from '@/sanity/lib/server-client'
import { sendMail } from '@/lib/mailer'
import { renderClientThanksEmailMulti, renderAdminNewServicesEmailMulti } from '@/lib/email-templates'
import { buildOrderEventPayload, createCalendarEvent, getCalendarEventById } from '@/lib/google-calendar'
import { sendSms } from '@/lib/sendSms'
import { deductEventStock } from '@/lib/event-stock'

// ─── Mail Lock (idempotencia) ─────────────────────────────────────────────
async function acquireMailLock(paymentId: string): Promise<boolean> {
  const _id = `mailLock.payment_${paymentId}`
  try {
    await serverClient.createIfNotExists({
      _id,
      _type: 'mailLock',
      paymentId,
      createdAt: new Date().toISOString(),
      sentAt: null,
    } as any)

    const existing = await serverClient.getDocument(_id)
    if ((existing as any)?.sentAt) return false

    const lockAt = (existing as any)?.lockAt
    if (lockAt && Date.now() - new Date(lockAt).getTime() < 30000) return false

    await serverClient.patch(_id).set({
      lockAt: new Date().toISOString(),
      lockBy: 'webhook',
    }).commit()
    return true
  } catch {
    return false
  }
}

async function markMailSent(paymentId: string) {
  const _id = `mailLock.payment_${paymentId}`
  await serverClient.patch(_id).set({ sentAt: new Date().toISOString() }).commit().catch(() => {})
}

// ─── GET para validación de Mollie ───────────────────────────────────────
export async function GET() {
  return NextResponse.json({ ok: true, message: 'Webhook Mollie validado' }, { status: 200 })
}

// ─── POST Webhook ────────────────────────────────────────────────────────
export async function POST(req: Request) {
  try {
    const { searchParams } = new URL(req.url)
    const token = searchParams.get('token')
    const expected = process.env.MOLLIE_WEBHOOK_TOKEN
    if (!expected || token !== expected)
      return NextResponse.json({ ok: false, error: 'Unauthorized' }, { status: 401 })

    const mollie = getMollieClient()
    const form = await req.formData()
    const paymentId = String(form.get('id') || '')
    if (!paymentId) return NextResponse.json({ ok: true, note: 'missing-id' })

    const payment = await mollie.payments.get(paymentId)
    if (payment.status !== 'paid')
      return NextResponse.json({ ok: true, note: `ignored-status-${payment.status}` })

    const orders = await serverClient.fetch<Array<any>>(
  `*[_type == "order" && !(_id in path("drafts.**")) && payment.paymentId == $pid]{
    _id,
    contact{name,email,phone,referralSource},
    services[]{
      type,title,date,time,totalPrice,passengers,
      pickupAddress,dropoffAddress,
      flightNumber,
      luggage23kg,luggage10kg,ninos,isNightTime,
      isEvent,eventId,stockDeducted,
      payFullNow,depositPercent,
      translations
    },
    calendar{eventId,htmlLink},
    payment{currency,method,requestedMethod,payFullNow,depositPercent},
    addons{boatTickets,boatTicketsPrice},
    locale
  }`,
  { pid: paymentId }
)

    if (!orders?.length)
      return NextResponse.json({ ok: true, note: 'no-orders' })

    // 1) Actualizar estado a PAGADO en Sanity (orden publicada y borrador si existe)
    for (const ord of orders) {
      try {
        await serverClient.patch(ord._id).set({
          status: 'paid',
          'payment.status': 'paid',
          'payment.paidAt': payment.paidAt || new Date().toISOString(),
          'payment.method': payment.method || ord.payment?.method || undefined,
          'metadata.updatedAt': new Date().toISOString(),
        }).commit()
        console.log('[webhook] ✅ Orden actualizada a pagada en Sanity:', ord._id)

        const draftId = `drafts.${ord._id.replace('drafts.', '')}`
        const draftDoc = await serverClient.getDocument(draftId).catch(() => null)
        if (draftDoc) {
          await serverClient.patch(draftId).set({
            status: 'paid',
            'payment.status': 'paid',
            'payment.paidAt': payment.paidAt || new Date().toISOString(),
            'payment.method': payment.method || ord.payment?.method || undefined,
            'metadata.updatedAt': new Date().toISOString(),
          }).commit().catch(() => {})
        }
      } catch (patchErr) {
        console.error('[webhook] Error actualizando estado de la orden en Sanity:', patchErr)
      }
    }

    // Descontar cupos de eventos en Sanity
    try {
      await deductEventStock(orders)
    } catch (stockErr) {
      console.error('[mollie/webhook] Error descontando cupos de eventos:', stockErr)
    }

    // Calcular montos considerando todos los servicios
    let totalAmount = 0
    let paidAmount = 0
    
    for (const ord of orders) {
      for (const service of (ord.services || [])) {
        const total = Number(service?.totalPrice || 0)
        const pct = service?.depositPercent || ord.payment?.depositPercent || 
                   (service?.type === 'tour' ? 20 : service?.type === 'evento' ? 15 : 10)
        totalAmount += total
        paidAmount += total * pct / 100
      }
    }
    
    paidAmount = Number(paidAmount.toFixed(1))

    // Crear eventos de Calendar (uno por cada servicio de cada orden)
    for (const ord of orders) {
      const services = ord.services || []
      
      for (let idx = 0; idx < services.length; idx++) {
        const service = services[idx]
        
        // Calcular pago según depositPercent del servicio
        const total = Number(service?.totalPrice || 0)
        const pct = service?.depositPercent || ord.payment?.depositPercent || 
                   (service?.type === 'tour' ? 20 : service?.type === 'evento' ? 15 : 10)
        const servicePaidAmount = Number((total * pct / 100).toFixed(1))

        const payload = buildOrderEventPayload({
          service,
          payment: { ...ord.payment, paidAmount: servicePaidAmount, depositPercent: pct },
          contact: ord.contact,
          addons: ord.addons
        })
        
        try {
          const evt = await createCalendarEvent(payload, `${paymentId}:${ord._id}:${idx}`, true)
          if (evt?.id) {
            console.log('[webhook] event created', { 
              orderId: ord._id, 
              serviceIdx: idx, 
              eventId: evt.id,
              date: service.date,
              time: service.time
            })
            // Guardamos el link para el correo
            service.calendarLink = evt.htmlLink

            // Solo actualizamos el primero de la orden si hay varios
            if (idx === 0) {
              await serverClient.patch(ord._id).set({
                calendar: {
                  eventId: evt.id,
                  htmlLink: evt.htmlLink,
                  createdAt: new Date().toISOString()
                }
              }).commit().catch(e => console.error('[webhook] error committing calendar to sanity', e))
            }
          }
        } catch (err) {
          console.error('[webhook] calendar error', { 
            orderId: ord._id, 
            serviceIdx: idx, 
            error: err?.message || err 
          })
        }
      }
    }

    // ─── Correos ───────────────────────────────
    const lock = await acquireMailLock(paymentId)
    if (!lock) return NextResponse.json({ ok: true, skipped: true })

    const contact = orders.find(o => o.contact?.email)?.contact
    const locale = orders[0]?.locale || 'es' // 👈 Obtener el idioma de la primera orden
    
    console.log('🌍 [Webhook] Locale recuperado de la orden:', locale)
    console.log('📦 [Webhook] Primera orden completa:', JSON.stringify(orders[0], null, 2))
    
    // Ordenar servicios por fecha y hora (del más cercano al más lejano)
    const services = orders.flatMap(o => o.services || [])
      .sort((a, b) => {
        // Combinar fecha y hora para crear timestamp completo
        const dateTimeA = a.date && a.time 
          ? new Date(`${a.date}T${a.time}`).getTime()
          : a.date 
          ? new Date(a.date).getTime()
          : 0
        
        const dateTimeB = b.date && b.time 
          ? new Date(`${b.date}T${b.time}`).getTime()
          : b.date 
          ? new Date(b.date).getTime()
          : 0
        
        return dateTimeA - dateTimeB // Orden ascendente (más cercano primero)
      })
      
      console.log({
          mollieId: paymentId,
          amount: paidAmount,
          currency: 'EUR',
          contact,
          services,
          locale, // 👈 Log del idioma
        })

    const adminHtml = renderAdminNewServicesEmailMulti({
  mollieId: paymentId,
  amount: paidAmount,
  currency: 'EUR',
  method: orders[0]?.payment?.method,
  requestedMethod: orders[0]?.payment?.requestedMethod,
  contact,
  services,
  addons: orders[0]?.addons,
  locale, // 👈 Pasar el idioma al email del admin
})
    const clientHtml = contact
      ? renderClientThanksEmailMulti({
          mollieId: paymentId,
          amount: paidAmount,
          currency: 'EUR',
          contact,
          services,
          addons: orders[0]?.addons,
          locale, // 👈 Pasar el idioma al email del cliente
        })
      : null
      
    await sendMail({
      to: ['redeservieuropa@gmail.com'],
      bcc: 'info@redeservieuropa.com',
      subject: 'Nuevos servicios confirmados',
      html: adminHtml,
      from: 'Reservas Redeservi Europa <reservas@redeservieuropa.com>',
    })

    if (contact?.email && clientHtml) {
      await sendMail({
        to: contact.email,
        subject: '¡Gracias por tu pago!',
        html: clientHtml,
        from: 'Reservas Redeservi Europa <reservas@redeservieuropa.com>',
      })
    }

    if (contact?.phone) {
      // Build a rich SMS with service details (first 2 services to avoid length issues)
      const smsServices = services.slice(0, 2).map(s => {
        const date = s.date || ''
        const pickup = s.pickupAddress ? s.pickupAddress.split(',')[0] : ''
        return date ? `${date}${pickup ? ` | ${pickup}` : ''}` : s.title || ''
      }).filter(Boolean).join(' / ')
      
      let smsMessage = `¡Hola${contact.name ? ' ' + contact.name : ''}! Tu reserva en Redeservi Europa ha sido confirmada. ${smsServices ? `Servicio: ${smsServices}. ` : ''}¿Preguntas? Escríbenos en nuestra web.`
      if (locale === 'en') smsMessage = `Hello${contact.name ? ' ' + contact.name : ''}! Your Redeservi Europa booking is confirmed. ${smsServices ? `Service: ${smsServices}. ` : ''}Questions? Contact us on our website.`
      if (locale === 'fr') smsMessage = `Bonjour${contact.name ? ' ' + contact.name : ''} ! Votre réservation Redeservi Europa est confirmée. ${smsServices ? `Service : ${smsServices}. ` : ''}Questions ? Contactez-nous sur notre site.`
      if (locale === 'de') smsMessage = `Hallo${contact.name ? ' ' + contact.name : ''}! Ihre Redeservi Europa-Reservierung ist bestätigt. ${smsServices ? `Service: ${smsServices}. ` : ''}Fragen? Kontaktieren Sie uns auf unserer Website.`

      await sendSms(contact.phone, smsMessage.slice(0, 160)).catch(err => {
        console.error('[webhook] error sending sms to client', err);
      });
    }

    // Notificación por SMS al administrador
    const adminPhone = '+33778706325';
    const totalServicesCount = services.length;
    const firstServiceDate = services[0]?.date || 'Pendiente';
    const totalAmountStr = totalAmount > 0 ? ` | Total: ${totalAmount.toFixed(0)}€ (Depósito: ${paidAmount.toFixed(0)}€)` : '';
    const adminUrl = 'https://redeservieuropa.com/admin';
    
    let addonsText = '';
    const boatTickets = orders[0]?.addons?.boatTickets;
    if (boatTickets && boatTickets > 0) {
      addonsText = ` + (${boatTickets} boletas barco)`;
    }

    const adminSmsMessage = `Nueva Reserva! Cliente: ${contact?.name || 'Desconocido'}. ${totalServicesCount > 1 ? `${totalServicesCount} servicios. ` : ''}Fecha: ${firstServiceDate}${addonsText}${totalAmountStr}. Ver: ${adminUrl}`.slice(0, 160);
    await sendSms(adminPhone, adminSmsMessage).catch(err => {
      console.error('[webhook] error sending sms to admin', err);
    });

    await markMailSent(paymentId)

    return NextResponse.json({ ok: true, totalAmount, paidAmount })
  } catch (e: any) {
    console.error('[Mollie webhook error]', e)
    return NextResponse.json({ ok: false, error: e?.message || 'Error' }, { status: 500 })
  }
}
