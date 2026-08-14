/*
 Script para inicializar campos de capacidad y cupos disponibles en los eventos existentes de Sanity.
 Ejecuta: npx tsx scripts/update-events-capacity.ts
*/
import { createClient } from 'next-sanity'
import { config as dotenvConfig } from 'dotenv'
import path from 'node:path'

dotenvConfig({ path: path.join(process.cwd(), '.env.local'), override: true })
dotenvConfig({ path: path.join(process.cwd(), '.env') })

const projectId = (process.env.NEXT_PUBLIC_SANITY_PROJECT_ID || '').trim()
const dataset = (process.env.NEXT_PUBLIC_SANITY_DATASET || '').trim()
const apiVersion = (process.env.NEXT_PUBLIC_SANITY_API_VERSION || '2025-09-15').trim()
const token = (process.env.SANITY_API_TOKEN || '').trim()

if (!projectId || !dataset) {
  console.error('Faltan NEXT_PUBLIC_SANITY_PROJECT_ID o NEXT_PUBLIC_SANITY_DATASET')
  process.exit(1)
}
if (!token) {
  console.error('Falta SANITY_API_TOKEN con permisos de escritura')
  process.exit(1)
}

const client = createClient({ projectId, dataset, apiVersion, useCdn: false, token })

async function run() {
  console.log('🔄 Actualizando eventos existentes con cupos limitados en Sanity...')

  const events = await client.fetch<Array<any>>(`*[_type in ["events", "event"]]`)
  console.log(`Encontrados ${events.length} eventos para actualizar.`)

  for (const ev of events) {
    const defaultCapacity = ev.capacity || 12
    const defaultAvailable = typeof ev.availableSpots === 'number' ? ev.availableSpots : defaultCapacity
    const isSoldOut = typeof ev.isSoldOut === 'boolean' ? ev.isSoldOut : defaultAvailable <= 0

    await client
      .patch(ev._id)
      .setIfMissing({
        capacity: defaultCapacity,
        availableSpots: defaultAvailable,
        isSoldOut: isSoldOut,
      })
      .commit()

    console.log(`✅ Evento "${ev.title || ev._id}" configurado con Capacidad: ${defaultCapacity}, Cupos Disponibles: ${defaultAvailable}`)
  }

  console.log('🎉 ¡Todos los eventos han sido actualizados con éxito!')
}

run().catch((err) => {
  console.error('Error al actualizar eventos:', err)
  process.exit(1)
})
