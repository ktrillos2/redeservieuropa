"use client"

import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { useRouter } from "next/navigation"
import { Carousel, CarouselContent, CarouselItem, type CarouselApi } from "@/components/ui/carousel"
import { cn } from "@/lib/utils"
import { Badge } from "@/components/ui/badge"
import { useTranslation } from "@/contexts/i18n-context"
import { trackAddToCart } from "@/lib/fpixel"

export type EventItem = {
  id: string
  title: string
  image?: string
  pricePerPerson?: number
  date?: string
  time?: string
  capacity?: number
  availableSpots?: number
  isSoldOut?: boolean
  meetingPoint?: string
  shortInfo?: string
  description?: string
  images?: string[]
  translations?: {
    en?: {
      title?: string
      shortInfo?: string
      description?: string
      meetingPoint?: string
    }
    fr?: {
      title?: string
      shortInfo?: string
      description?: string
      meetingPoint?: string
    }
  }
}

export function EventsSlider({ className, events: eventsProp }: { className?: string; events?: EventItem[] }) {
  const router = useRouter()
  const { locale } = useTranslation()

  // Fuente de eventos (se recibe por props; si no hay, fallback a vacío)
  const events = useMemo<EventItem[]>(() => eventsProp || [], [eventsProp])

  // Traducciones estáticas para la palabra "Eventos" y cupos
  const eventLabel = useMemo(() => {
    const labels = {
      es: 'Eventos',
      en: 'Events',
      fr: 'Événements',
    }
    return labels[locale] || labels.es
  }, [locale])

  const spotsText = useMemo(() => {
    return {
      es: { soldOut: 'Agotado', left: 'cupos disponibles', onlyOne: '¡Último cupo!' },
      en: { soldOut: 'Sold Out', left: 'spots left', onlyOne: 'Last spot!' },
      fr: { soldOut: 'Complet', left: 'places restantes', onlyOne: 'Dernière place !' },
    }[locale] || { soldOut: 'Agotado', left: 'cupos disponibles', onlyOne: '¡Último cupo!' }
  }, [locale])

  // Helper para obtener el título traducido del evento
  const getTranslatedTitle = useCallback((event: EventItem): string => {
    if (locale === 'es' || !event.translations) return event.title
    const translation = locale === 'en' ? event.translations.en : event.translations.fr
    return translation?.title || event.title
  }, [locale])

  const apiRef = useRef<CarouselApi | null>(null)
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const [isHover, setIsHover] = useState(false)

  // Autoplay sencillo con pausa al hacer hover
  useEffect(() => {
    const start = () => {
      if (intervalRef.current) return
      intervalRef.current = setInterval(() => {
        apiRef.current?.scrollNext()
      }, 4000)
    }
    const stop = () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current)
        intervalRef.current = null
      }
    }
    if (!isHover) start()
    return () => stop()
  }, [isHover])

  const handleClick = useCallback(
    (ev: EventItem) => {
      const isSoldOut = ev.isSoldOut || (typeof ev.availableSpots === 'number' && ev.availableSpots <= 0)
      if (isSoldOut) {
        return
      }

      try {
        const hasFixedDate = Boolean(ev.date)
        const hasFixedTime = Boolean(ev.time)
        const todayIso = new Date().toISOString().split("T")[0]
        const d = ev.date || todayIso
        const t = ev.time || "10:00"
        const isNightTime = (() => {
          const [hh] = (t || "").split(":").map(Number)
          const h = hh ?? 0
          return h >= 21 || h < 6
        })()

        const bookingData = {
          isEvent: true,
          tipo: "evento",
          eventId: ev.id,
          eventTitle: ev.title,
          eventShortInfo: ev.shortInfo || "",
          eventImages: Array.isArray(ev.images) ? ev.images : (ev.image ? [ev.image] : []),
          eventTranslations: ev.translations, // Guardar traducciones
          tourId: ev.id,
          passengers: 1,
          capacity: ev.capacity,
          availableSpots: typeof ev.availableSpots === 'number' ? ev.availableSpots : ev.capacity || 12,
          date: d,
          fecha: d,
          time: t,
          hora: t,
          hasFixedDate,
          hasFixedTime,
          eventFixedDate: ev.date || null,
          eventFixedTime: ev.time || null,
          pickupAddress: ev.meetingPoint || "",
          dropoffAddress: "",
          flightNumber: "",
          luggage23kg: 0,
          luggage10kg: 0,
          babyStrollers: 0,
          specialRequests: "",
          contactName: "",
          contactPhone: "",
          contactEmail: "",
          isNightTime,
          extraLuggage: false,
          pricePerPerson: ev.pricePerPerson,
          totalPrice: ev.pricePerPerson,
        }

        // Guardar el evento en bookingData y carritoState
        localStorage.setItem("bookingData", JSON.stringify(bookingData))
        localStorage.setItem("carritoState", JSON.stringify([{ ...bookingData, id: Date.now() }]))
        if (typeof window !== "undefined") {
          window.dispatchEvent(new Event("cart-updated"))
        }

        // Tracking: AddToCart al reservar evento
        trackAddToCart({
          content_name: ev.title || "Evento",
          content_category: "Evento",
          content_ids: [ev.id],
          value: ev.pricePerPerson || 0,
          currency: "EUR",
        })
        
        router.push("/checkout")
      } catch (e) {
        console.error("No se pudo preparar el pago del evento:", e)
      }
    },
    [router]
  )

  return (
    <div
      className={cn(
        "group relative w-full max-w-2xl",
        // tamaño pequeño
        "h-36 sm:h-40",
        className
      )}
      onMouseEnter={() => setIsHover(true)}
      onMouseLeave={() => setIsHover(false)}
    >
      <Carousel
        className="h-full rounded-xl shadow-lg ring-1 ring-white/10"
        opts={{ align: "start", loop: true }}
        setApi={(api) => {
          // Guardar instancia para autoplay
          // @ts-ignore embla type channel
          apiRef.current = api
        }}
      >
        <CarouselContent className="h-full">
          {events.map((ev) => {
            const isSoldOut = ev.isSoldOut || (typeof ev.availableSpots === 'number' && ev.availableSpots <= 0)
            const spotsLeft = typeof ev.availableSpots === 'number' ? ev.availableSpots : ev.capacity

            return (
              <CarouselItem key={ev.id} className="h-full">
                <button
                  type="button"
                  onClick={() => handleClick(ev)}
                  disabled={isSoldOut}
                  className={cn(
                    "relative block w-full h-full overflow-hidden rounded-xl focus:outline-none focus-visible:ring-2 focus-visible:ring-accent text-left",
                    isSoldOut ? "cursor-not-allowed opacity-85" : "cursor-pointer"
                  )}
                  aria-label={`Abrir pago de ${getTranslatedTitle(ev)}`}
                >
                  {/* Badges superiores: Eventos y Cupos */}
                  <div className="absolute top-2 left-2 z-10 flex items-center gap-1.5 flex-wrap">
                    <Badge className="bg-accent text-white shadow-sm text-xs sm:text-sm px-2.5 py-1 rounded-md font-display">
                      {eventLabel}
                    </Badge>
                    {isSoldOut ? (
                      <Badge className="bg-red-600/90 text-white shadow-sm text-xs px-2 py-0.5 rounded-md font-semibold animate-pulse">
                        {spotsText.soldOut}
                      </Badge>
                    ) : typeof spotsLeft === 'number' && spotsLeft > 0 ? (
                      <Badge className={cn(
                        "text-white shadow-sm text-xs px-2 py-0.5 rounded-md font-medium backdrop-blur-md",
                        spotsLeft <= 3 ? "bg-amber-600/90" : "bg-black/60"
                      )}>
                        {spotsLeft === 1 ? spotsText.onlyOne : `${spotsLeft} ${spotsText.left}`}
                      </Badge>
                    ) : null}
                  </div>
                  {/* Fondo imagen */}
                  <div
                    className="absolute inset-0"
                    style={{
                      backgroundImage: ev.image ? `url('${ev.image}')` : undefined,
                      backgroundSize: "cover",
                      backgroundPosition: "center",
                    }}
                  />
                  {/* Overlay para legibilidad */}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/35 to-black/20" />

                  {/* Contenido inferior: título izquierda, precio derecha */}
                  <div className="absolute bottom-0 left-0 right-0 p-3 sm:p-4">
                    <div className="flex items-end justify-between gap-3">
                      <div className="text-left">
                        <div className="text-white text-sm sm:text-base font-semibold drop-shadow-[0_1px_2px_rgba(0,0,0,0.6)] font-display line-clamp-1">
                          {getTranslatedTitle(ev)}
                        </div>
                        {ev.date && (
                          <div className="text-white/80 text-[11px] sm:text-xs drop-shadow-sm">
                            📅 {ev.date} {ev.time ? `• ⏰ ${ev.time}` : ''}
                          </div>
                        )}
                      </div>
                      <div className="shrink-0">
                        <span className="inline-block rounded-md bg-white/95 px-2 py-1 text-xs sm:text-sm font-bold text-primary shadow-md">
                          {ev.pricePerPerson}€<span className="text-[10px] font-normal text-muted-foreground">/pax</span>
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Borde/hover sutil */}
                  <div className="absolute inset-0 ring-1 ring-white/10 group-hover:ring-white/20 transition" />
                </button>
              </CarouselItem>
            )
          })}
        </CarouselContent>
      </Carousel>
    </div>
  )
}

export default EventsSlider
