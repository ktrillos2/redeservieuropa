"use client"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Plane, MapPin, Clock, Euro, CheckCircle2, Info } from "lucide-react"
import { Button } from "@/components/ui/button"
import { AnimatedSection } from "@/components/animated-section"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useEffect, useMemo, useRef, useState } from "react"
import { Carousel, CarouselContent, CarouselItem, CarouselNext, CarouselPrevious } from "@/components/ui/carousel"
import { client } from "@/sanity/lib/client"
import { TRANSFERS_LIST_QUERY, TRANSFERS_SECTION_CONTENT_QUERY } from "@/sanity/lib/queries"
import { useTranslation } from "@/contexts/i18n-context"
import { trackAddToCart } from "@/lib/fpixel"

type Route = {
  from: string
  to: string
  price: string           // Sanity: string como "65€" o "65 €/trayecto"
  description?: string
  duration?: string
  popular?: boolean
  slug?: { current: string }
  icon?: string           // opcional en Sanity (ej. "plane" | "map")
  priceP4?: number
  priceP5?: number
  priceP6?: number
  priceP7?: number
  priceP8?: number
}

type Charge = { icon?: string; text: string; price: string } // solo si lo traes desde Sanity

export function TransfersSection() {
  const router = useRouter()
  const { locale } = useTranslation()
  const [loading, setLoading] = useState(true)
  const [list, setList] = useState<Route[] | null>(null)
  const [content, setContent] = useState<any | null>(null)

  // Traducciones estáticas locales (solo badges y botones)
  const staticTexts = useMemo(() => {
    const texts = {
      es: {
        popular: 'Popular',
        from: 'Desde',
        reserve: 'Reservar',
        additionalCharges: 'Cargos Adicionales',
        note: 'Nota',
        loading: 'Cargando traslados…',
      },
      en: {
        popular: 'Popular',
        from: 'From',
        reserve: 'Book Now',
        additionalCharges: 'Additional Charges',
        note: 'Note',
        loading: 'Loading transfers…',
      },
      fr: {
        popular: 'Populaire',
        from: 'Dès',
        reserve: 'Réserver',
        additionalCharges: 'Frais Supplémentaires',
        note: 'Note',
        loading: 'Chargement des transferts…',
      },
    }
    return texts[locale] || texts.es
  }, [locale])

  // Aplicar traducciones de Sanity según el idioma
  const translatedContent = useMemo(() => {
    if (!content) return null
    if (locale === 'es') return content
    
    const translation = locale === 'en' ? content.translations?.en : content.translations?.fr
    if (!translation) return content
    
    return {
      ...content,
      title: translation.title || content.title,
      subtitle: translation.subtitle || content.subtitle,
      highlight: translation.highlight || content.highlight,
      footnote: translation.footnote || content.footnote,
      extraCharges: translation.extraCharges || content.extraCharges,
    }
  }, [locale, content])

  useEffect(() => {
    let mounted = true
    ;(async () => {
      try {
        const [listRes, contentRes] = await Promise.all([
          client.fetch(TRANSFERS_LIST_QUERY),
          client.fetch(TRANSFERS_SECTION_CONTENT_QUERY),
        ])
        if (!mounted) return
        console.log("[TransfersSection] Datos cargados desde Sanity para locale:", locale)
        console.log("[TransfersSection] Content:", contentRes)
        console.log("[TransfersSection] Translations disponibles:", contentRes?.translations)
        setList(listRes || [])
        setContent(contentRes || null)
      } catch (e) {
        console.warn("[TransfersSection] Error cargando desde Sanity:", e)
        setList([])
        setContent(null)
      } finally {
        if (mounted) setLoading(false)
      }
    })()
    return () => { mounted = false }
  }, [locale])

  const parseBasePrice = (price: string): number => {
    const m = String(price || "").match(/\d+([.,]\d+)?/)
    if (!m) return 0
    return Number(m[0].replace(",", "."))
  }

  const pickIcon = (r: Route) => {
    const key = (r.icon || "").toLowerCase()
    if (key === "plane" || /cdg|orly|beauvais|aeropuerto|airport/i.test(`${r.from} ${r.to} ${r.description}`)) {
      return <Plane className="w-6 h-6" />
    }
    return <MapPin className="w-6 h-6" />
  }

  const routes: Route[] = useMemo(() => {
  if (Array.isArray(list)) {
    return list.map((t: any) => ({
      from: t.from,
      to: t.to,
      price: t.price || `${t.priceP4 || 0}€`,
      description: t.briefInfo || t.description,
      duration: t.duration,
      popular: t.popular,
      slug: t.slug,
      icon: t.icon,

      // ⬇️ trae precios numéricos
      priceP4: t.priceP4,
      priceP5: t.priceP5,
      priceP6: t.priceP6,
      priceP7: t.priceP7,
      priceP8: t.priceP8,
    }))
  }
  return []
}, [list])
  const charges: Charge[] = useMemo(
    () => (translatedContent?.extraCharges && Array.isArray(translatedContent.extraCharges)) ? translatedContent.extraCharges : [],
    [translatedContent]
  )

  const sectionTitle = translatedContent?.title || "Nuestros Traslados"
  const sectionSubtitle = translatedContent?.subtitle || "Traslados privados y puntuales entre aeropuertos, ciudad y destinos especiales."
  const footnote = translatedContent?.footnote || ""

  const handleReserve = (route: Route) => {
  const base = Number(route.priceP4 || 0)   // ⬅️ usa priceP4

  const bookingData = {
    tipoReserva: "traslado",
    quickType: "traslado",
    origen: route.from,
    destino: route.to,
    pickupAddress: route.from,
    dropoffAddress: route.to,
    passengers: 1,
    date: "",
    time: "",
    flightNumber: "",
    luggage23kg: 0,
    luggage10kg: 0,
    extraLuggage: false,
    isNightTime: false,
    contactName: "",
    contactPhone: "",
    contactEmail: "",
    basePrice: base,
    totalPrice: base,        // ⬅️ el total real lo recalculas en /pago
  }

  localStorage.setItem("bookingData", JSON.stringify(bookingData))
  localStorage.setItem("carritoState", JSON.stringify([{ ...bookingData, id: Date.now() }]))
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event("cart-updated"))
  }

  // Tracking: AddToCart al reservar traslado desde la sección de traslados
  trackAddToCart({
    content_name: `${origin} → ${destination}`,
    content_category: "Transfer",
    value: Number(base || 0),
    currency: "EUR",
  })

  router.push("/checkout")
}

  // Autoplay básico del carrusel
  const transfersCarouselRef = useRef<HTMLDivElement | null>(null)
  useEffect(() => {
    const region = transfersCarouselRef.current?.querySelector(
      '[role="region"][aria-roledescription="carousel"]'
    ) as HTMLElement | null
    if (!region) return

    let timer: number | undefined
    const start = () => {
      stop()
      timer = window.setInterval(() => {
        const nextBtn = region.querySelector('[data-slot="carousel-next"]') as HTMLButtonElement | null
        if (nextBtn && !nextBtn.disabled) nextBtn.click()
        else region.querySelector<HTMLButtonElement>('[data-slot="carousel-previous"]')?.click()
      }, 4000)
    }
    const stop = () => { if (timer) window.clearInterval(timer); timer = undefined }
    const onMouseEnter = () => stop()
    const onMouseLeave = () => start()

    region.addEventListener("mouseenter", onMouseEnter)
    region.addEventListener("mouseleave", onMouseLeave)
    start()
    return () => { region.removeEventListener("mouseenter", onMouseEnter); region.removeEventListener("mouseleave", onMouseLeave); stop() }
  }, [])

  if (loading) {
    return (
      <section id="traslados" className="py-20 bg-muted/30">
        <div className="container mx-auto px-4">
          <p className="text-center text-muted-foreground">{staticTexts.loading}</p>
        </div>
      </section>
    )
  }

  return (
    <section id="traslados" className="py-20 bg-muted/30">
      <div className="container mx-auto px-4">
        <AnimatedSection animation="fade-up" className="text-center mb-16">
          <h2 className="text-4xl font-bold mb-4 text-primary text-balance font-display">{sectionTitle}</h2>
          <p className="text-xl text-muted-foreground max-w-2xl mx-auto text-pretty">{sectionSubtitle}</p>
        </AnimatedSection>

        {/* Transfer Routes Carousel (solo Sanity) */}
        {routes.length > 0 && (
          <div className="mb-12" ref={transfersCarouselRef}>
            <Carousel opts={{ align: "start", loop: true }}>
              <CarouselContent className="py-6">
                {routes.map((route, index) => {
                  const basePrice = parseBasePrice(route.price)
                  return (
                    <CarouselItem
                      key={`${route.slug?.current || route.from + "-" + route.to}-${index}`}
                      className="basis-full sm:basis-1/2 lg:basis-1/3"
                    >
                      <AnimatedSection animation="zoom-in" delay={index * 100}>
                        <Card
                          className={`relative bg-card border-border hover-lift hover-glow h-full flex flex-col ${
                            route.popular ? "border-2 border-accent shadow-lg shadow-accent/20" : ""
                          }`}
                        >
                          {route.popular && (
                            <Badge className="absolute -top-2.5 left-1/2 -translate-x-1/2 bg-accent text-white z-10 font-medium">
                              {staticTexts.popular}
                            </Badge>
                          )}

                          {/* HEADER: icono arriba izq; título+desc debajo; precio arriba der */}
                          <CardHeader className="pb-4">
                            <div className="flex flex-col gap-5">
                              {/* Top row: Icon + Title vs Price */}
                              <div className="flex items-start justify-between gap-4">
                                <div className="flex flex-1 items-start gap-3">
                                  <div className="p-2.5 bg-accent/10 rounded-xl text-accent shrink-0">
                                    {pickIcon(route)}
                                  </div>
                                  <CardTitle className="text-[1.1rem] leading-tight pt-1 text-balance">
                                    {route.from} 
                                    {route.to && <span className="text-muted-foreground font-light mx-1.5">→</span>}
                                    {route.to}
                                  </CardTitle>
                                </div>

                                <div className="text-right leading-none shrink-0 bg-primary/5 px-3 py-2 rounded-lg">
                                  <div className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground mb-1">{staticTexts.from}</div>
                                  <div className="text-2xl font-black text-primary">
                                    {typeof route.priceP4 === "number" ? `${route.priceP4}€` : "—"}
                                  </div>
                                </div>
                              </div>

                              {/* Features List */}
                              {route.description && (
                                <ul className="space-y-2">
                                  {route.description.split('.').map(t => t.trim()).filter(Boolean).map((feature, i) => (
                                    <li key={i} className="flex items-start gap-2.5 text-sm text-muted-foreground/90">
                                      <CheckCircle2 className="w-4 h-4 text-accent shrink-0 mt-0.5" />
                                      <span className="leading-snug text-pretty">{feature}</span>
                                    </li>
                                  ))}
                                </ul>
                              )}
                            </div>
                          </CardHeader>

                          <CardContent className="flex-1" />

                          {/* Footer fijo con duración + botón reservar */}
                          <div className="mt-auto p-4 pt-0 space-y-3">
                            {route.duration && (
                              <div className="flex items-center gap-2 text-muted-foreground text-sm">
                                <Clock className="w-4 h-4" />
                                <span>{route.duration}</span>
                              </div>
                            )}

                            {/* Si tuvieras rutas por hora, podrías enviarlas a una página de tour;
                                aquí los tratamos como traslados normales */}
                            <Button
                              onClick={() => handleReserve(route)}
                              className="w-full bg-primary hover:bg-primary/90 text-primary-foreground transform hover:scale-105 transition-all duration-300 hover:shadow-md"
                            >
                              {staticTexts.reserve}
                            </Button>
                          </div>
                        </Card>
                      </AnimatedSection>
                    </CarouselItem>
                  )
                })}
              </CarouselContent>
              <CarouselPrevious className="-left-6" />
              <CarouselNext className="-right-6" />
            </Carousel>
          </div>
        )}

        {/* Cargos Adicionales (solo si vienen de Sanity) */}
        {Array.isArray(charges) && charges.length > 0 && (
          <AnimatedSection animation="fade-up" className="mt-16 max-w-5xl mx-auto">
            <div className="relative p-[1px] rounded-2xl bg-gradient-to-r from-primary/10 via-accent/20 to-primary/10 overflow-hidden group">
              <div className="absolute inset-0 bg-primary/5 group-hover:bg-primary/10 transition-colors duration-500" />
              <div className="relative bg-card/95 backdrop-blur-xl p-8 md:p-10 rounded-[15px]">
                
                <div className="flex flex-col items-center mb-8">
                  <h3 className="text-2xl font-bold text-primary font-display flex items-center gap-3">
                    <span className="w-8 h-[1px] bg-accent"></span>
                    {staticTexts.additionalCharges}
                    <span className="w-8 h-[1px] bg-accent"></span>
                  </h3>
                </div>

                <div className="grid md:grid-cols-3 gap-6">
                  {charges.map((charge, index) => (
                    <div key={index} className="flex items-center gap-4 group/item p-3 rounded-xl hover:bg-muted/30 transition-colors">
                      <div className="w-12 h-12 rounded-full bg-primary/5 flex items-center justify-center shrink-0 group-hover/item:bg-accent/10 transition-colors shadow-sm">
                        <Euro className="w-5 h-5 text-accent" />
                      </div>
                      <div className="flex-1">
                        <p className="text-[15px] font-medium text-muted-foreground leading-tight">{charge.text}</p>
                      </div>
                      <div className="text-accent font-bold px-3 py-1.5 bg-accent/5 rounded-md border border-accent/10 shadow-sm shrink-0">
                        {charge.price}
                      </div>
                    </div>
                  ))}
                </div>

                {footnote && (
                  <div className="mt-10 flex items-start gap-3 p-4 rounded-xl bg-muted/40 border border-border/50">
                    <div className="p-1 rounded-full bg-primary/10 text-primary shrink-0 mt-0.5">
                      <Info className="w-4 h-4" />
                    </div>
                    <p className="text-sm text-muted-foreground leading-relaxed">
                      <strong className="text-primary font-semibold">{staticTexts.note}:</strong> {footnote}
                    </p>
                  </div>
                )}
              </div>
            </div>
          </AnimatedSection>
        )}
      </div>
    </section>
  )
}