import { defineArrayMember, defineField, defineType } from 'sanity'

// Solicitudes que llegan desde el formulario público /reservas.
// Se crean automáticamente; el administrador actualiza el estado y el precio.
export default defineType({
  name: 'bookingRequest',
  title: 'Solicitud de reserva',
  type: 'document',
  groups: [
    { name: 'gestion', title: 'Gestión', default: true },
    { name: 'cliente', title: 'Cliente' },
    { name: 'servicio', title: 'Servicio' },
  ],
  fields: [
    // --- Gestión ---
    defineField({
      name: 'status',
      title: 'Estado',
      type: 'string',
      group: 'gestion',
      initialValue: 'nueva',
      options: {
        layout: 'radio',
        list: [
          { title: '🆕 Nueva', value: 'nueva' },
          { title: '💬 Precio enviado', value: 'precio-enviado' },
          { title: '✅ Confirmada (anticipo pagado)', value: 'confirmada' },
          { title: '📆 Agendada', value: 'agendada' },
          { title: '❌ Cancelada', value: 'cancelada' },
        ],
      },
    }),
    defineField({ name: 'agreedPrice', title: 'Precio acordado (€)', type: 'number', group: 'gestion' }),
    defineField({ name: 'depositPaid', title: 'Anticipo recibido (€)', type: 'number', group: 'gestion' }),
    defineField({ name: 'adminNotes', title: 'Notas internas', type: 'text', rows: 3, group: 'gestion' }),
    defineField({ name: 'createdAt', title: 'Recibida', type: 'datetime', readOnly: true, group: 'gestion' }),
    defineField({ name: 'whatsappMessage', title: 'Mensaje de WhatsApp generado', type: 'text', rows: 12, readOnly: true, group: 'gestion' }),

    // --- Cliente ---
    defineField({ name: 'fullName', title: 'Nombre completo', type: 'string', readOnly: true, group: 'cliente' }),
    defineField({ name: 'email', title: 'Correo', type: 'string', readOnly: true, group: 'cliente' }),
    defineField({ name: 'phone', title: 'Teléfono', type: 'string', readOnly: true, group: 'cliente' }),
    defineField({
      name: 'locale',
      title: 'Idioma',
      type: 'string',
      readOnly: true,
      group: 'cliente',
      options: { list: [{ title: 'Español', value: 'es' }, { title: 'Français', value: 'fr' }, { title: 'English', value: 'en' }] },
    }),

    // --- Servicio ---
    defineField({ name: 'serviceDate', title: 'Fecha del servicio', type: 'date', readOnly: true, group: 'servicio' }),
    defineField({ name: 'serviceTime', title: 'Hora (París)', type: 'string', readOnly: true, group: 'servicio' }),
    defineField({ name: 'pickup', title: 'Recogida', type: 'string', readOnly: true, group: 'servicio' }),
    defineField({ name: 'pickupPostcode', title: 'CP recogida', type: 'string', readOnly: true, group: 'servicio' }),
    defineField({ name: 'destination', title: 'Destino', type: 'string', readOnly: true, group: 'servicio' }),
    defineField({ name: 'destinationPostcode', title: 'CP destino', type: 'string', readOnly: true, group: 'servicio' }),
    defineField({ name: 'passengers', title: 'Pasajeros (incluidos niños)', type: 'number', readOnly: true, group: 'servicio' }),
    defineField({
      name: 'children',
      title: 'Niños',
      type: 'array',
      readOnly: true,
      group: 'servicio',
      of: [
        defineArrayMember({
          type: 'object',
          name: 'child',
          fields: [
            defineField({ name: 'age', title: 'Edad', type: 'number' }),
            defineField({
              name: 'seat',
              title: 'Silla',
              type: 'string',
              options: { list: [{ title: 'Silla infantil', value: 'seat' }, { title: 'Alzador', value: 'booster' }, { title: 'No necesita', value: 'none' }] },
            }),
          ],
          preview: {
            select: { age: 'age', seat: 'seat' },
            prepare: ({ age, seat }) => ({
              title: `${age} año(s)`,
              subtitle: seat === 'seat' ? 'Silla infantil' : seat === 'booster' ? 'Alzador' : 'No necesita',
            }),
          },
        }),
      ],
    }),
    defineField({ name: 'luggage23', title: 'Maletas 23 kg', type: 'number', readOnly: true, group: 'servicio' }),
    defineField({ name: 'luggage10', title: 'Maletas 10 kg', type: 'number', readOnly: true, group: 'servicio' }),
    defineField({ name: 'backpacks', title: 'Mochilas', type: 'number', readOnly: true, group: 'servicio' }),
    defineField({ name: 'notes', title: 'Observaciones del cliente', type: 'text', rows: 3, readOnly: true, group: 'servicio' }),
  ],
  orderings: [
    { title: 'Más recientes', name: 'createdAtDesc', by: [{ field: 'createdAt', direction: 'desc' }] },
    { title: 'Fecha del servicio', name: 'serviceDateAsc', by: [{ field: 'serviceDate', direction: 'asc' }, { field: 'serviceTime', direction: 'asc' }] },
  ],
  preview: {
    select: { name: 'fullName', date: 'serviceDate', time: 'serviceTime', pickup: 'pickup', destination: 'destination', status: 'status' },
    prepare({ name, date, time, pickup, destination, status }) {
      const icon: Record<string, string> = { nueva: '🆕', 'precio-enviado': '💬', confirmada: '✅', agendada: '📆', cancelada: '❌' }
      const d = date ? date.split('-').reverse().join('/') : ''
      return {
        title: `${icon[status] || '🆕'} ${name || 'Sin nombre'} · ${d} ${time || ''}`.trim(),
        subtitle: `${pickup || '?'} → ${destination || '?'}`,
      }
    },
  },
})
