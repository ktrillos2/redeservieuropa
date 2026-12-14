import type {StructureResolver} from 'sanity/structure'

// https://www.sanity.io/docs/structure-builder-cheat-sheet
export const structure: StructureResolver = (S) =>
  S.list()
    .title('Contenido')
    .items([
      // Hero / Sección Principal al inicio
      S.listItem()
        .title('Sección Principal')
        .id('hero')
        .child(
          S.editor()
            .id('heroEditor')
            .schemaType('hero')
            .documentId('hero')
        ),
      // Singleton for General Info
      S.listItem()
        .title('Información General')
        .id('generalInfo')
        .child(
          S.editor()
            .id('generalInfoEditor')
            .schemaType('generalInfo')
            .documentId('generalInfo')
        ),
      // Singleton Header
      S.listItem()
        .title('Header')
        .id('header')
        .child(
          S.editor()
            .id('headerEditor')
            .schemaType('header')
            .documentId('header')
        ),
      // Singleton Tours Section
      S.listItem()
        .title('Sección: Nuestros Tours')
        .id('toursSection')
        .child(
          S.editor()
            .id('toursSectionEditor')
            .schemaType('toursSection')
            .documentId('toursSection')
        ),
      // Singleton Transfers Section Content (usar ID único distinto al _id del doc para evitar colisión)
      S.listItem()
        .title('Sección: Traslados (Contenido)')
        .id('transfersSectionContentSingleton')
        .child(
          S.editor()
            .id('transfersSectionContentEditor')
            .schemaType('transfersSectionContent')
            .documentId('transfersSectionContent')
        ),
      // Singleton Testimonials Section
      S.listItem()
        .title('Sección: Testimonios')
        .id('testimonialsSection')
        .child(
          S.editor()
            .id('testimonialsSectionEditor')
            .schemaType('testimonialsSection')
            .documentId('testimonialsSection')
        ),
      // Singleton Contact Section
      S.listItem()
        .title('Sección: Contáctanos')
        .id('contactSection')
        .child(
          S.editor()
            .id('contactSectionEditor')
            .schemaType('contactSection')
            .documentId('contactSection')
        ),
      // Singleton Footer Section
      S.listItem()
        .title('Sección: Footer')
        .id('footerSection')
        .child(
          S.editor()
            .id('footerSectionEditor')
            .schemaType('footerSection')
            .documentId('footerSection')
        ),
      // Solicitudes del formulario /reservas
      S.listItem()
        .title('Solicitudes de reserva (/reservas)')
        .id('bookingRequests')
        .child(
          S.documentTypeList('bookingRequest')
            .title('Solicitudes de reserva')
            .defaultOrdering([{ field: 'createdAt', direction: 'desc' }])
        ),
      // Pedidos
      S.listItem()
        .title('Pedidos')
        .id('orders')
        .child(
          S.documentTypeList('order')
            .title('Pedidos')
        ),
      // Plantillas de WhatsApp
      S.listItem()
        .title('WhatsApp – Plantillas')
        .id('whatsappTemplates')
        .child(
          S.documentTypeList('whatsappTemplate')
            .title('Plantillas de WhatsApp')
        ),
      // Usuarios para Mensajes
      S.listItem()
        .title('Usuarios – Mensajes')
        .id('messageUsers')
        .child(
          S.documentTypeList('messageUser')
            .title('Usuarios de Mensajes')
        ),
      S.divider(),
      // Tours, Traslados y Eventos
      S.listItem()
        .title('Tours')
        .id('toursList')
        .child(
          S.documentTypeList('tour')
            .title('Tours')
        ),
      S.listItem()
        .title('Traslados')
        .id('transfersList')
        .child(
          S.documentTypeList('transfers')
            .title('Traslados')
        ),
      S.listItem()
        .title('Eventos')
        .id('eventsList')
        .child(
          S.documentTypeList('events')
            .title('Eventos')
        ),
      S.divider(),
      // Fallback: other document lists (excluir singletons para evitar IDs duplicados)
    ...S.documentTypeListItems().filter((item) => ![
      'generalInfo','header','toursSection','testimonialsSection','contactSection','footerSection','hero','transfersSectionContent','order',
      // Evitar duplicados: ya tenemos entradas dedicadas para estos
      'whatsappTemplate','messageUser','transfers','events','event','tour','bookingRequest'
    ].includes(item.getId() || '')),
    ])
