// Construcción del mensaje de WhatsApp de /reservas y su lectura en /reservas/agenda.
// Cada línea de dato empieza por un emoji fijo (igual en los 3 idiomas), así la
// página de agenda puede leer el mensaje sea cual sea el idioma del cliente.

import { LANGUAGE_OPTIONS, TEXTS, WHATSAPP_NUMBER, type ReservasLocale, type SeatType } from "./texts"

export const KEYS = {
  language: "🌍",
  date: "📅",
  time: "🕐",
  name: "👤",
  email: "✉️",
  phone: "📞",
  pickup: "📍",
  destination: "🏁",
  passengers: "👥",
  children: "👶",
  luggage: "🧳",
  notes: "📝",
} as const

export interface PlaceValue {
  /** Texto visible (lugar fijo o dirección). */
  label: string
  /** Código postal; vacío para lugares fijos (aeropuertos, parques…). */
  postcode: string
}

export interface ReservaRequest {
  locale: ReservasLocale
  date: string // YYYY-MM-DD
  time: string // HH:MM
  fullName: string
  email: string
  phone: string // con +indicativo
  pickup: PlaceValue
  destination: PlaceValue
  passengers: number
  children: { age: number; seat: SeatType }[]
  luggage23: number
  luggage10: number
  backpacks: number
  notes: string
}

function formatDate(iso: string) {
  const [y, m, d] = iso.split("-")
  return `${d}/${m}/${y}`
}

function formatPlace(p: PlaceValue, cpLabel: string) {
  if (!p.postcode || p.label.includes(p.postcode)) return p.label
  return `${p.label} (${cpLabel} ${p.postcode})`
}

/** Mensaje organizado, en el idioma elegido por el cliente. */
export function buildWhatsAppMessage(r: ReservaRequest): string {
  const t = TEXTS[r.locale]
  const m = t.msg
  const lang = LANGUAGE_OPTIONS.find((l) => l.code === r.locale)!
  const line = (key: string, label: string, value: string | number) => `${key} *${label}:* ${value}`

  const lines: string[] = [
    `🚐 *${m.title}*`,
    "",
    line(KEYS.language, m.language, `${lang.flag} ${lang.name}`),
    line(KEYS.date, m.date, formatDate(r.date)),
    line(KEYS.time, m.time, r.time),
    "",
    line(KEYS.name, m.name, r.fullName.trim()),
    line(KEYS.email, m.email, r.email.trim()),
    line(KEYS.phone, m.phone, r.phone),
    "",
    line(KEYS.pickup, m.pickup, formatPlace(r.pickup, m.cp)),
    line(KEYS.destination, m.destination, formatPlace(r.destination, m.cp)),
    "",
    line(KEYS.passengers, m.passengers, r.passengers),
    line(KEYS.children, m.children, r.children.length || m.none),
  ]
  r.children.forEach((c, i) => {
    lines.push(`   • ${t.child} ${i + 1}: ${t.years(c.age)} – ${t.seatOptions[c.seat]}`)
  })

  const luggage = [
    r.luggage23 ? `${t.luggage23} × ${r.luggage23}` : "",
    r.luggage10 ? `${t.luggage10} × ${r.luggage10}` : "",
    r.backpacks ? `${t.backpacks} × ${r.backpacks}` : "",
  ].filter(Boolean)
  lines.push(line(KEYS.luggage, m.luggage, luggage.length ? luggage.join(" · ") : m.none))

  if (r.notes.trim()) {
    lines.push("", line(KEYS.notes, m.notes, r.notes.trim().replace(/\s*\n\s*/g, " / ")))
  }

  lines.push("", m.footer)
  return lines.join("\n")
}

export function buildWhatsAppUrl(message: string): string {
  return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`
}

// ---------------------------------------------------------------------------
// Lectura del mensaje (página de agenda del administrador)
// ---------------------------------------------------------------------------

export interface ParsedRequest {
  date?: string // YYYY-MM-DD
  time?: string // HH:MM
  name?: string
  email?: string
  phone?: string
  pickup?: string
  destination?: string
  passengers?: string
  children?: string
  childrenDetail: string[]
  luggage?: string
  notes?: string
  language?: string
}

/** Lee el mensaje que generó el formulario (en cualquiera de los 3 idiomas). */
export function parseWhatsAppMessage(text: string): ParsedRequest {
  const out: ParsedRequest = { childrenDetail: [] }
  const valueOf = (rest: string) =>
    rest
      .replace(/^[^:]*:\s*/, "") // quita "*Etiqueta:*"
      .replace(/^\*\s*/, "")
      .trim()

  for (const raw of text.split(/\r?\n/)) {
    const l = raw.trim()
    if (!l) continue
    if (l.startsWith("•")) {
      out.childrenDetail.push(l.replace(/^•\s*/, ""))
      continue
    }
    for (const [field, emoji] of Object.entries(KEYS)) {
      if (!l.startsWith(emoji)) continue
      const v = valueOf(l.slice(emoji.length))
      if (field === "date") {
        const m = v.match(/(\d{1,2})\/(\d{1,2})\/(\d{4})/)
        if (m) out.date = `${m[3]}-${m[2].padStart(2, "0")}-${m[1].padStart(2, "0")}`
      } else if (field === "time") {
        const m = v.match(/(\d{1,2}):(\d{2})/)
        if (m) out.time = `${m[1].padStart(2, "0")}:${m[2]}`
      } else {
        ;(out as any)[field] = v
      }
      break
    }
  }
  return out
}

/** Enlace de Google Calendar con el evento ya rellenado (1 hora, Europe/Paris). */
export function buildGoogleCalendarUrl(opts: {
  calendarEmail: string
  title: string
  date: string // YYYY-MM-DD
  time: string // HH:MM
  details: string
  location: string
}): string {
  const [y, mo, d] = opts.date.split("-").map(Number)
  const [h, mi] = opts.time.split(":").map(Number)
  // Hora local de París sin zona: Google la interpreta con ctz=Europe/Paris.
  const start = new Date(Date.UTC(y, mo - 1, d, h, mi))
  const end = new Date(start.getTime() + 60 * 60 * 1000)
  const fmt = (dt: Date) =>
    `${dt.getUTCFullYear()}${String(dt.getUTCMonth() + 1).padStart(2, "0")}${String(dt.getUTCDate()).padStart(2, "0")}` +
    `T${String(dt.getUTCHours()).padStart(2, "0")}${String(dt.getUTCMinutes()).padStart(2, "0")}00`
  const params = new URLSearchParams({
    action: "TEMPLATE",
    text: opts.title,
    dates: `${fmt(start)}/${fmt(end)}`,
    ctz: "Europe/Paris",
    details: opts.details,
    location: opts.location,
    authuser: opts.calendarEmail,
  })
  return `https://calendar.google.com/calendar/render?${params.toString()}`
}
