"use client"

// Página interna del administrador (no enlazada ni indexada).
// Flujo: el cliente envía la solicitud por WhatsApp → el administrador acuerda el precio y
// cobra el anticipo → pega aquí el mensaje, escribe el precio y pulsa «AGENDA EL SERVICIO».
// Se abre Google Calendar (cuenta redeservieuropa@gmail.com) con el evento ya rellenado:
// 1 hora, zona Europe/Paris. Google Calendar permite varios eventos a la misma hora.

import { useMemo, useState } from "react"
import { CalendarPlus, ClipboardPaste } from "lucide-react"
import { cn } from "@/lib/utils"
import { buildGoogleCalendarUrl, parseWhatsAppMessage } from "../message"

const CALENDAR_EMAIL = "redeservieuropa@gmail.com"

export function AgendaClient() {
  const [raw, setRaw] = useState("")
  const [price, setPrice] = useState("")
  const [deposit, setDeposit] = useState("")
  const [depositPaid, setDepositPaid] = useState(false)
  const [adminNotes, setAdminNotes] = useState("")
  const [tried, setTried] = useState(false)

  const parsed = useMemo(() => parseWhatsAppMessage(raw), [raw])
  const [date, setDate] = useState("")
  const [time, setTime] = useState("")
  const effDate = date || parsed.date || ""
  const effTime = time || parsed.time || ""

  const problems: string[] = []
  if (!raw.trim()) problems.push("Pega el mensaje de WhatsApp de la solicitud.")
  if (!effDate) problems.push("Falta la fecha del servicio.")
  if (!effTime) problems.push("Falta la hora del servicio.")
  if (!price.trim()) problems.push("Escribe el precio acordado.")
  if (!depositPaid) problems.push("Solo se agendan servicios con el anticipo pagado: marca la casilla.")

  const pasteFromClipboard = async () => {
    try {
      setRaw(await navigator.clipboard.readText())
    } catch {
      /* el navegador no da permiso: se pega a mano */
    }
  }

  const agendar = () => {
    setTried(true)
    if (problems.length) return
    const pax = parsed.passengers ? ` (${parsed.passengers} pax)` : ""
    const title = `🚐 ${parsed.pickup || "?"} → ${parsed.destination || "?"} · ${parsed.name || "Cliente"}${pax}`
    const details = [
      "✅ SERVICIO CONFIRMADO – ANTICIPO PAGADO",
      `💶 Precio acordado: ${price.trim()} €`,
      deposit.trim() ? `💳 Anticipo recibido: ${deposit.trim()} €` : "",
      "",
      `👤 Cliente: ${parsed.name || "-"}`,
      `📞 Teléfono: ${parsed.phone || "-"}`,
      `✉️ Correo: ${parsed.email || "-"}`,
      parsed.language ? `🌍 Idioma: ${parsed.language}` : "",
      "",
      `📍 Recogida: ${parsed.pickup || "-"}`,
      `🏁 Destino: ${parsed.destination || "-"}`,
      `👥 Pasajeros: ${parsed.passengers || "-"}`,
      `👶 Niños: ${parsed.children || "-"}`,
      ...parsed.childrenDetail.map((c) => `   • ${c}`),
      `🧳 Equipaje: ${parsed.luggage || "-"}`,
      parsed.notes ? `📝 Observaciones: ${parsed.notes}` : "",
      adminNotes.trim() ? `🗒️ Notas internas: ${adminNotes.trim()}` : "",
    ]
      .filter((l, i, arr) => l !== "" || (i > 0 && arr[i - 1] !== ""))
      .join("\n")

    const url = buildGoogleCalendarUrl({
      calendarEmail: CALENDAR_EMAIL,
      title,
      date: effDate,
      time: effTime,
      details,
      location: parsed.pickup || "",
    })
    window.open(url, "_blank", "noopener,noreferrer")
  }

  const row = (label: string, value?: string) => (
    <div className="flex gap-2 text-sm">
      <span className="w-28 shrink-0 font-semibold text-gray-500">{label}</span>
      <span className={cn("text-gray-900", !value && "text-red-600")}>{value || "—"}</span>
    </div>
  )

  return (
    <main className="min-h-screen bg-[#fdfbf2] px-4 py-10">
      <div className="mx-auto max-w-2xl space-y-6">
        <header>
          <h1 className="text-2xl text-[#4A0E0E] sm:text-3xl"><span className="font-bold">📆 Agendar servicio confirmado</span></h1>
          <p className="mt-1 text-sm text-gray-600">
            Pega la solicitud de WhatsApp, añade el precio acordado y pulsa «AGENDA EL SERVICIO». Se abrirá Google
            Calendar de <strong>{CALENDAR_EMAIL}</strong> con el evento listo (1 hora, hora de París): solo tienes que
            pulsar «Guardar».
          </p>
        </header>

        <section className="space-y-2 rounded-2xl bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <label htmlFor="raw" className="font-bold text-gray-800">
              1. Mensaje de WhatsApp
            </label>
            <button
              type="button"
              onClick={pasteFromClipboard}
              className="inline-flex items-center gap-1 rounded-lg border px-3 py-1.5 text-sm hover:bg-gray-50"
            >
              <ClipboardPaste className="h-4 w-4" /> Pegar
            </button>
          </div>
          <textarea
            id="raw"
            rows={8}
            value={raw}
            onChange={(e) => setRaw(e.target.value)}
            placeholder="🚐 NUEVA SOLICITUD DE RESERVA – REDESERVI PARIS…"
            className="w-full rounded-xl border p-3 font-mono text-sm outline-none focus:border-[#4A0E0E]"
          />
        </section>

        {raw.trim() && (
          <section className="space-y-1.5 rounded-2xl bg-white p-5 shadow-sm">
            <h2 className="mb-2 text-gray-800"><span className="font-bold">Datos leídos</span></h2>
            {row("Cliente", parsed.name)}
            {row("Teléfono", parsed.phone)}
            {row("Correo", parsed.email)}
            {row("Recogida", parsed.pickup)}
            {row("Destino", parsed.destination)}
            {row("Pasajeros", parsed.passengers)}
            {row("Niños", [parsed.children, ...parsed.childrenDetail].filter(Boolean).join(" · "))}
            {row("Equipaje", parsed.luggage)}
            {parsed.notes && row("Observaciones", parsed.notes)}
          </section>
        )}

        <section className="grid gap-4 rounded-2xl bg-white p-5 shadow-sm sm:grid-cols-2">
          <label className="space-y-1 text-sm font-bold text-gray-800">
            Fecha
            <input
              type="date"
              value={effDate}
              onChange={(e) => setDate(e.target.value)}
              className="h-11 w-full rounded-xl border px-3 font-normal"
            />
          </label>
          <label className="space-y-1 text-sm font-bold text-gray-800">
            Hora (París)
            <input
              type="time"
              value={effTime}
              onChange={(e) => setTime(e.target.value)}
              className="h-11 w-full rounded-xl border px-3 font-normal"
            />
          </label>
          <label className="space-y-1 text-sm font-bold text-gray-800">
            2. Precio acordado (€) *
            <input
              inputMode="decimal"
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              placeholder="90"
              className="h-11 w-full rounded-xl border px-3 font-normal"
            />
          </label>
          <label className="space-y-1 text-sm font-bold text-gray-800">
            Anticipo recibido (€)
            <input
              inputMode="decimal"
              value={deposit}
              onChange={(e) => setDeposit(e.target.value)}
              placeholder="18"
              className="h-11 w-full rounded-xl border px-3 font-normal"
            />
          </label>
          <label className="space-y-1 text-sm font-bold text-gray-800 sm:col-span-2">
            Notas internas (opcional)
            <input
              value={adminNotes}
              onChange={(e) => setAdminNotes(e.target.value)}
              placeholder="Conductor, vehículo, nº de vuelo…"
              className="h-11 w-full rounded-xl border px-3 font-normal"
            />
          </label>
          <label className="flex items-center gap-2 text-sm font-bold text-gray-800 sm:col-span-2">
            <input
              type="checkbox"
              checked={depositPaid}
              onChange={(e) => setDepositPaid(e.target.checked)}
              className="h-5 w-5 accent-[#4A0E0E]"
            />
            3. ✅ He verificado que el anticipo está pagado
          </label>
        </section>

        {tried && problems.length > 0 && (
          <ul role="alert" className="list-disc space-y-1 rounded-xl bg-red-50 py-3 pl-8 pr-4 text-sm text-red-700">
            {problems.map((p) => (
              <li key={p}>{p}</li>
            ))}
          </ul>
        )}

        <button
          type="button"
          onClick={agendar}
          className="flex h-14 w-full items-center justify-center gap-2 rounded-2xl bg-[#4A0E0E] text-lg font-bold tracking-wide text-white shadow-lg transition hover:bg-[#5c1414]"
        >
          <CalendarPlus className="h-6 w-6" /> AGENDA EL SERVICIO
        </button>
      </div>
    </main>
  )
}
