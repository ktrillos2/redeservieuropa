"use client"

import { useEffect, useId, useRef, useState } from "react"
import { Loader2, MapPin } from "lucide-react"
import { cn } from "@/lib/utils"

// Autocompletado con la Base Adresse Nationale (Géoplateforme IGN): gratuita, sin clave.
const GEOCODER_URL = "https://data.geopf.fr/geocodage/search"
const PARIS_LAT = 48.8566
const PARIS_LON = 2.3522

export interface AddressValue {
  label: string
  postcode: string
  /** true si es un lugar fijo (aeropuerto, parque…) que no necesita código postal. */
  isPlace: boolean
  /** true si se eligió de las sugerencias. */
  fromSuggestion: boolean
}

export const EMPTY_ADDRESS: AddressValue = { label: "", postcode: "", isPlace: false, fromSuggestion: false }

interface Suggestion {
  key: string
  label: string
  sub?: string
  postcode: string
  isPlace: boolean
}

interface Props {
  value: AddressValue
  onChange: (v: AddressValue) => void
  placeholder: string
  /** Lugares fijos que se sugieren antes que las direcciones. */
  places?: { id: string; label: string; emoji: string }[]
  texts: { suggestedPlaces: string; suggestedAddresses: string; searching: string; noResults: string }
  invalid?: boolean
  id?: string
}

const normalize = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()

export function AddressAutocomplete({ value, onChange, placeholder, places = [], texts, invalid, id }: Props) {
  const [open, setOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const [results, setResults] = useState<Suggestion[]>([])
  const [active, setActive] = useState(-1)
  const boxRef = useRef<HTMLDivElement>(null)
  const listId = useId()
  const query = value.label

  // Buscar direcciones mientras se escribe (con espera de 250 ms)
  useEffect(() => {
    if (value.fromSuggestion || query.trim().length < 3) {
      setResults([])
      setLoading(false)
      return
    }
    const ctrl = new AbortController()
    setLoading(true)
    const timer = setTimeout(async () => {
      try {
        const params = new URLSearchParams({
          q: query.trim(),
          autocomplete: "1",
          limit: "6",
          lat: String(PARIS_LAT),
          lon: String(PARIS_LON),
        })
        const res = await fetch(`${GEOCODER_URL}?${params}`, { signal: ctrl.signal })
        const data = await res.json()
        const list: Suggestion[] = (data.features || []).map((f: any) => {
          const p = f.properties || {}
          return {
            key: p.id || p.label,
            label: p.type === "municipality" ? `${p.city}` : p.name || p.label,
            sub: [p.postcode, p.city].filter(Boolean).join(" "),
            postcode: p.postcode || "",
            isPlace: false,
          }
        })
        setResults(list)
      } catch (e: any) {
        if (e?.name !== "AbortError") setResults([])
      } finally {
        if (!ctrl.signal.aborted) setLoading(false)
      }
    }, 250)
    return () => {
      clearTimeout(timer)
      ctrl.abort()
    }
  }, [query, value.fromSuggestion])

  // Cerrar al hacer clic fuera
  useEffect(() => {
    const onDown = (e: MouseEvent) => {
      if (boxRef.current && !boxRef.current.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener("mousedown", onDown)
    return () => document.removeEventListener("mousedown", onDown)
  }, [])

  const q = normalize(query.trim())
  const placeMatches: Suggestion[] = value.fromSuggestion
    ? []
    : places
        .filter((p) => !q || normalize(p.label).includes(q))
        .map((p) => ({ key: `place-${p.id}`, label: `${p.emoji} ${p.label}`, postcode: "", isPlace: true }))
  const all = [...placeMatches, ...results]

  const choose = (s: Suggestion) => {
    const label = s.isPlace ? s.label.replace(/^\S+\s/, "") : s.sub ? `${s.label}, ${s.sub}` : s.label
    onChange({ label, postcode: s.postcode, isPlace: s.isPlace, fromSuggestion: true })
    setOpen(false)
    setActive(-1)
  }

  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!open || !all.length) return
    if (e.key === "ArrowDown") {
      e.preventDefault()
      setActive((a) => (a + 1) % all.length)
    } else if (e.key === "ArrowUp") {
      e.preventDefault()
      setActive((a) => (a <= 0 ? all.length - 1 : a - 1))
    } else if (e.key === "Enter" && active >= 0) {
      e.preventDefault()
      choose(all[active])
    } else if (e.key === "Escape") {
      setOpen(false)
    }
  }

  const showList = open && (all.length > 0 || loading || q.length >= 3)

  return (
    <div ref={boxRef} className="relative">
      <MapPin className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#4A0E0E]/60" />
      <input
        id={id}
        type="text"
        autoComplete="off"
        role="combobox"
        aria-expanded={showList}
        aria-controls={listId}
        aria-invalid={invalid || undefined}
        value={value.label}
        placeholder={placeholder}
        onFocus={() => setOpen(true)}
        onChange={(e) => {
          onChange({ label: e.target.value, postcode: value.isPlace ? "" : value.postcode, isPlace: false, fromSuggestion: false })
          setOpen(true)
          setActive(-1)
        }}
        onKeyDown={onKeyDown}
        className={cn(
          "h-12 w-full rounded-xl border bg-white pl-9 pr-9 text-base outline-none transition-shadow",
          "focus:border-[#4A0E0E] focus:ring-2 focus:ring-[#4A0E0E]/20",
          invalid ? "border-destructive" : "border-[#4A0E0E]/15",
        )}
      />
      {loading && <Loader2 className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin text-muted-foreground" />}

      {showList && (
        <ul
          id={listId}
          role="listbox"
          className="absolute z-30 mt-1 max-h-72 w-full overflow-auto rounded-xl border border-[#4A0E0E]/10 bg-white py-1 shadow-xl"
        >
          {placeMatches.length > 0 && (
            <li className="px-3 pb-1 pt-2 text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
              {texts.suggestedPlaces}
            </li>
          )}
          {all.map((s, i) => (
            <li key={s.key}>
              {i === placeMatches.length && results.length > 0 && (
                <div className="px-3 pb-1 pt-2 text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                  {texts.suggestedAddresses}
                </div>
              )}
              <button
                type="button"
                role="option"
                aria-selected={i === active}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => choose(s)}
                className={cn(
                  "flex w-full flex-col items-start px-3 py-2 text-left text-sm hover:bg-[#4A0E0E]/5",
                  i === active && "bg-[#4A0E0E]/5",
                )}
              >
                <span className="font-medium text-gray-900">{s.label}</span>
                {s.sub && <span className="text-xs text-muted-foreground">{s.sub}</span>}
              </button>
            </li>
          ))}
          {loading && results.length === 0 && (
            <li className="px-3 py-2 text-sm text-muted-foreground">{texts.searching}</li>
          )}
          {!loading && q.length >= 3 && all.length === 0 && (
            <li className="px-3 py-2 text-sm text-muted-foreground">{texts.noResults}</li>
          )}
        </ul>
      )}
    </div>
  )
}
