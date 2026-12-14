import { NextResponse } from 'next/server'
import crypto from 'node:crypto'
import { serverClient } from '@/sanity/lib/server-client'
import { sendMail } from '@/lib/mailer'
import { buildWhatsAppMessage, type ReservaRequest } from '@/app/reservas/message'
import { TEXTS, type ReservasLocale, type SeatType } from '@/app/reservas/texts'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

// Solicitudes del formulario público /reservas:
// 1) se guardan en Sanity (tipo "bookingRequest")
// 2) se avisa por correo a REDESERVI
// El cliente ya ha abierto WhatsApp antes de esta llamada, así que un fallo aquí no bloquea su solicitud.

const NOTIFY_TO = 'redeservieuropa@gmail.com'
const FROM = 'Reservas Redeservi Europa <reservas@redeservieuropa.com>'

const str = (v: unknown, max = 300) => (typeof v === 'string' ? v.trim().slice(0, max) : '')
const int = (v: unknown, min: number, max: number) => {
  const n = Math.round(Number(v))
  return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : min
}
const esc = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!)

// Límite simple por IP (por instancia) para frenar envíos masivos
const hits = new Map<string, number[]>()
function rateLimited(ip: string) {
  const now = Date.now()
  const recent = (hits.get(ip) || []).filter((t) => now - t < 10 * 60 * 1000)
  recent.push(now)
  hits.set(ip, recent)
  return recent.length > 8
}

function parse(body: any): ReservaRequest | string {
  const locale = (['es', 'fr', 'en'].includes(body?.locale) ? body.locale : 'es') as ReservasLocale
  const date = str(body?.date, 10)
  const time = str(body?.time, 5)
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return 'date'
  if (!/^\d{2}:\d{2}$/.test(time)) return 'time'
  const fullName = str(body?.fullName, 120)
  const email = str(body?.email, 160)
  const phone = str(body?.phone, 25)
  if (fullName.length < 3) return 'fullName'
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return 'email'
  if (!/^\+\d{8,15}$/.test(phone)) return 'phone'
  const pickup = { label: str(body?.pickup?.label, 250), postcode: str(body?.pickup?.postcode, 10) }
  const destination = { label: str(body?.destination?.label, 250), postcode: str(body?.destination?.postcode, 10) }
  if (!pickup.label) return 'pickup'
  if (!destination.label) return 'destination'
  const passengers = int(body?.passengers, 1, 8)
  const children = (Array.isArray(body?.children) ? body.children : []).slice(0, passengers - 1).map((c: any) => ({
    age: int(c?.age, 0, 8),
    seat: (['seat', 'booster', 'none'].includes(c?.seat) ? c.seat : 'seat') as SeatType,
  }))
  return {
    locale,
    date,
    time,
    fullName,
    email,
    phone,
    pickup,
    destination,
    passengers,
    children,
    luggage23: int(body?.luggage23, 0, 10),
    luggage10: int(body?.luggage10, 0, 10),
    backpacks: int(body?.backpacks, 0, 10),
    notes: str(body?.notes, 600),
  }
}

