"use client"
import { AnimatedSection } from "@/components/animated-section"

import { Card, CardContent, CardHeader } from "@/components/ui/card"
import { Star, Quote, ChevronLeft, ChevronRight, Camera } from "lucide-react"
import { useState, useEffect, useMemo } from "react"
import { client } from "@/sanity/lib/client"
import { TESTIMONIALS_SECTION_QUERY, USER_TESTIMONIALS_QUERY } from "@/sanity/lib/queries"
import { urlFor } from "@/sanity/lib/image"
import { useTranslation } from "@/contexts/i18n-context"
import { cn } from "@/lib/utils"
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
} from "@/components/ui/carousel"
import { TestimonialFormModal } from "./testimonial-form-modal"

const testimonialsLocal = [
  {
    id: 1,
    name: "Anahi Veleizan",
    location: "París, Francia",
    rating: 5,
    comment:
      "Excelente servicio! Muchas gracias a Diego, Cristian, Alex y a Frank por brindarnos el mejor servicio.",
    service: "Traslados & Servicios",
    images: [
      "https://lh3.googleusercontent.com/grass-cs/ACvplmNCjh6R_xj9xeyaLOcxyaDvz0u4VK3DDudaPMB090-q_Gkr85_vk2fGwHTMfUYhkubBmYrQzJBYVLgHpR6xXZih0s6uheGMNPq1rbeGAvwolL8PLP9HDRunwsFtAWcPNbmoak1S_9MSegI=w600-h450-p-k-no",
      "https://lh3.googleusercontent.com/grass-cs/ACvplmMmmU70DFNynNl0FGQnIltmAiW380GIoKtfbzAAvjfTmmY2BORvVl_H4sYHZi699-eCrBfALFEzX-h8DOKKv8shLaaizTM931rG0VcWDvcdcIJxa4-bbG8MxDISNkIDs0iBkeEr26RlLjLH=w600-h450-p-k-no",
      "https://lh3.googleusercontent.com/grass-cs/ACvplmOVbSB4kq-mxag-WQ11zNtKfsgHXAdDqGp_7Sa6hFSfpwnay7-W936MR7E8Fhe_2GXRD9XFZ_VjnYGHoSmqIxG5gwnqNmhFOWEDrdBFUU64NKC9Frs2j-9muFNrdZrc7SqMaPMZadyyKnuk=w600-h450-p-k-no",
      "https://lh3.googleusercontent.com/grass-cs/ACvplmMWiIsCcGbRT3HLcElaCKq7pQi9FNiR33lL22H5booAbj-JGEW0XfhmHuFiLejGZfkrdmchfuY4jmFGu9B6_hvW_mtYFbkZVBTxb_gHdiF9-e1OY9WlKUUC4Uc3HhYdMoW7hAhGQyguYKez=w600-h450-p-k-no",
    ],
  },
  {
    id: 2,
    name: "Adriana Carrillo",
    location: "Madrid, España",
    rating: 5,
    comment:
      "Excelente servicio. Nos llevaron a brujas y fue excelente todo. Confort, atención, puntualidad.",
    service: "Tour a Brujas",
    images: [
      "https://lh3.googleusercontent.com/grass-cs/ACvplmOGUIwS461mLnjhnYXDV63yiApuj9yJ4j-YnkLvpLn3o0lOVP0nUa4FSfMTCa8FlYLNN1Kms3rmcHvaa_ehoMsBr8PtMpSc2G_KLizO-3AMVVRQt9sxm-raRMjC5bIvyYOQ6pfRFC5faiY=w1200-h900-p-k-no",
    ],
  },
  {
    id: 3,
    name: "Sandra Giraldo",
    location: "Colombia",
    rating: 5,
    comment:
      "Gracias a Redeservi, pudimos realizar varios traslados en la ciudad, sobre todo desde el aeropuerto. Conseguimos entradas a Torre Eiffel, Barquito por el Sena, un tour personalizado.",
    service: "Aeropuerto, Torre Eiffel & Sena",
    images: [
      "https://lh3.googleusercontent.com/grass-cs/ACvplmOZ-5jf4RwGoEVclI8rfxVm7-fDXPrzewmdALRdmenjIyuMAz-KP7uuY5YRR-xZDejx7YHVakN-5lybY5SzGwBstNiQMF8zKEysiU3OKYAeeLqRXy2RdVQf-1UTpbvmDQoLrYzCTKcVqRbI=w600-h450-p-k-no",
      "https://lh3.googleusercontent.com/grass-cs/ACvplmNFkFevnzkrg-gSYBofkhOmXqY5r_8zOkPIjae3I7xXdg6qNkYhRUltrpK1K3oaJn7a-Zi9AlQ0hyswi6EfKUvCtZA3kgx-LrNWRo3nSKZ2ZJkohVtUjc8JglOsY5uIx9gIylx8DFr_4plE=w600-h450-p-k-no",
      "https://lh3.googleusercontent.com/grass-cs/ACvplmMqGy_wF9QpX08ZTiWHQQRfn8cKS-7yrOq6LzHmlVtIPgGcxzWFvWbtIQIgl_hlLg3AEcLmW074otDw303BcOorDjWWnKNozIw-yYa8FgnCqb0WLQhWPZfNa4nSExUFKAQu4WiJ2jSAY8Of=w600-h450-p-k-no",
    ],
  },
  {
    id: 4,
    name: "marcio castro",
    location: "Brasil",
    rating: 5,
    comment:
      "Excelente tour … hermosos lugares. Puntualidad perfecta y amabilidad. Súper recomendado.",
    service: "Tour París",
    images: [
      "https://lh3.googleusercontent.com/grass-cs/ACvplmP_0kCjdyV_fREfZk8ywFjfOmnJnR9GwamLEgjNqj7DUf3i9SgOTG7roTm4snX0UdGfgNrSmwMbxORTAncB_nM3owmhfKBMemO7arbG8L4t-VQqLuolxS6ZeW37WVgXZTudEtQa791L25yl=w1200-h900-p-k-no",
    ],
  },
  {
    id: 5,
    name: "Ana Laura Vazquez",
    location: "México",
    rating: 5,
    comment:
      "Redeservi nos llevó de París a Normandia a visitar el Monte San Michel, es un lugar bellísimo y se portaron super bien, nos orientaron y apoyaron en todo momento. Un privilegio contar con su valioso apoyo.",
    service: "París → Mont Saint-Michel",
    images: [
      "https://lh3.googleusercontent.com/grass-cs/ACvplmMXdWch_Ff7sMs5UzUwCYKXkIzwx0i6Y8r3mGOkRNfaA2U0mp7k-GSOLuiuaAcfDzl-d288hBsDqrz5Fk-6HGbzF7NmKyKtz831DQ6WykuA--tBZuhv1NZokOkKxwxOMalT-RiRtqip0UKY=w1200-h900-p-k-no",
    ],
  },
  {
    id: 6,
    name: "ISARIS AGUILAR",
    location: "México",
    rating: 5,
    comment:
      "🤩Hola, Mi esposo y yo somos de México, hicimos escala en París por unas horas, gracias a Dios contacté a Redeservi, quedamos muy satisfechos con el tour, el chofer es una persona muy amable y nos explicó todo sobre los lugares que visitamos.",
    service: "Tour Escala en París",
    images: [
      "https://lh3.googleusercontent.com/grass-cs/ACvplmMv_QMlZGD4fSaWe_cGZ-tzOsIk9iGIpy7M8fxNpuFxvvkK6YAHiZ1I3t1WBZpeeCySbQ4udNjgFZKCNofzwYaKQ6Tnd7GgXO7S8NRA6tmoHNYYiHwlmyfM8h5ZxFh8IJLUFvxHRV53Ll5o=w1200-h900-p-k-no",
    ],
  },
  {
    id: 7,
    name: "Hellen Vargas",
    location: "Costa Rica",
    rating: 5,
    comment:
      "Muy bonita experiencia, el tour en español muy buena explicación. El conductor responsable y atento, muy recomendado.",
    service: "Tour en Español",
    images: [
      "https://lh3.googleusercontent.com/grass-cs/ACvplmNv8fIgcNs4yNhxzetyOP9ZiOtDX0v2CI_CCsNyeecSsthQrc21zwRCwOypWV79jk69m-7A37iXOhXhm1rRjMBu6_ZgVKyiX-aKdb9AAfDUJAgth40zwxNQOHkn5gQVniaZQxCh2L-bUTk=w1200-h900-p-k-no",
    ],
  },
  {
    id: 8,
    name: "Viviana Gomez",
    location: "Argentina",
    rating: 5,
    comment:
      "Excelente y super confiables! Luego de haber sido estafada por una 'supuesta' empresa, di con Redeservi París con mucha desconfianza y realmente fueron espectaculares. Los recomiendo plenamente, hablan español, son muy puntuales y serviciales. Excelente servicio!",
    service: "Traslados París",
  },
  {
    id: 9,
    name: "Inma Mora",
    location: "España",
    rating: 5,
    comment:
      "Empresa súper recomendable, desde el primer momento en que contacté con Frank para los traslados a Disney, el trato que nos dio, la puntualidad, la organización, todo perfecto, sin lugar a dudas, si volvemos, serán ellos los que volvamos a contratar!!",
    service: "Traslados a Disney",
  },
  {
    id: 10,
    name: "Irma Martinez Hernandez",
    location: "México",
    rating: 5,
    comment:
      "Contraté los servicios de REDESERVI por recomendación de una amiga y la verdad que me agradó mucho, todo en español, fueron por nosotros al aeropuerto, nos hicieron un tour en París, también nos llevaron a Brujas y a Disneylandia, fueron varios servicios. Diego y Frank los mejores!!!!",
    service: "Aeropuerto, París, Brujas & Disney",
  },
]

