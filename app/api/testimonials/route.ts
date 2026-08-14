import { NextResponse } from 'next/server'
import { client } from '@/sanity/lib/client'

export async function POST(req: Request) {
  try {
    const contentType = req.headers.get('content-type') || ''
    let name = ''
    let location = ''
    let service = ''
    let rating = 5
    let comment = ''
    const files: File[] = []

    if (contentType.includes('multipart/form-data')) {
      const formData = await req.formData()
      name = String(formData.get('name') || '').trim()
      location = String(formData.get('location') || '').trim()
      service = String(formData.get('service') || '').trim()
      rating = Number(formData.get('rating') || 5)
      comment = String(formData.get('comment') || '').trim()

      const rawFiles = formData.getAll('images')
      for (const f of rawFiles) {
        if (f && typeof f !== 'string' && (f as any).size > 0) {
          files.push(f as File)
        }
      }
    } else {
      const body = await req.json()
      name = String(body.name || '').trim()
      location = String(body.location || '').trim()
      service = String(body.service || '').trim()
      rating = Number(body.rating || 5)
      comment = String(body.comment || '').trim()
    }

    if (!name || !rating || !comment) {
      return NextResponse.json(
        { message: 'Nombre, puntuación y comentario son requeridos' },
        { status: 400 }
      )
    }

    if (rating < 1 || rating > 5) {
      return NextResponse.json(
        { message: 'La puntuación debe estar entre 1 y 5' },
        { status: 400 }
      )
    }

    const token = process.env.SANITY_API_TOKEN
    if (!token) {
      console.error('SANITY_API_TOKEN is not defined')
      return NextResponse.json(
        { message: 'Error de configuración del servidor' },
        { status: 500 }
      )
    }

    // Usar cliente con token para tener permisos de escritura
    const writeClient = client.withConfig({
      token: token,
      useCdn: false, // Asegurar que leemos/escribimos directamente sin cache
    })

    const uploadedImages = []
    for (const file of files) {
      try {
        const buffer = Buffer.from(await file.arrayBuffer())
        const asset = await writeClient.assets.upload('image', buffer, {
          filename: file.name,
          contentType: file.type,
        })
        uploadedImages.push({
          _type: 'image',
          _key: `${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
          asset: {
            _type: 'reference',
            _ref: asset._id,
          },
        })
      } catch (uploadErr) {
        console.error('Error subiendo imagen de testimonio a Sanity:', uploadErr)
      }
    }

    const newTestimonial: any = {
      _type: 'userTestimonial',
      name,
      location: location || '',
      service: service || '',
      rating: Number(rating),
      comment,
      isApproved: false,
      createdAt: new Date().toISOString(),
    }

    if (uploadedImages.length > 0) {
      newTestimonial.images = uploadedImages
      newTestimonial.avatar = uploadedImages[0]
    }

    const result = await writeClient.create(newTestimonial)

    return NextResponse.json(
      { message: 'Testimonio enviado correctamente', id: result._id },
      { status: 201 }
    )
  } catch (error: any) {
    console.error('Error al enviar testimonio:', error)
    return NextResponse.json(
      { message: 'Error al enviar el testimonio', error: error.message },
      { status: 500 }
    )
  }
}