function renderEmail(r: ReservaRequest, studioUrl: string) {
  const t = TEXTS.es
  const d = r.date.split('-').reverse().join('/')
  const place = (p: { label: string; postcode: string }) =>
    esc(p.postcode && !p.label.includes(p.postcode) ? `${p.label} (CP ${p.postcode})` : p.label)
  const rows: [string, string][] = [
    ['📅 Fecha', `${d} · ${esc(r.time)} (hora de París)`],
    ['👤 Cliente', esc(r.fullName)],
    ['📞 Teléfono', `<a href="https://wa.me/${r.phone.replace(/\D/g, '')}">${esc(r.phone)}</a>`],
    ['✉️ Correo', `<a href="mailto:${esc(r.email)}">${esc(r.email)}</a>`],
    ['🌍 Idioma', { es: 'Español', fr: 'Français', en: 'English' }[r.locale]],
    ['📍 Recogida', place(r.pickup)],
    ['🏁 Destino', place(r.destination)],
    ['👥 Pasajeros', String(r.passengers)],
    [
      '👶 Niños',
      r.children.length
        ? r.children.map((c, i) => `Niño ${i + 1}: ${t.years(c.age)} – ${t.seatOptions[c.seat]}`).join('<br>')
        : 'Ninguno',
    ],
    ['🧳 Equipaje', `23 kg: ${r.luggage23} · 10 kg: ${r.luggage10} · Mochilas: ${r.backpacks}`],
    ['📝 Observaciones', r.notes ? esc(r.notes).replace(/\n/g, '<br>') : '—'],
  ]
  return `<!doctype html><html><body style="margin:0;background:#f6f3ea;font-family:Arial,Helvetica,sans-serif;color:#1f2937">
  <div style="max-width:600px;margin:0 auto;padding:24px">
    <div style="background:#4A0E0E;color:#fff;border-radius:16px 16px 0 0;padding:20px 24px">
      <div style="font-size:13px;letter-spacing:1px;text-transform:uppercase;opacity:.8">REDESERVI PARIS · /reservas</div>
      <div style="font-size:22px;font-weight:bold;margin-top:4px">🚐 Nueva solicitud de reserva</div>
    </div>
    <div style="background:#fff;border-radius:0 0 16px 16px;padding:8px 24px 24px">
      <table style="width:100%;border-collapse:collapse;font-size:15px">
        ${rows
          .map(
            ([k, v]) =>
              `<tr><td style="padding:10px 8px 10px 0;border-bottom:1px solid #eee;font-weight:bold;white-space:nowrap;vertical-align:top">${k}</td><td style="padding:10px 0;border-bottom:1px solid #eee">${v}</td></tr>`,
          )
          .join('')}
      </table>
      <p style="margin:20px 0 0;font-size:14px;color:#6b7280">El cliente también ha abierto WhatsApp con esta solicitud. Pasos: enviar precio → enviar enlace del anticipo → confirmar → agendar.</p>
      <p style="margin:16px 0 0">
        <a href="${studioUrl}" style="display:inline-block;background:#4A0E0E;color:#fff;text-decoration:none;padding:12px 18px;border-radius:10px;font-weight:bold">Ver en Sanity</a>
        <a href="https://www.redeservieuropa.com/reservas/agenda" style="display:inline-block;margin-left:8px;color:#4A0E0E;font-weight:bold">Agendar servicio →</a>
      </p>
    </div>
  </div></body></html>`
}

export async function POST(req: Request) {
  let body: any
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ ok: false, error: 'invalid-json' }, { status: 400 })
  }

  // Campo trampa: los humanos no lo ven, los bots lo rellenan
  if (body?.website) return NextResponse.json({ ok: true })

  const ip = (req.headers.get('x-forwarded-for') || '').split(',')[0].trim() || 'unknown'
  if (rateLimited(ip)) return NextResponse.json({ ok: false, error: 'too-many' }, { status: 429 })

  const parsed = parse(body)
  if (typeof parsed === 'string') return NextResponse.json({ ok: false, error: `invalid-${parsed}` }, { status: 400 })
  const r = parsed
  const whatsappMessage = buildWhatsAppMessage(r)

  // 1) Guardar en Sanity
  let saved = false
  let docId = ''
  try {
    const doc = await serverClient.create({
      // El punto en el _id deja el documento en una "ruta" de Sanity que solo se puede leer con
      // autenticación, aunque el dataset sea público: los datos personales no quedan expuestos.
      _id: `reservas.${crypto.randomUUID()}`,
      _type: 'bookingRequest',
      status: 'nueva',
      createdAt: new Date().toISOString(),
      locale: r.locale,
      serviceDate: r.date,
      serviceTime: r.time,
      fullName: r.fullName,
      email: r.email,
      phone: r.phone,
      pickup: r.pickup.label,
      pickupPostcode: r.pickup.postcode,
      destination: r.destination.label,
      destinationPostcode: r.destination.postcode,
      passengers: r.passengers,
      children: r.children.map((c, i) => ({ _key: `c${i}`, _type: 'child', age: c.age, seat: c.seat })),
      luggage23: r.luggage23,
      luggage10: r.luggage10,
      backpacks: r.backpacks,
      notes: r.notes,
      whatsappMessage,
    })
    saved = true
    docId = doc._id
  } catch (e: any) {
    console.error('[api/reservas] Error guardando en Sanity:', e?.message || e)
  }

  // 2) Avisar por correo
  let emailed = false
  try {
    const studioUrl = docId
      ? `https://www.redeservieuropa.com/admin/structure/bookingRequests;${docId}`
      : 'https://www.redeservieuropa.com/admin/structure/bookingRequests'
    const d = r.date.split('-').reverse().join('/')
    await sendMail({
      to: NOTIFY_TO,
      subject: `🚐 Nueva solicitud: ${r.pickup.label} → ${r.destination.label} · ${d} ${r.time} · ${r.fullName}`,
      html: renderEmail(r, studioUrl),
      text: whatsappMessage.replace(/\*/g, ''),
      replyTo: r.email,
      from: FROM,
    })
    emailed = true
  } catch (e: any) {
    console.error('[api/reservas] Error enviando correo:', e?.message || e)
  }

  return NextResponse.json({ ok: saved || emailed, saved, emailed }, { status: saved || emailed ? 200 : 502 })
}