function TestimonialCardHeader({ testimonial }: { testimonial: any }) {
  // Collect all available images
  const rawImages: any[] = []
  if (Array.isArray(testimonial.images) && testimonial.images.length > 0) {
    rawImages.push(...testimonial.images)
  } else if (testimonial.avatar) {
    rawImages.push(testimonial.avatar)
  }

  const validImages = rawImages.filter(Boolean)
  const [currentIdx, setCurrentIdx] = useState(0)
  const [touchStartX, setTouchStartX] = useState<number | null>(null)

  const getImgUrl = (img: any) => {
    if (!img) return ""
    if (typeof img === "string") return img
    if (img.asset) {
      try {
        return urlFor(img).width(800).height(600).url()
      } catch {
        return ""
      }
    }
    return ""
  }

  // 1️⃣ Caso SIN fotos: Mostrar solo la inicial del nombre en un avatar estilizado
  if (validImages.length === 0) {
    const initial = (testimonial.name || "U").trim().charAt(0).toUpperCase()
    return (
      <div className="p-6 pb-2 flex items-center gap-4">
        <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-[#4A0E0E] to-[#b68c5a] text-white flex items-center justify-center font-display text-2xl font-bold shadow-md shrink-0 border border-white/20">
          {initial}
        </div>
        <div className="min-w-0 flex-1">
          <p className="font-bold text-base text-primary truncate">{testimonial.name}</p>
          {testimonial.location && (
            <p className="text-xs text-muted-foreground truncate">{testimonial.location}</p>
          )}
        </div>
      </div>
    )
  }

  // 2️⃣ Caso 1 SOLA foto:
  if (validImages.length === 1) {
    const src = getImgUrl(validImages[0])
    return (
      <div className="h-52 w-full overflow-hidden bg-muted relative group">
        <img
          src={src || "/placeholder.svg"}
          alt={testimonial.name}
          className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent pointer-events-none" />
      </div>
    )
  }

  // 3️⃣ Caso MÚLTIPLES fotos: Carrusel interactivo con soporte táctil y flechas
  const currentImg = validImages[currentIdx]
  const currentSrc = getImgUrl(currentImg)

  const handleTouchStart = (e: React.TouchEvent) => {
    setTouchStartX(e.targetTouches[0].clientX)
  }

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartX === null) return
    const touchEndX = e.changedTouches[0].clientX
    const diff = touchStartX - touchEndX
    if (diff > 35) {
      // Deslizar izquierda -> siguiente
      setCurrentIdx((prev) => (prev + 1) % validImages.length)
    } else if (diff < -35) {
      // Deslizar derecha -> anterior
      setCurrentIdx((prev) => (prev - 1 + validImages.length) % validImages.length)
    }
    setTouchStartX(null)
  }

  return (
    <div
      className="h-52 w-full overflow-hidden bg-muted relative group select-none"
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
    >
      <img
        src={currentSrc || "/placeholder.svg"}
        alt={`${testimonial.name} - foto ${currentIdx + 1}`}
        className="w-full h-full object-cover transition-all duration-300"
      />
      <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent pointer-events-none" />

      {/* Flechas de navegación */}
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation()
          setCurrentIdx((prev) => (prev - 1 + validImages.length) % validImages.length)
        }}
        className="absolute left-2 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full bg-black/60 hover:bg-black/90 text-white flex items-center justify-center opacity-90 group-hover:opacity-100 transition-opacity z-10 shadow-md cursor-pointer"
        aria-label="Foto anterior"
      >
        <ChevronLeft className="w-4 h-4" />
      </button>

      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation()
          setCurrentIdx((prev) => (prev + 1) % validImages.length)
        }}
        className="absolute right-2 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full bg-black/60 hover:bg-black/90 text-white flex items-center justify-center opacity-90 group-hover:opacity-100 transition-opacity z-10 shadow-md cursor-pointer"
        aria-label="Foto siguiente"
      >
        <ChevronRight className="w-4 h-4" />
      </button>

      {/* Indicador de fotos y contador */}
      <div className="absolute bottom-2.5 inset-x-0 flex items-center justify-center gap-1.5 z-10">
        {validImages.map((_, i) => (
          <button
            key={i}
            type="button"
            onClick={(e) => {
              e.stopPropagation()
              setCurrentIdx(i)
            }}
            className={cn(
              "h-1.5 rounded-full transition-all cursor-pointer",
              i === currentIdx
                ? "w-5 bg-white shadow-sm"
                : "w-1.5 bg-white/50 hover:bg-white/80"
            )}
            aria-label={`Ir a foto ${i + 1}`}
          />
        ))}
      </div>

      <div className="absolute top-2.5 right-2.5 bg-black/60 backdrop-blur-sm text-white text-[11px] font-semibold px-2 py-0.5 rounded-full z-10 flex items-center gap-1">
        <Camera className="w-3 h-3 text-accent" />
        <span>{currentIdx + 1}/{validImages.length}</span>
      </div>
    </div>
  )
}

