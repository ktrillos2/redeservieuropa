"use client"

import { useMemo, useState } from "react"
import Link from "next/link"
import PhoneInput from "react-phone-input-2"
import "react-phone-input-2/lib/style.css"
import phoneEs from "react-phone-input-2/lang/es.json"
import phoneFr from "react-phone-input-2/lang/fr.json"
import { format } from "date-fns"
import { es as dfEs, fr as dfFr, enGB as dfEn } from "date-fns/locale"
import { CalendarDays, CheckCircle2, Info, Minus, Plus, ShieldCheck } from "lucide-react"

import { useTranslation } from "@/contexts/i18n-context"
import { Calendar } from "@/components/ui/calendar"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Checkbox } from "@/components/ui/checkbox"
import { cn } from "@/lib/utils"

import {
  LANGUAGE_OPTIONS,
  MAX_CHILD_AGE,
  MAX_LUGGAGE,
  MAX_PASSENGERS,
  PICKUP_NEEDS_ADDRESS,
  PICKUP_OPTIONS,
  TEXTS,
  type PickupId,
  type ReservasLocale,
  type SeatType,
} from "./texts"
import { AddressAutocomplete, EMPTY_ADDRESS, type AddressValue } from "./address-autocomplete"
import { buildWhatsAppMessage, buildWhatsAppUrl, type ReservaRequest } from "./message"

const DATE_LOCALES = { es: dfEs, fr: dfFr, en: dfEn }
const HOURS = Array.from({ length: 24 }, (_, i) => String(i).padStart(2, "0"))
const MINUTES = Array.from({ length: 12 }, (_, i) => String(i * 5).padStart(2, "0"))
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/
const POSTCODE_RE = /^\d{5}$/

type ChildRow = { age: string; seat: SeatType }
type Errors = Partial<Record<string, string>>

/** "YYYY-MM-DD HH:MM" de ahora mismo en París. */
function nowInParis() {
  return new Date().toLocaleString("sv-SE", { timeZone: "Europe/Paris" }).slice(0, 16)
}

