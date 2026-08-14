"use client"

import { useState, useRef } from "react"
import { Star, MessageSquare, ImagePlus, X, Upload, ImageIcon } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { useToast } from "@/components/ui/use-toast"
import { useTranslation } from "@/contexts/i18n-context"

export function TestimonialFormModal() {
  const [open, setOpen] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [rating, setRating] = useState(5)
  const [hoverRating, setHoverRating] = useState(0)
  const [selectedImages, setSelectedImages] = useState<File[]>([])
  const [previews, setPreviews] = useState<string[]>([])
  const fileInputRef = useRef<HTMLInputElement>(null)
  
  const { toast } = useToast()
  const { locale } = useTranslation()

  // Traducciones básicas
  const t = {
    es: {
      button: "Dejar un testimonio",
      title: "Cuéntanos tu experiencia",
      desc: "Tu opinión es muy importante para nosotros y ayuda a otros viajeros a elegir el mejor servicio.",
      name: "Nombre completo",
      location: "Ubicación (Ej: Madrid, España)",
      service: "Servicio utilizado (Ej: Traslado CDG → París)",
      rating: "Puntuación",
      comment: "Tu comentario",
      photos: "Fotos de tu viaje (opcional)",
      photosHint: "Puedes subir hasta 5 fotos en formato JPG, PNG o WebP",
      addPhotos: "Agregar fotos",
      submit: "Enviar Testimonio",
      submitting: "Enviando testimonio...",
      success: "Gracias por dejarnos tu comentario",
      successDesc: "Lo hemos recibido exitosamente y aparecerá en la web pronto.",
      error: "Hubo un error",
      errorDesc: "Por favor, inténtalo de nuevo más tarde."
    },
    en: {
      button: "Leave a review",
      title: "Tell us about your experience",
      desc: "Your opinion is very important to us and helps other travelers choose the best service.",
      name: "Full name",
      location: "Location (e.g. London, UK)",
      service: "Service used (e.g. Transfer CDG → Paris)",
      rating: "Rating",
      comment: "Your comment",
      photos: "Trip photos (optional)",
      photosHint: "You can upload up to 5 photos in JPG, PNG or WebP format",
      addPhotos: "Add photos",
      submit: "Submit Review",
      submitting: "Submitting review...",
      success: "Thank you for leaving your comment",
      successDesc: "We have successfully received it and it will appear on the website soon.",
      error: "There was an error",
      errorDesc: "Please try again later."
    },
    fr: {
      button: "Laissez un avis",
      title: "Racontez-nous votre expérience",
      desc: "Votre avis est très important pour nous et aide d'autres voyageurs à choisir le meilleur service.",
      name: "Nom complet",
      location: "Emplacement (ex: Paris, France)",
      service: "Service utilisé (ex: Transfert CDG → Paris)",
      rating: "Évaluation",
      comment: "Votre commentaire",
      photos: "Photos de votre voyage (facultatif)",
      photosHint: "Vous pouvez importer jusqu'à 5 photos aux formats JPG, PNG ou WebP",
      addPhotos: "Ajouter des photos",
      submit: "Envoyer l'avis",
      submitting: "Envoi de l'avis...",
      success: "Merci de nous avoir laissé votre commentaire",
      successDesc: "Nous l'avons bien reçu et il apparaîtra bientôt sur le site.",
      error: "Il y a eu une erreur",
      errorDesc: "Veuillez réessayer plus tard."
    }
  }

  const currentT = t[locale as keyof typeof t] || t.es

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files) return
    const files = Array.from(e.target.files)
    
    const combinedFiles = [...selectedImages, ...files].slice(0, 5)
    setSelectedImages(combinedFiles)

    // Generate previews
    const newPreviews = combinedFiles.map(file => URL.createObjectURL(file))
    setPreviews(newPreviews)
  }

  const removeImage = (index: number) => {
    const updatedFiles = selectedImages.filter((_, i) => i !== index)
    const updatedPreviews = previews.filter((_, i) => i !== index)
    setSelectedImages(updatedFiles)
    setPreviews(updatedPreviews)
  }

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setIsSubmitting(true)

    const form = e.currentTarget
    const formElements = form.elements as any
    const formData = new FormData()
    formData.append("name", String(formElements.name?.value || "").trim())
    formData.append("location", String(formElements.location?.value || "").trim())
    formData.append("service", String(formElements.service?.value || "").trim())
    formData.append("rating", String(rating))
    formData.append("comment", String(formElements.comment?.value || "").trim())
    
    selectedImages.forEach(file => {
      formData.append("images", file)
    })

    try {
      const response = await fetch('/api/testimonials', {
        method: 'POST',
        body: formData,
      })

      if (!response.ok) {
        throw new Error('Failed to submit')
      }

      toast({
        title: currentT.success,
        description: currentT.successDesc,
      })
      
      setSelectedImages([])
      setPreviews([])
      setOpen(false)
    } catch (error) {
      toast({
        title: currentT.error,
        description: currentT.errorDesc,
        variant: "destructive"
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={(val) => {
      setOpen(val)
      if (!val) {
        setSelectedImages([])
        setPreviews([])
      }
    }}>
      <DialogTrigger asChild>
        <Button className="bg-primary hover:bg-primary/90 text-primary-foreground shadow-md gap-2 rounded-full px-6 transition-all hover:scale-105">
          <MessageSquare className="w-4 h-4" />
          {currentT.button}
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[540px] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-2xl font-display text-primary">{currentT.title}</DialogTitle>
          <DialogDescription>
            {currentT.desc}
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4 mt-3">
          <div className="space-y-1.5">
            <Label htmlFor="name" className="text-sm font-semibold">{currentT.name} <span className="text-destructive">*</span></Label>
            <Input id="name" name="name" required placeholder="Ej: Carlos Rodríguez" />
          </div>
          
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="location" className="text-sm font-semibold">{currentT.location}</Label>
              <Input id="location" name="location" placeholder="Ej: Bogotá, Colombia" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="service" className="text-sm font-semibold">{currentT.service}</Label>
              <Input id="service" name="service" placeholder="Ej: Aeropuerto CDG" />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label className="text-sm font-semibold">{currentT.rating} <span className="text-destructive">*</span></Label>
            <div className="flex gap-1 items-center">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  className="p-1 focus:outline-none transition-transform hover:scale-110"
                  onMouseEnter={() => setHoverRating(star)}
                  onMouseLeave={() => setHoverRating(0)}
                  onClick={() => setRating(star)}
                >
                  <Star 
                    className={`w-7 h-7 ${
                      star <= (hoverRating || rating) 
                        ? "fill-accent text-accent" 
                        : "text-muted-foreground/30"
                    } transition-colors`} 
                  />
                </button>
              ))}
              <span className="ml-2 text-sm font-bold text-primary">{rating}/5</span>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="comment" className="text-sm font-semibold">{currentT.comment} <span className="text-destructive">*</span></Label>
            <Textarea 
              id="comment" 
              name="comment" 
              required 
              rows={3} 
              className="resize-none"
              placeholder="¿Cómo fue tu experiencia con nuestro servicio?"
            />
          </div>

          {/* 📸 Fotos opcionales */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label className="text-sm font-semibold flex items-center gap-1.5">
                <ImageIcon className="w-4 h-4 text-accent" />
                {currentT.photos}
              </Label>
              <span className="text-xs text-muted-foreground">{selectedImages.length}/5</span>
            </div>
            
            {/* Previews */}
            {previews.length > 0 && (
              <div className="grid grid-cols-5 gap-2 pt-1">
                {previews.map((url, idx) => (
                  <div key={idx} className="relative group aspect-square rounded-lg overflow-hidden border border-border bg-muted shadow-sm">
                    <img src={url} alt={`Foto ${idx + 1}`} className="w-full h-full object-cover" />
                    <button
                      type="button"
                      onClick={() => removeImage(idx)}
                      className="absolute top-1 right-1 bg-black/70 hover:bg-destructive text-white rounded-full p-1 transition-colors"
                      title="Eliminar foto"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            {/* Input file button */}
            {selectedImages.length < 5 && (
              <div>
                <input
                  type="file"
                  ref={fileInputRef}
                  onChange={handleImageChange}
                  accept="image/jpeg,image/png,image/webp"
                  multiple
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="w-full border-2 border-dashed border-border hover:border-primary/50 bg-muted/40 hover:bg-muted/70 p-3 rounded-xl flex items-center justify-center gap-2 text-xs font-semibold text-muted-foreground hover:text-primary transition-all cursor-pointer"
                >
                  <ImagePlus className="w-4 h-4 text-accent" />
                  {currentT.addPhotos} ({5 - selectedImages.length} disponibles)
                </button>
                <p className="text-[11px] text-muted-foreground mt-1">{currentT.photosHint}</p>
              </div>
            )}
          </div>

          <Button type="submit" className="w-full mt-2 font-bold" disabled={isSubmitting}>
            {isSubmitting ? currentT.submitting : currentT.submit}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  )
}