export function Testimonials() {
  const [data, setData] = useState<any | null>(null)
  const [items, setItems] = useState<any[]>(testimonialsLocal)
  const [api, setApi] = useState<any>()
  const { locale } = useTranslation()

  // Aplicar traducciones de Sanity según el idioma
  const translatedData = useMemo(() => {
    if (!data) return null
    if (locale === 'es') return data
    
    const translation = locale === 'en' ? data.translations?.en : data.translations?.fr
    if (!translation) return data
    
    return {
      ...data,
      title: translation.title || data.title,
      subtitle: translation.subtitle || data.subtitle,
    }
  }, [locale, data])

  // Traducir testimonios individuales
  const translatedItems = useMemo(() => {
    if (!items || locale === 'es') return items
    
    return items.map(item => {
      const translation = locale === 'en' ? item.translations?.en : item.translations?.fr
      if (!translation) return item
      
      return {
        ...item,
        location: translation.location || item.location,
        comment: translation.comment || item.comment,
        service: translation.service || item.service,
      }
    })
  }, [items, locale])

  useEffect(() => {
    let mounted = true
    ;(async () => {
      try {
        const [sectionRes, userRes] = await Promise.all([
          client.fetch(TESTIMONIALS_SECTION_QUERY),
          client.fetch(USER_TESTIMONIALS_QUERY)
        ])
        
        if (!mounted) return
        
        setData(sectionRes)
        
        let combined: any[] = []
        // Los testimonios de los usuarios (aprobados) van primero
        if (Array.isArray(userRes)) {
           combined = [...userRes]
        }
        if (Array.isArray(sectionRes?.testimonials)) {
           combined = [...combined, ...sectionRes.testimonials]
        }
        if (combined.length > 0) {
          setItems(combined.map((t, i) => ({ ...t, id: t._id || i })))
        }
      } catch (e) {
        console.warn('[Testimonials] No se pudo cargar testimonios desde Sanity, usando fallback local.')
      }
    })()
    return () => { mounted = false }
  }, [locale])

  // Auto-play basic logic
  useEffect(() => {
    if (!api) return
    const interval = setInterval(() => {
      api.scrollNext()
    }, 5000)
    return () => clearInterval(interval)
  }, [api])

  return (
    <section id="testimonios" className="py-20 bg-background relative overflow-hidden">
      {/* Decorative gradient orb */}
      <div className="absolute top-0 right-1/4 w-96 h-96 bg-accent/5 rounded-full blur-[100px] -z-10 pointer-events-none" />
      
      <div className="container mx-auto px-4">
        <AnimatedSection animation="fade-up" className="text-center mb-16 relative">
          <div className="flex flex-col md:flex-row md:items-end justify-between max-w-7xl mx-auto mb-4 gap-6">
            <div className="text-left max-w-2xl">
              <h2 className="text-4xl md:text-5xl font-bold mb-4 text-primary text-balance font-display">
                {translatedData?.title || 'Lo que Dicen Nuestros Clientes'}
              </h2>
              <p className="text-xl text-muted-foreground text-pretty">
                {translatedData?.subtitle || 'Más de 1000 clientes satisfechos confían en nuestro servicio de transporte privado.'}
              </p>
            </div>
            <div className="shrink-0">
              <TestimonialFormModal />
            </div>
          </div>
        </AnimatedSection>

        <div className="max-w-7xl mx-auto">
          <Carousel
            setApi={setApi}
            opts={{
              align: "start",
              loop: true,
            }}
            className="w-full relative"
          >
            <CarouselContent className="-ml-4 md:-ml-6 py-4">
              {translatedItems.map((testimonial, index) => {
                const hasPhotos = (Array.isArray(testimonial.images) && testimonial.images.length > 0) || Boolean(testimonial.avatar)

                return (
                  <CarouselItem key={testimonial.id || index} className="pl-4 md:pl-6 basis-full sm:basis-1/2 lg:basis-1/3">
                    <AnimatedSection animation="fade-up" delay={index * 100} className="h-full">
                      <Card className="h-full flex flex-col bg-card/80 backdrop-blur-sm border-border shadow-lg transform hover:scale-[1.02] transition-all duration-300 overflow-hidden group">
                        <CardHeader className="p-0 shrink-0">
                          <TestimonialCardHeader testimonial={testimonial} />
                        </CardHeader>

                        <CardContent className="p-6 flex-1 flex flex-col justify-between">
                          <div className="space-y-3">
                            <div className="flex items-center justify-between">
                              <div className="flex items-center gap-1">
                                {[...Array(5)].map((_, i) => (
                                  <Star 
                                    key={i} 
                                    className={`w-4 h-4 ${i < (testimonial.rating || 5) ? 'fill-accent text-accent' : 'fill-muted text-muted'}`} 
                                  />
                                ))}
                              </div>
                              <div className="p-1.5 bg-accent/10 rounded-full">
                                <Quote className="w-4 h-4 text-accent" />
                              </div>
                            </div>

                            <p className="text-[14px] text-muted-foreground italic leading-relaxed">
                              "{testimonial.comment}"
                            </p>
                          </div>

                          <div className="pt-4 mt-4 border-t border-border/50 flex items-center justify-between gap-2">
                            {hasPhotos ? (
                              <div className="min-w-0">
                                <p className="font-semibold text-primary truncate">{testimonial.name}</p>
                                {testimonial.location && (
                                  <p className="text-xs text-muted-foreground truncate">{testimonial.location}</p>
                                )}
                              </div>
                            ) : (
                              <div />
                            )}
                            
                            {testimonial.service && (
                              <div className="text-right shrink-0">
                                <span className="inline-block px-2.5 py-1 bg-primary/5 text-primary text-[11px] font-bold uppercase tracking-wider rounded-md">
                                  {testimonial.service}
                                </span>
                              </div>
                            )}
                          </div>
                        </CardContent>
                      </Card>
                    </AnimatedSection>
                  </CarouselItem>
                )
              })}
            </CarouselContent>
            <div className="hidden md:block">
              <CarouselPrevious className="-left-6" />
              <CarouselNext className="-right-6" />
            </div>
          </Carousel>
        </div>
      </div>
    </section>
  )
}