function toIsoDate(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`
}

// ---------------------------------------------------------------------------
// Piezas de UI
// ---------------------------------------------------------------------------

function Section({ emoji, title, children }: { emoji: string; title: string; children: React.ReactNode }) {
  return (
    <section className="space-y-4 border-t border-[#4A0E0E]/10 pt-6 first:border-t-0 first:pt-0">
      <h2 className="flex items-center gap-2 text-lg text-[#4A0E0E] sm:text-xl">
        <span aria-hidden className="text-xl">{emoji}</span>
        {/* El CSS global fuerza peso 400 en h1-h6; el span lleva la negrita */}
        <span className="font-bold">{title}</span>
      </h2>
      {children}
    </section>
  )
}

function Field({
  label,
  htmlFor,
  error,
  required,
  children,
  className,
}: {
  label: string
  htmlFor?: string
  error?: string
  required?: boolean
  children: React.ReactNode
  className?: string
}) {
  return (
    <div className={cn("space-y-1.5", className)} data-error={error ? "true" : undefined}>
      <label htmlFor={htmlFor} className={cn("block text-sm font-bold text-gray-800", error && "text-destructive")}>
        {label}
        {required && <span className="text-destructive"> *</span>}
      </label>
      {children}
      {error && <p className="text-xs font-medium text-destructive">{error}</p>}
    </div>
  )
}

const inputClass = (invalid?: boolean) =>
  cn(
    "h-12 w-full rounded-xl border bg-white px-3 text-base outline-none transition-shadow",
    "focus:border-[#4A0E0E] focus:ring-2 focus:ring-[#4A0E0E]/20",
    invalid ? "border-destructive" : "border-[#4A0E0E]/15",
  )

const triggerClass = (invalid?: boolean) =>
  cn(
    "!h-12 w-full rounded-xl bg-white px-3 text-base",
    invalid ? "border-destructive" : "border-[#4A0E0E]/15",
  )

function Counter({ label, value, onChange, max }: { label: string; value: number; onChange: (n: number) => void; max: number }) {
  return (
    <div className="flex items-center justify-between rounded-xl border border-[#4A0E0E]/15 bg-white px-3 py-2">
      <span className="text-sm font-bold text-gray-800">{label}</span>
      <div className="flex items-center gap-3">
        <button
          type="button"
          aria-label={`${label} -1`}
          onClick={() => onChange(Math.max(0, value - 1))}
          disabled={value <= 0}
          className="flex h-9 w-9 items-center justify-center rounded-full border border-[#4A0E0E]/20 text-[#4A0E0E] transition hover:bg-[#4A0E0E]/5 disabled:opacity-30"
        >
          <Minus className="h-4 w-4" />
        </button>
        <span className="w-6 text-center text-lg font-bold tabular-nums" aria-live="polite">
          {value}
        </span>
        <button
          type="button"
          aria-label={`${label} +1`}
          onClick={() => onChange(Math.min(max, value + 1))}
          disabled={value >= max}
          className="flex h-9 w-9 items-center justify-center rounded-full border border-[#4A0E0E]/20 text-[#4A0E0E] transition hover:bg-[#4A0E0E]/5 disabled:opacity-30"
        >
          <Plus className="h-4 w-4" />
        </button>
      </div>
    </div>
  )
}

// ---------------------------------------------------------------------------
// Formulario
// ---------------------------------------------------------------------------

export function ReservasForm() {
  const { locale: siteLocale, setLocale } = useTranslation()
  const locale: ReservasLocale = (["es", "fr", "en"] as const).includes(siteLocale as ReservasLocale)
    ? (siteLocale as ReservasLocale)
    : "es"
  const t = TEXTS[locale]

  const [date, setDate] = useState<Date | undefined>()
  const [dateOpen, setDateOpen] = useState(false)
  const [hour, setHour] = useState("")
  const [minute, setMinute] = useState("")
  const [fullName, setFullName] = useState("")
  const [email, setEmail] = useState("")
  const [phone, setPhone] = useState("")
  const [phoneDialLen, setPhoneDialLen] = useState(2)
  const [pickup, setPickup] = useState<PickupId | "">("")
  const [pickupAddress, setPickupAddress] = useState<AddressValue>(EMPTY_ADDRESS)
  const [destination, setDestination] = useState<AddressValue>(EMPTY_ADDRESS)
  const [passengers, setPassengers] = useState("1")
  const [childrenCount, setChildrenCount] = useState("0")
  const [children, setChildren] = useState<ChildRow[]>([])
  const [luggage23, setLuggage23] = useState(0)
  const [luggage10, setLuggage10] = useState(0)
  const [backpacks, setBackpacks] = useState(0)
  const [notes, setNotes] = useState("")
  const [privacy, setPrivacy] = useState(false)
  const [errors, setErrors] = useState<Errors>({})
  const [sent, setSent] = useState(false)
  const [honeypot, setHoneypot] = useState("")

  const pax = Number(passengers)
  const maxChildren = Math.max(0, pax - 1) // al menos un adulto
  const needsPickupAddress = pickup !== "" && PICKUP_NEEDS_ADDRESS.includes(pickup)

  const places = useMemo(
    () =>
      PICKUP_OPTIONS.filter((p) => !PICKUP_NEEDS_ADDRESS.includes(p.id)).map((p) => ({
        id: p.id,
        emoji: p.emoji,
        label: p.label[locale],
      })),
    [locale],
  )

  const acTexts = {
    suggestedPlaces: t.suggestedPlaces,
    suggestedAddresses: t.suggestedAddresses,
    searching: t.searching,
    noResults: t.noResults,
  }

  const clearError = (key: string) => setErrors((e) => (e[key] ? { ...e, [key]: undefined } : e))

  const updateChildrenCount = (value: string) => {
    const n = Number(value)
    setChildrenCount(value)
    setChildren((prev) => Array.from({ length: n }, (_, i) => prev[i] || { age: "", seat: "seat" as SeatType }))
  }

  const updatePassengers = (value: string) => {
    setPassengers(value)
    const max = Math.max(0, Number(value) - 1)
    if (Number(childrenCount) > max) updateChildrenCount(String(max))
  }

  const validate = (): Errors => {
    const e: Errors = {}
    if (!date) e.date = t.errors.date
    if (!hour || !minute) e.time = t.errors.time
    if (date && hour && minute && `${toIsoDate(date)} ${hour}:${minute}` <= nowInParis()) e.date = t.errors.datePast
    if (fullName.trim().length < 3 || !fullName.trim().includes(" ")) e.fullName = t.errors.fullName
    if (!EMAIL_RE.test(email.trim())) e.email = t.errors.email
    if (phone.replace(/\D/g, "").length < phoneDialLen + 6) e.phone = t.errors.phone
    if (!pickup) e.pickup = t.errors.pickup
    if (needsPickupAddress) {
      if (pickupAddress.label.trim().length < 5) e.pickupAddress = t.errors.pickupAddress
      if (!POSTCODE_RE.test(pickupAddress.postcode.trim())) e.pickupPostcode = t.errors.postcode
    }
    if (destination.label.trim().length < 3) e.destination = t.errors.destination
    else if (!destination.isPlace && !POSTCODE_RE.test(destination.postcode.trim()))
      e.destinationPostcode = t.errors.postcode
    children.forEach((c, i) => {
      if (c.age === "") e[`child${i}`] = t.errors.childAge
    })
    if (!privacy) e.privacy = t.errors.privacy
    return e
  }

  const onSubmit = (ev: React.FormEvent) => {
    ev.preventDefault()
    const e = validate()
    setErrors(e)
    if (Object.values(e).some(Boolean)) {
      setSent(false)
      requestAnimationFrame(() => {
        document.querySelector('[data-error="true"]')?.scrollIntoView({ behavior: "smooth", block: "center" })
      })
      return
    }

    const pickupOption = PICKUP_OPTIONS.find((p) => p.id === pickup)!
    const request: ReservaRequest = {
      locale,
      date: toIsoDate(date!),
      time: `${hour}:${minute}`,
      fullName,
      email,
      phone: `+${phone.replace(/\D/g, "")}`,
      pickup: needsPickupAddress
        ? {
            label: pickup === "paris" ? `${pickupOption.label[locale]} – ${pickupAddress.label.trim()}` : pickupAddress.label.trim(),
            postcode: pickupAddress.postcode.trim(),
          }
        : { label: pickupOption.label[locale], postcode: "" },
      destination: { label: destination.label.trim(), postcode: destination.isPlace ? "" : destination.postcode.trim() },
      passengers: pax,
      children: children.map((c) => ({ age: Number(c.age), seat: c.seat })),
      luggage23,
      luggage10,
      backpacks,
      notes,
    }
    const url = buildWhatsAppUrl(buildWhatsAppMessage(request))

    // Guardar en Sanity y avisar por correo. Se lanza antes de abrir WhatsApp y con keepalive
    // para que llegue aunque el navegador cambie de página o de app.
    try {
      fetch("/api/reservas", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...request, website: honeypot }),
        keepalive: true,
      }).catch(() => {})
    } catch {
      /* el envío por WhatsApp sigue funcionando aunque esto falle */
    }

    // Sin "noopener" en las opciones: con él window.open devuelve siempre null
    const win = window.open(url, "_blank")
    if (win) win.opener = null
    else window.location.href = url
    setSent(true)
  }

  return (
    <div className="mx-auto w-full max-w-3xl">
      {/* Cabecera */}
      <div className="mb-8 text-center">
        <span className="inline-flex items-center gap-2 rounded-full bg-[#4A0E0E]/10 px-4 py-1.5 text-xs font-bold uppercase tracking-wider text-[#4A0E0E]">
          💬 {t.badge}
        </span>
        <h1 className="mt-4 font-playfair text-3xl text-[#4A0E0E] sm:text-4xl md:text-5xl"><span className="font-bold">🚐 {t.title}</span></h1>
        <p className="mx-auto mt-3 max-w-xl text-base text-gray-600 sm:text-lg">{t.subtitle}</p>
        <ol className="mx-auto mt-6 grid max-w-2xl gap-2 text-left sm:grid-cols-3">
          {t.steps.map((s, i) => (
            <li key={s} className="flex items-center gap-2 rounded-xl bg-white/70 px-3 py-2 text-sm text-gray-700 shadow-sm">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#4A0E0E] text-xs font-bold text-white">
                {i + 1}
              </span>
              {s}
            </li>
          ))}
        </ol>
      </div>

      <form
        noValidate
        onSubmit={onSubmit}
        className="space-y-6 rounded-3xl border border-[#4A0E0E]/10 bg-white p-5 shadow-xl shadow-[#4A0E0E]/5 sm:p-8"
      >
        {/* Campo trampa anti-spam: invisible para personas */}
        <input
          type="text"
          name="website"
          tabIndex={-1}
          autoComplete="off"
          aria-hidden="true"
          value={honeypot}
          onChange={(e) => setHoneypot(e.target.value)}
          className="absolute left-[-9999px] h-0 w-0 opacity-0"
        />
        {/* Idioma */}
        <Section emoji="🌍" title={t.language}>
          <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label={t.language}>
            {LANGUAGE_OPTIONS.map((l) => (
              <button
                key={l.code}
                type="button"
                role="radio"
                aria-checked={locale === l.code}
                onClick={() => setLocale(l.code)}
                className={cn(
                  "flex h-12 items-center justify-center gap-2 rounded-xl border text-sm font-bold transition sm:text-base",
                  locale === l.code
                    ? "border-[#4A0E0E] bg-[#4A0E0E] text-white shadow-md"
                    : "border-[#4A0E0E]/15 bg-white text-gray-800 hover:border-[#4A0E0E]/40",
                )}
              >
                <span aria-hidden className="text-lg">{l.flag}</span>
                {l.name}
              </button>
            ))}
          </div>
        </Section>

        {/* Fecha y hora */}
        <Section emoji="📅" title={t.sectionDateTime}>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label={t.date} error={errors.date} required>
              <Popover open={dateOpen} onOpenChange={setDateOpen}>
                <PopoverTrigger asChild>
                  <button
                    type="button"
                    className={cn(inputClass(!!errors.date), "flex items-center justify-between text-left")}
                  >
                    <span className={cn(!date && "text-muted-foreground")}>
                      {date ? format(date, "PPPP", { locale: DATE_LOCALES[locale] }) : t.datePlaceholder}
                    </span>
                    <CalendarDays className="h-5 w-5 text-[#4A0E0E]/60" />
                  </button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0" align="start">
                  <Calendar
                    mode="single"
                    selected={date}
                    onSelect={(d) => {
                      setDate(d)
                      setDateOpen(false)
                      clearError("date")
                    }}
                    disabled={{ before: new Date(new Date().setHours(0, 0, 0, 0)) }}
                    locale={DATE_LOCALES[locale]}
                    weekStartsOn={1}
                    autoFocus
                  />
                </PopoverContent>
              </Popover>
            </Field>

            <Field label={t.time} error={errors.time} required>
              <div className="flex items-center gap-2">
                <Select
                  value={hour}
                  onValueChange={(v) => {
                    setHour(v)
                    if (!minute) setMinute("00")
                    clearError("time")
                  }}
                >
                  <SelectTrigger aria-label={t.hour} className={triggerClass(!!errors.time && !hour)}>
                    <SelectValue placeholder={t.hour} />
                  </SelectTrigger>
                  <SelectContent className="max-h-64">
                    {HOURS.map((h) => (
                      <SelectItem key={h} value={h}>
                        {h}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <span className="text-xl font-bold text-gray-400">:</span>
                <Select
                  value={minute}
                  onValueChange={(v) => {
                    setMinute(v)
                    clearError("time")
                  }}
                >
                  <SelectTrigger aria-label={t.minutes} className={triggerClass(!!errors.time && !minute)}>
                    <SelectValue placeholder={t.minutes} />
                  </SelectTrigger>
                  <SelectContent className="max-h-64">
                    {MINUTES.map((m) => (
                      <SelectItem key={m} value={m}>
                        {m}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </Field>
          </div>
        </Section>

        {/* Datos del cliente */}
        <Section emoji="👤" title={t.sectionClient}>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label={t.fullName} htmlFor="r-name" error={errors.fullName} required className="sm:col-span-2">
              <input
                id="r-name"
                autoComplete="name"
                value={fullName}
                placeholder={t.fullNamePlaceholder}
                onChange={(e) => {
                  setFullName(e.target.value)
                  clearError("fullName")
                }}
                className={inputClass(!!errors.fullName)}
              />
            </Field>
            <Field label={t.email} htmlFor="r-email" error={errors.email} required>
              <input
                id="r-email"
                type="email"
                inputMode="email"
                autoComplete="email"
                value={email}
                placeholder={t.emailPlaceholder}
                onChange={(e) => {
                  setEmail(e.target.value)
                  clearError("email")
                }}
                className={inputClass(!!errors.email)}
              />
            </Field>
            <Field label={t.phone} error={errors.phone} required>
              <div className={cn("reservas-phone", errors.phone && "reservas-phone--invalid")}>
                <PhoneInput
                  key={locale} // la librería solo lee "localization" al montarse
                  country="fr"
                  value={phone}
                  onChange={(v, data: any) => {
                    setPhone(v)
                    if (data?.dialCode) setPhoneDialLen(String(data.dialCode).length)
                    clearError("phone")
                  }}
                  enableSearch
                  disableSearchIcon
                  searchPlaceholder={t.phoneSearch}
                  searchNotFound="—"
                  preferredCountries={["fr", "es", "gb", "us", "co", "mx", "ar", "pe", "cl", "be", "ch", "it", "de", "pt"]}
                  localization={locale === "es" ? phoneEs : locale === "fr" ? phoneFr : undefined}
                  masks={{ fr: ". .. .. .. .." }}
                  inputProps={{ autoComplete: "tel", name: "phone" }}
                />
              </div>
            </Field>
          </div>
        </Section>

        {/* Trayecto */}
        <Section emoji="🗺️" title={t.sectionRoute}>
          <div className="space-y-4">
            <Field label={`📍 ${t.pickup}`} error={errors.pickup} required>
              <Select
                value={pickup}
                onValueChange={(v) => {
                  setPickup(v as PickupId)
                  setPickupAddress(EMPTY_ADDRESS)
                  clearError("pickup")
                }}
              >
                <SelectTrigger className={triggerClass(!!errors.pickup)}>
                  <SelectValue placeholder={t.pickupPlaceholder} />
                </SelectTrigger>
                <SelectContent>
                  {PICKUP_OPTIONS.map((p) => (
                    <SelectItem key={p.id} value={p.id}>
                      <span aria-hidden className="mr-1">{p.emoji}</span> {p.label[locale]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>

            {needsPickupAddress && (
              <div className="grid gap-4 rounded-2xl bg-[#4A0E0E]/[0.03] p-4 sm:grid-cols-[1fr_9rem]">
                <Field label={t.pickupAddress} htmlFor="r-pickup-address" error={errors.pickupAddress} required>
                  <AddressAutocomplete
                    id="r-pickup-address"
                    value={pickupAddress}
                    onChange={(v) => {
                      setPickupAddress(v)
                      clearError("pickupAddress")
                      if (v.postcode) clearError("pickupPostcode")
                    }}
                    placeholder={t.addressPlaceholder}
                    texts={acTexts}
                    invalid={!!errors.pickupAddress}
                  />
                </Field>
                <Field label={t.postcode} htmlFor="r-pickup-cp" error={errors.pickupPostcode} required>
                  <input
                    id="r-pickup-cp"
                    inputMode="numeric"
                    autoComplete="postal-code"
                    maxLength={5}
                    value={pickupAddress.postcode}
                    placeholder={t.postcodePlaceholder}
                    onChange={(e) => {
                      setPickupAddress({ ...pickupAddress, postcode: e.target.value.replace(/\D/g, "") })
                      clearError("pickupPostcode")
                    }}
                    className={inputClass(!!errors.pickupPostcode)}
                  />
                </Field>
              </div>
            )}

            <div className={cn("grid gap-4", !destination.isPlace && "sm:grid-cols-[1fr_9rem]")}>
              <Field label={`🏁 ${t.destination}`} htmlFor="r-destination" error={errors.destination} required>
                <AddressAutocomplete
                  id="r-destination"
                  value={destination}
                  onChange={(v) => {
                    setDestination(v)
                    clearError("destination")
                    if (v.postcode || v.isPlace) clearError("destinationPostcode")
                  }}
                  places={places}
                  placeholder={t.addressPlaceholder}
                  texts={acTexts}
                  invalid={!!errors.destination}
                />
              </Field>
              {!destination.isPlace && (
                <Field label={t.postcode} htmlFor="r-destination-cp" error={errors.destinationPostcode} required>
                  <input
                    id="r-destination-cp"
                    inputMode="numeric"
                    autoComplete="postal-code"
                    maxLength={5}
                    value={destination.postcode}
                    placeholder={t.postcodePlaceholder}
                    onChange={(e) => {
                      setDestination({ ...destination, postcode: e.target.value.replace(/\D/g, "") })
                      clearError("destinationPostcode")
                    }}
                    className={inputClass(!!errors.destinationPostcode)}
                  />
                </Field>
              )}
            </div>
          </div>
        </Section>

        {/* Pasajeros y niños */}
        <Section emoji="👥" title={t.sectionPassengers}>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label={t.passengers} required>
              <Select value={passengers} onValueChange={updatePassengers}>
                <SelectTrigger className={triggerClass()}>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {Array.from({ length: MAX_PASSENGERS }, (_, i) => String(i + 1)).map((n) => (
                    <SelectItem key={n} value={n}>
                      👤 {n}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
            <Field label={`👶 ${t.children}`}>
              <Select value={childrenCount} onValueChange={updateChildrenCount} disabled={maxChildren === 0}>
                <SelectTrigger className={triggerClass()}>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {Array.from({ length: maxChildren + 1 }, (_, i) => String(i)).map((n) => (
                    <SelectItem key={n} value={n}>
                      {n === "0" ? t.noChildren : n}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
          </div>

          {children.length > 0 && (
            <div className="space-y-3">
              {children.map((c, i) => (
                <div
                  key={i}
                  className="grid gap-3 rounded-2xl bg-[#4A0E0E]/[0.03] p-4 sm:grid-cols-[auto_1fr_1fr] sm:items-end"
                >
                  <p className="text-sm font-bold text-[#4A0E0E] sm:pb-3">
                    👶 {t.child} {i + 1}
                  </p>
                  <Field label={t.age} error={errors[`child${i}`]} required>
                    <Select
                      value={c.age}
                      onValueChange={(v) => {
                        setChildren((prev) => prev.map((x, j) => (j === i ? { ...x, age: v } : x)))
                        clearError(`child${i}`)
                      }}
                    >
                      <SelectTrigger className={triggerClass(!!errors[`child${i}`])}>
                        <SelectValue placeholder={t.age} />
                      </SelectTrigger>
                      <SelectContent>
                        {Array.from({ length: MAX_CHILD_AGE + 1 }, (_, a) => String(a)).map((a) => (
                          <SelectItem key={a} value={a}>
                            {t.years(Number(a))}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </Field>
                  <Field label={t.seat}>
                    <Select
                      value={c.seat}
                      onValueChange={(v) =>
                        setChildren((prev) => prev.map((x, j) => (j === i ? { ...x, seat: v as SeatType } : x)))
                      }
                    >
                      <SelectTrigger className={triggerClass()}>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {(Object.keys(t.seatOptions) as SeatType[]).map((s) => (
                          <SelectItem key={s} value={s}>
                            {t.seatOptions[s]}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </Field>
                </div>
              ))}
            </div>
          )}
        </Section>

        {/* Equipaje */}
        <Section emoji="🧳" title={t.sectionLuggage}>
          <div className="grid gap-3 sm:grid-cols-3">
            <Counter label={t.luggage23} value={luggage23} onChange={setLuggage23} max={MAX_LUGGAGE} />
            <Counter label={t.luggage10} value={luggage10} onChange={setLuggage10} max={MAX_LUGGAGE} />
            <Counter label={`🎒 ${t.backpacks}`} value={backpacks} onChange={setBackpacks} max={MAX_LUGGAGE} />
          </div>
        </Section>

        {/* Observaciones */}
        <Section emoji="📝" title={t.sectionNotes}>
          <Field label={t.notes} htmlFor="r-notes">
            <textarea
              id="r-notes"
              rows={3}
              maxLength={600}
              value={notes}
              placeholder={t.notesPlaceholder}
              onChange={(e) => setNotes(e.target.value)}
              className={cn(inputClass(), "h-auto resize-y py-3")}
            />
          </Field>
        </Section>

        {/* Precio + privacidad + envío */}
        <div className="space-y-5 border-t border-[#4A0E0E]/10 pt-6">
          <p className="flex gap-3 rounded-2xl bg-amber-50 p-4 text-sm text-amber-900">
            <Info className="mt-0.5 h-5 w-5 shrink-0" />
            {t.noPrice}
          </p>

          <div data-error={errors.privacy ? "true" : undefined} className="space-y-1.5">
            <label className="flex cursor-pointer items-start gap-3 text-sm text-gray-700">
              <Checkbox
                checked={privacy}
                onCheckedChange={(v) => {
                  setPrivacy(v === true)
                  clearError("privacy")
                }}
                className={cn("mt-0.5", errors.privacy && "border-destructive")}
                aria-invalid={!!errors.privacy}
              />
              <span>
                <ShieldCheck className="mr-1 inline h-4 w-4 text-[#4A0E0E]" />
                {t.privacy}{" "}
                <Link href="/aviso-legal" target="_blank" className="font-semibold text-[#4A0E0E] underline">
                  {t.privacyLink}
                </Link>
              </span>
            </label>
            {errors.privacy && <p className="pl-7 text-xs font-medium text-destructive">{errors.privacy}</p>}
          </div>

          {Object.values(errors).some(Boolean) && (
            <p role="alert" className="rounded-xl bg-destructive/10 px-4 py-3 text-sm font-medium text-destructive">
              {t.errors.summary}
            </p>
          )}

          <button
            type="submit"
            className="flex h-14 w-full items-center justify-center gap-2 rounded-2xl bg-[#25D366] text-base font-bold text-white shadow-lg shadow-[#25D366]/30 transition hover:bg-[#1ebe5b] active:scale-[0.99] sm:text-lg"
          >
            <svg viewBox="0 0 24 24" aria-hidden className="h-6 w-6 fill-current">
              <path d="M17.47 14.38c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.17-.17.2-.35.22-.65.07-.3-.15-1.26-.46-2.4-1.48-.89-.79-1.49-1.77-1.66-2.07-.17-.3-.02-.46.13-.61.13-.13.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.02-.52-.08-.15-.67-1.62-.92-2.22-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.8.37-.27.3-1.04 1.02-1.04 2.48s1.07 2.88 1.22 3.08c.15.2 2.1 3.2 5.08 4.49.71.31 1.26.49 1.69.63.71.23 1.36.2 1.87.12.57-.09 1.76-.72 2-1.41.25-.7.25-1.29.17-1.41-.07-.13-.27-.2-.57-.35zM12.05 21.5h-.01a9.4 9.4 0 0 1-4.8-1.32l-.34-.2-3.57.94.95-3.48-.22-.36a9.43 9.43 0 0 1-1.44-5.02c0-5.2 4.24-9.44 9.45-9.44a9.4 9.4 0 0 1 9.43 9.45c0 5.21-4.24 9.44-9.45 9.44zm8.04-17.48A11.3 11.3 0 0 0 12.05.7C5.78.7.68 5.8.68 12.06c0 2 .52 3.96 1.52 5.68L.58 23.7l6.1-1.6a11.33 11.33 0 0 0 5.37 1.37h.01c6.26 0 11.36-5.1 11.37-11.36a11.3 11.3 0 0 0-3.34-8.04z" />
            </svg>
            {t.submit}
          </button>
          <p className="text-center text-xs text-muted-foreground">{t.submitHint}</p>

          {sent && (
            <p role="status" className="flex items-center justify-center gap-2 rounded-xl bg-green-50 px-4 py-3 text-sm font-semibold text-green-800">
              <CheckCircle2 className="h-5 w-5" /> {t.opened}
            </p>
          )}
        </div>
      </form>

      {/* Ajustes visuales del selector de teléfono (solo en esta página) */}
      <style jsx global>{`
        .reservas-phone .react-tel-input .form-control {
          width: 100%;
          height: 48px;
          border-radius: 0.75rem;
          border: 1px solid rgb(74 14 14 / 0.15);
          font-size: 16px;
          padding-left: 52px;
        }
        .reservas-phone .react-tel-input .form-control:focus {
          border-color: #4a0e0e;
          box-shadow: 0 0 0 2px rgb(74 14 14 / 0.2);
        }
        .reservas-phone--invalid .react-tel-input .form-control {
          border-color: #dc2626;
        }
        .reservas-phone .react-tel-input .flag-dropdown {
          border: none;
          background: transparent;
          border-radius: 0.75rem 0 0 0.75rem;
        }
        .reservas-phone .react-tel-input .selected-flag {
          width: 44px;
          padding-left: 12px;
          border-radius: 0.75rem 0 0 0.75rem;
        }
        .reservas-phone .react-tel-input .country-list {
          width: min(320px, 85vw);
          border-radius: 0.75rem;
          box-shadow: 0 10px 30px rgb(0 0 0 / 0.15);
        }
        .reservas-phone .react-tel-input .country-list .search {
          padding: 10px;
        }
        .reservas-phone .react-tel-input .country-list .search-box {
          width: 100%;
          margin: 0;
          padding: 8px 10px;
          border-radius: 0.5rem;
          font-size: 15px;
        }
      `}</style>
    </div>
  )
}
