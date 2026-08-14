/*
 Seed para subir las opiniones reales de Google Maps a Sanity con sus imágenes descargadas.
 Ejecuta: npx tsx scripts/seed-google-reviews-v3.ts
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
  console.error('[seed:googleReviews] Faltan NEXT_PUBLIC_SANITY_PROJECT_ID o NEXT_PUBLIC_SANITY_DATASET')
  process.exit(1)
}
if (!token) {
  console.error('[seed:googleReviews] Falta SANITY_API_TOKEN con permisos de escritura')
  process.exit(1)
}

const client = createClient({ projectId, dataset, apiVersion, useCdn: false, token })

interface RawReview {
  name: string
  location?: string
  service?: string
  rating: number
  comment: string
  photoUrls?: string[]
  translations?: {
    en?: { location?: string; comment?: string; service?: string }
    fr?: { location?: string; comment?: string; service?: string }
  }
}

const GOOGLE_REVIEWS: RawReview[] = [
  {
    name: 'Anahi Veleizan',
    location: 'París, Francia',
    service: 'Traslados & Servicios',
    rating: 5,
    comment: 'Excelente servicio! Muchas gracias a Diego, Cristian, Alex y a Frank por brindarnos el mejor servicio.',
    photoUrls: [
      'https://lh3.googleusercontent.com/grass-cs/ACvplmNCjh6R_xj9xeyaLOcxyaDvz0u4VK3DDudaPMB090-q_Gkr85_vk2fGwHTMfUYhkubBmYrQzJBYVLgHpR6xXZih0s6uheGMNPq1rbeGAvwolL8PLP9HDRunwsFtAWcPNbmoak1S_9MSegI=w600-h450-p-k-no',
      'https://lh3.googleusercontent.com/grass-cs/ACvplmMmmU70DFNynNl0FGQnIltmAiW380GIoKtfbzAAvjfTmmY2BORvVl_H4sYHZi699-eCrBfALFEzX-h8DOKKv8shLaaizTM931rG0VcWDvcdcIJxa4-bbG8MxDISNkIDs0iBkeEr26RlLjLH=w600-h450-p-k-no',
      'https://lh3.googleusercontent.com/grass-cs/ACvplmOVbSB4kq-mxag-WQ11zNtKfsgHXAdDqGp_7Sa6hFSfpwnay7-W936MR7E8Fhe_2GXRD9XFZ_VjnYGHoSmqIxG5gwnqNmhFOWEDrdBFUU64NKC9Frs2j-9muFNrdZrc7SqMaPMZadyyKnuk=w600-h450-p-k-no',
      'https://lh3.googleusercontent.com/grass-cs/ACvplmMWiIsCcGbRT3HLcElaCKq7pQi9FNiR33lL22H5booAbj-JGEW0XfhmHuFiLejGZfkrdmchfuY4jmFGu9B6_hvW_mtYFbkZVBTxb_gHdiF9-e1OY9WlKUUC4Uc3HhYdMoW7hAhGQyguYKez=w600-h450-p-k-no',
    ],
    translations: {
      en: {
        location: 'Paris, France',
        comment: 'Excellent service! Many thanks to Diego, Cristian, Alex and Frank for providing us with the best service.',
        service: 'Transfers & Services',
      },
      fr: {
        location: 'Paris, France',
        comment: 'Service excellent ! Un grand merci à Diego, Cristian, Alex et Frank pour nous avoir offert le meilleur service.',
        service: 'Transferts & Services',
      },
    },
  },
  {
    name: 'Adriana Carrillo',
    location: 'Madrid, España',
    service: 'Tour a Brujas',
    rating: 5,
    comment: 'Excelente servicio. Nos llevaron a brujas y fue excelente todo. Confort, atención, puntualidad.',
    photoUrls: [
      'https://lh3.googleusercontent.com/grass-cs/ACvplmOGUIwS461mLnjhnYXDV63yiApuj9yJ4j-YnkLvpLn3o0lOVP0nUa4FSfMTCa8FlYLNN1Kms3rmcHvaa_ehoMsBr8PtMpSc2G_KLizO-3AMVVRQt9sxm-raRMjC5bIvyYOQ6pfRFC5faiY=w1200-h900-p-k-no',
    ],
    translations: {
      en: {
        location: 'Madrid, Spain',
        comment: 'Excellent service. They took us to Bruges and everything was excellent. Comfort, care, punctuality.',
        service: 'Bruges Tour',
      },
      fr: {
        location: 'Madrid, Espagne',
        comment: 'Service excellent. Ils nous ont emmenés à Bruges et tout était parfait. Confort, attention, ponctualité.',
        service: 'Excursion à Bruges',
      },
    },
  },
  {
    name: 'Sandra Giraldo',
    location: 'Colombia',
    service: 'Aeropuerto, Torre Eiffel & Sena',
    rating: 5,
    comment: 'Gracias a Redeservi, pudimos realizar varios traslados en la ciudad, sobre todo desde el aeropuerto. Conseguimos entradas a Torre Eiffel, Barquito por el Sena, un tour personalizado.',
    photoUrls: [
      'https://lh3.googleusercontent.com/grass-cs/ACvplmOZ-5jf4RwGoEVclI8rfxVm7-fDXPrzewmdALRdmenjIyuMAz-KP7uuY5YRR-xZDejx7YHVakN-5lybY5SzGwBstNiQMF8zKEysiU3OKYAeeLqRXy2RdVQf-1UTpbvmDQoLrYzCTKcVqRbI=w600-h450-p-k-no',
      'https://lh3.googleusercontent.com/grass-cs/ACvplmNFkFevnzkrg-gSYBofkhOmXqY5r_8zOkPIjae3I7xXdg6qNkYhRUltrpK1K3oaJn7a-Zi9AlQ0hyswi6EfKUvCtZA3kgx-LrNWRo3nSKZ2ZJkohVtUjc8JglOsY5uIx9gIylx8DFr_4plE=w600-h450-p-k-no',
      'https://lh3.googleusercontent.com/grass-cs/ACvplmMqGy_wF9QpX08ZTiWHQQRfn8cKS-7yrOq6LzHmlVtIPgGcxzWFvWbtIQIgl_hlLg3AEcLmW074otDw303BcOorDjWWnKNozIw-yYa8FgnCqb0WLQhWPZfNa4nSExUFKAQu4WiJ2jSAY8Of=w600-h450-p-k-no',
    ],
    translations: {
      en: {
        location: 'Colombia',
        comment: 'Thanks to Redeservi, we were able to make several transfers in the city, especially from the airport. We got tickets to Eiffel Tower, Seine Boat Cruise, a personalized tour.',
        service: 'Airport, Eiffel Tower & Seine Cruise',
      },
      fr: {
        location: 'Colombie',
        comment: 'Grâce à Redeservi, nous avons effectué plusieurs transferts dans la ville, notamment depuis l\'aéroport. Nous avons obtenu des billets pour la Tour Eiffel, Croisière sur la Seine, un tour personnalisé.',
        service: 'Aéroport, Tour Eiffel & Seine',
      },
    },
  },
  {
    name: 'marcio castro',
    location: 'Brasil',
    service: 'Tour París',
    rating: 5,
    comment: 'Excelente tour … hermosos lugares. Puntualidad perfecta y amabilidad. Súper recomendado.',
    photoUrls: [
      'https://lh3.googleusercontent.com/grass-cs/ACvplmP_0kCjdyV_fREfZk8ywFjfOmnJnR9GwamLEgjNqj7DUf3i9SgOTG7roTm4snX0UdGfgNrSmwMbxORTAncB_nM3owmhfKBMemO7arbG8L4t-VQqLuolxS6ZeW37WVgXZTudEtQa791L25yl=w1200-h900-p-k-no',
    ],
    translations: {
      en: {
        location: 'Brazil',
        comment: 'Excellent tour ... beautiful places. Perfect punctuality and kindness. Highly recommended.',
        service: 'Paris Tour',
      },
      fr: {
        location: 'Brésil',
        comment: 'Excellente visite ... des endroits magnifiques. Ponctualité parfaite et gentillesse. Super recommandé.',
        service: 'Visite de Paris',
      },
    },
  },
  {
    name: 'Ana Laura Vazquez',
    location: 'México',
    service: 'París → Mont Saint-Michel',
    rating: 5,
    comment: 'Redeservi nos llevó de París a Normandia a visitar el Monte San Michel, es un lugar bellísimo y se portaron super bien, nos orientaron y apoyaron en todo momento. Un privilegio contar con su valioso apoyo.',
    photoUrls: [
      'https://lh3.googleusercontent.com/grass-cs/ACvplmMXdWch_Ff7sMs5UzUwCYKXkIzwx0i6Y8r3mGOkRNfaA2U0mp7k-GSOLuiuaAcfDzl-d288hBsDqrz5Fk-6HGbzF7NmKyKtz831DQ6WykuA--tBZuhv1NZokOkKxwxOMalT-RiRtqip0UKY=w1200-h900-p-k-no',
    ],
    translations: {
      en: {
        location: 'Mexico',
        comment: 'Redeservi took us from Paris to Normandy to visit Mont Saint-Michel, it is a gorgeous place and they took great care of us, guiding and helping us at all times. A privilege to have their support.',
        service: 'Paris → Mont Saint-Michel',
      },
      fr: {
        location: 'Mexique',
        comment: 'Redeservi nous a emmenés de Paris en Normandie pour visiter le Mont Saint-Michel, un endroit magnifique et ils ont été super attentionnés, nous guidant et nous aidant à tout moment.',
        service: 'Paris → Mont Saint-Michel',
      },
    },
  },
  {
    name: 'ISARIS AGUILAR',
    location: 'México',
    service: 'Tour Escala en París',
    rating: 5,
    comment: '🤩Hola, Mi esposo y yo somos de México, hicimos escala en París por unas horas, gracias a Dios contacté a Redeservi, quedamos muy satisfechos con el tour, el chofer es una persona muy amable y nos explicó todo sobre los lugares que visitamos.',
    photoUrls: [
      'https://lh3.googleusercontent.com/grass-cs/ACvplmMv_QMlZGD4fSaWe_cGZ-tzOsIk9iGIpy7M8fxNpuFxvvkK6YAHiZ1I3t1WBZpeeCySbQ4udNjgFZKCNofzwYaKQ6Tnd7GgXO7S8NRA6tmoHNYYiHwlmyfM8h5ZxFh8IJLUFvxHRV53Ll5o=w1200-h900-p-k-no',
    ],
    translations: {
      en: {
        location: 'Mexico',
        comment: 'Hello! My husband and I are from Mexico, we had a layover in Paris for a few hours. We contacted Redeservi and were very satisfied with the tour, the driver was very kind and explained everything.',
        service: 'Paris Layover Tour',
      },
      fr: {
        location: 'Mexique',
        comment: 'Bonjour ! Mon mari et moi venons du Mexique, nous avons fait une escale de quelques heures à Paris. Très satisfaits du tour, le chauffeur était très gentil et nous a tout expliqué.',
        service: 'Tour Escale à Paris',
      },
    },
  },
  {
    name: 'Hellen Vargas',
    location: 'Costa Rica',
    service: 'Tour en Español',
    rating: 5,
    comment: 'Muy bonita experiencia, el tour en español muy buena explicación. El conductor responsable y atento, muy recomendado.',
    photoUrls: [
      'https://lh3.googleusercontent.com/grass-cs/ACvplmNv8fIgcNs4yNhxzetyOP9ZiOtDX0v2CI_CCsNyeecSsthQrc21zwRCwOypWV79jk69m-7A37iXOhXhm1rRjMBu6_ZgVKyiX-aKdb9AAfDUJAgth40zwxNQOHkn5gQVniaZQxCh2L-bUTk=w1200-h900-p-k-no',
    ],
    translations: {
      en: {
        location: 'Costa Rica',
        comment: 'Very nice experience, Spanish tour with great explanation. The driver was responsible and attentive, highly recommended.',
        service: 'Spanish Paris Tour',
      },
      fr: {
        location: 'Costa Rica',
        comment: 'Très belle expérience, visite en espagnol avec de très bonnes explications. Chauffeur responsable et attentionné, très recommandé.',
        service: 'Tour de Paris',
      },
    },
  },
  {
    name: 'enrique soria',
    location: 'España',
    service: 'Traslado al Aeropuerto',
    rating: 5,
    comment: 'Excelente servicio, teníamos que salir del Airbnb en la madrugada para llegar al aeropuerto y esta opción es muy segura, la recomiendo muchísimo.',
    photoUrls: [
      'https://lh3.googleusercontent.com/grass-cs/ACvplmPfOFnTIWRGmNjL4-BSCVIguz5yF1T6Z7NsNsH_LbnuiGZ52oW7dJ85N0LUFaM_cLWRhm3I_axUNueQRLfk5d5Mgd6KlzO6Itc00DBi3xzMnkmk_s2ivuSVmZvkT33lbwbzKk3hCbwz76M=w1200-h900-p-k-no',
    ],
    translations: {
      en: {
        location: 'Spain',
        comment: 'Excellent service, we had to leave the Airbnb at dawn to get to the airport and this option is very safe, I highly recommend it.',
        service: 'Airport Transfer',
      },
      fr: {
        location: 'Espagne',
        comment: 'Service excellent, nous devions quitter l\'Airbnb à l\'aube pour rejoindre l\'aéroport et cette option est très sûre, je la recommande vivement.',
        service: 'Transfert Aéroport',
      },
    },
  },
  {
    name: 'Viviana Gomez',
    location: 'Argentina',
    service: 'Traslados París',
    rating: 5,
    comment: 'Excelente y super confiables! Luego de haber sido estafada por una "supuesta" empresa, di con Redeservi París con mucha desconfianza y realmente fueron espectaculares. Los recomiendo plenamente, hablan español, son muy puntuales y serviciales. Excelente servicio!',
    translations: {
      en: {
        location: 'Argentina',
        comment: 'Excellent and super reliable! After having a bad experience with another company, I found Redeservi Paris and they were truly spectacular. I fully recommend them, they speak Spanish, are punctual and helpful.',
        service: 'Paris Transfers',
      },
      fr: {
        location: 'Argentine',
        comment: 'Excellent et super fiable ! Après avoir eu une mauvaise expérience ailleurs, j\'ai trouvé Redeservi Paris et ils étaient vraiment spectaculaires. Ponctuels, serviables, service parfait !',
        service: 'Transferts Paris',
      },
    },
  },
  {
    name: 'Inma Mora',
    location: 'España',
    service: 'Traslados a Disney',
    rating: 5,
    comment: 'Empresa súper recomendable, desde el primer momento en que contacté con Frank para los traslados a Disney, el trato que nos dio, la puntualidad, la organización, todo perfecto, sin lugar a dudas, si volvemos, serán ellos los que volvamos a contratar!!',
    translations: {
      en: {
        location: 'Spain',
        comment: 'Super recommendable company, from the first moment I contacted Frank for the transfers to Disney, the treatment, punctuality, and organization were all perfect. Without a doubt we will hire them again!!',
        service: 'Disney Transfers',
      },
      fr: {
        location: 'Espagne',
        comment: 'Entreprise super recommandable, dès le premier contact pour les transferts vers Disney, l\'accueil, la ponctualité, l\'organisation, tout était parfait ! Nous ferons de nouveau appel à eux !',
        service: 'Transferts Disney',
      },
    },
  },
  {
    name: 'Irma Martinez Hernandez',
    location: 'México',
    service: 'Aeropuerto, París, Brujas & Disney',
    rating: 5,
    comment: 'Contraté los servicios de REDESERVI por recomendación de una amiga y la verdad que me agradó mucho, todo en español, fueron por nosotros al aeropuerto, nos hicieron un tour en París, también nos llevaron a Brujas y a Disneylandia, fueron varios servicios. Diego y Frank los mejores!!!!',
    translations: {
      en: {
        location: 'Mexico',
        comment: 'I booked REDESERVI by a friend\'s recommendation and I really liked it, everything in Spanish, airport pickup, Paris tour, Bruges and Disneyland. Diego and Frank are the best!!!!',
        service: 'Airport, Paris, Bruges & Disney',
      },
      fr: {
        location: 'Mexique',
        comment: 'J\'ai réservé les services de REDESERVI sur recommandation d\'une amie. Tout était parfait, accueil aéroport, visite de Paris, Bruges et Disneyland. Diego et Frank sont les meilleurs !',
        service: 'Aéroport, Paris, Bruges & Disney',
      },
    },
  },
  {
    name: 'Ana Gracia',
    location: 'España',
    service: 'Orly → Disneyland',
    rating: 5,
    comment: 'Todo super bien!!! Contraté con ellos para el traslado de Orly a Disneyland y todo perfecto, muy amable. Los recomiendo 100%',
    translations: {
      en: {
        location: 'Spain',
        comment: 'Everything went super well! I booked them for the transfer from Orly to Disneyland and everything was perfect and very friendly. 100% recommended.',
        service: 'Orly → Disneyland',
      },
      fr: {
        location: 'Espagne',
        comment: 'Tout s\'est super bien passé ! Transfert d\'Orly à Disneyland parfait et chauffeur très aimable. Je recommande à 100%.',
        service: 'Orly → Disneyland',
      },
    },
  },
  {
    name: 'matias santibañez',
    location: 'Chile',
    service: 'Van 6 Pasajeros con Niños',
    rating: 5,
    comment: 'Fuimos un grupo de 6 pasajeros con niños y uso de alzadores. Muy buen servicio en traslados, comunicación expedita. Recomendado para París.',
    translations: {
      en: {
        location: 'Chile',
        comment: 'We were a group of 6 passengers with children and booster seats. Very good transfer service, quick communication. Recommended for Paris.',
        service: 'Van 6 Passengers with Kids',
      },
      fr: {
        location: 'Chili',
        comment: 'Nous étions un groupe de 6 personnes avec enfants et rehausseurs. Très bon service de transfert, communication rapide. Recommandé pour Paris.',
        service: 'Van 6 Passagers avec Enfants',
      },
    },
  },
  {
    name: 'Silvia Garcia Sánchez',
    location: 'España',
    service: 'Traslado Aeropuerto',
    rating: 5,
    comment: 'Una experiencia excelente, un trato y una atención inmejorable, muy atentos a tus horarios de vuelos para recogidas y siempre recordándote la hora para recogerte, todo muy fácil con ellos, y una amabilidad excelente, y buen precio, recomendable 100%. Ha sido un placer, volveré a contactar con vosotros en mi próximo viaje.',
    translations: {
      en: {
        location: 'Spain',
        comment: 'An excellent experience, unbeatable attention, attentive to flight schedules and friendly reminders, great price and 100% recommended.',
        service: 'Airport Transfer',
      },
      fr: {
        location: 'Espagne',
        comment: 'Une expérience excellente, accueil impeccable, très attentifs aux horaires de vol, grande gentillesse et bon prix. Recommandé à 100%.',
        service: 'Transfert Aéroport',
      },
    },
  },
  {
    name: 'Leti Alonso',
    location: 'España',
    service: 'Tour París Nocturno 3h',
    rating: 5,
    comment: 'Traslados perfectos! Hicimos tour por París de 3 horas, el conductor Diego muy amable, nos explicó sobre monumentos y detalles históricos de París, dejó la torre para el final para verla de noche iluminada y fue perfecto.',
    translations: {
      en: {
        location: 'Spain',
        comment: 'Perfect transfers! We did a 3-hour tour of Paris, the driver Diego was very kind, explained monuments and history, and saved the illuminated Eiffel Tower for the end.',
        service: 'Paris Night Tour 3h',
      },
      fr: {
        location: 'Espagne',
        comment: 'Transferts parfaits ! Tour de 3 heures à Paris avec Diego, très aimable, explications historiques et la Tour Eiffel illuminée pour finir en beauté.',
        service: 'Visite Nocturne 3h',
      },
    },
  },
  {
    name: 'danae astargo',
    location: 'Chile',
    service: 'Tour a Brujas',
    rating: 5,
    comment: 'Quiero agradecer el excelente servicio. Mi mamá y mi tía realizaron un tour de un día a Brujas y tuvieron una muy buena experiencia. Todo el equipo fue muy amable y atento en todo momento.',
    translations: {
      en: {
        location: 'Chile',
        comment: 'I want to thank the excellent service. My mom and aunt took a day tour to Bruges and had a wonderful experience. The team was friendly and attentive.',
        service: 'Bruges Day Tour',
      },
      fr: {
        location: 'Chili',
        comment: 'Je tiens à remercier pour l\'excellent service. Ma mère et ma tante ont fait une excursion d\'une journée à Bruges et ont passé un merveilleux moment.',
        service: 'Excursion à Bruges',
      },
    },
  },
  {
    name: 'Pasusu Pazuzu',
    location: 'México',
    service: 'Traslado Aeropuerto',
    rating: 5,
    comment: 'Un gran servicio, los felicito y recomiendo. Nosotros tuvimos un problema con las maletas en el aeropuerto y el chofer nos esperó durante 2 horas de manera gentil y sin recargos. Yo recomiendo mucho esta empresa.',
    translations: {
      en: {
        location: 'Mexico',
        comment: 'Great service, highly recommend. We had luggage delay issues at the airport and the driver kindly waited 2 hours without extra charge.',
        service: 'Airport Transfer',
      },
      fr: {
        location: 'Mexique',
        comment: 'Super service, je recommande vivement. Nous avons eu un retard de bagages à l\'aéroport et le chauffeur nous a gentiment attendus 2 heures sans supplément.',
        service: 'Transfert Aéroport',
      },
    },
  },
  {
    name: 'Melissa Fiallo',
    location: 'Ecuador',
    service: 'Aeropuerto & Tour París 6h',
    rating: 5,
    comment: 'Excelente experiencia con REDESERVI PARIS. Desde el primer contacto para organizar mis reservas hasta el traslado desde el aeropuerto y el tour privado de 6 horas, todo fue impecable. Quiero agradecer especialmente a Frank y Diego por su atención.',
    translations: {
      en: {
        location: 'Ecuador',
        comment: 'Excellent experience with REDESERVI PARIS. From initial contact to arrange bookings to airport transfer and 6h private tour, everything was flawless.',
        service: 'Airport & 6h Private Tour',
      },
      fr: {
        location: 'Équateur',
        comment: 'Excellente expérience avec REDESERVI PARIS. De la réservation au transfert aéroport et visite privée de 6 heures, tout était impeccable.',
        service: 'Aéroport & Visite Privée 6h',
      },
    },
  },
  {
    name: 'Mar Camacho Llamas',
    location: 'España',
    service: 'Traslado Privado',
    rating: 5,
    comment: 'Magnífico servicio y buen trato. Buenos precios, incluso se adaptaron a un cambio de hora en el último viaje. Muchas gracias volveremos a contar con ustedes.',
    translations: {
      en: {
        location: 'Spain',
        comment: 'Magnificent service and great treatment. Good prices, they even adapted to a last minute time change. Thank you very much.',
        service: 'Private Transfer',
      },
      fr: {
        location: 'Espagne',
        comment: 'Service magnifique et très bon accueil. Bons prix, ils se sont même adaptés à un changement d\'horaire de dernière minute.',
        service: 'Transfert Privé',
      },
    },
  },
  {
    name: 'Kathe Insignares',
    location: 'Colombia',
    service: 'Traslados París',
    rating: 5,
    comment: 'Super responsables, los carros en perfecto estado, los usé para 2 transportes y fue fantástico, cero estrés ni preocupaciones, están diseñados para ser los mejores anfitriones.',
    translations: {
      en: {
        location: 'Colombia',
        comment: 'Super responsible, vehicles in perfect condition, used them for 2 rides and it was fantastic, zero stress.',
        service: 'Paris Transfers',
      },
      fr: {
        location: 'Colombie',
        comment: 'Super responsables, voitures en parfait état, utilisé pour 2 trajets, zéro stress et accueil au top.',
        service: 'Transferts Paris',
      },
    },
  },
  {
    name: 'Cinthia Sandoval',
    location: 'México',
    service: 'Van Familiar 5 Pasajeros',
    rating: 5,
    comment: 'Muy buena opción de traslados de grupos grandes, en nuestro caso familia de 5 y todos con dos maletas rumbo al aeropuerto, cómodo, seguro y puntual.',
    translations: {
      en: {
        location: 'Mexico',
        comment: 'Great option for large groups, in our case a family of 5 with 2 bags each to the airport, comfortable, safe and punctual.',
        service: 'Family Van 5 Passengers',
      },
      fr: {
        location: 'Mexique',
        comment: 'Très bonne option pour les groupes, famille de 5 avec bagages vers l\'aéroport, confortable, sûr et ponctuel.',
        service: 'Van Familial 5 Passagers',
      },
    },
  },
  {
    name: 'Aryellis donnabella',
    location: 'España',
    service: 'Traslado Privado',
    rating: 5,
    comment: 'El servicio de transporte fue muy satisfactorio. El conductor llegó puntual, fue amable y condujo de manera segura durante todo el trayecto. El vehículo estaba limpio y en buen estado. Muchas gracias a Frank y Cristian.',
    translations: {
      en: {
        location: 'Spain',
        comment: 'The transport service was very satisfactory. The driver arrived on time, was kind and drove safely. The vehicle was clean and comfortable. Thanks to Frank and Cristian.',
        service: 'Private Transfer',
      },
      fr: {
        location: 'Espagne',
        comment: 'Service de transport très satisfaisant. Chauffeur ponctuel, aimable et conduite sûre. Véhicule propre et agréable. Merci à Frank et Cristian.',
        service: 'Transfert Privé',
      },
    },
  },
]

async function downloadAndUploadImage(url: string, filename: string) {
  try {
    const res = await fetch(url)
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    const arrayBuffer = await res.arrayBuffer()
    const buffer = Buffer.from(arrayBuffer)
    const asset = await client.assets.upload('image', buffer, {
      filename: `${filename}.jpg`,
      contentType: 'image/jpeg',
    })
    return asset
  } catch (err) {
    console.error(`❌ Error descargando/subiendo imagen ${url}:`, err)
    return null
  }
}

async function run() {
  console.log('🚀 Iniciando subida de opiniones de Google Maps a Sanity...')

  // 1. Limpiar userTestimonial anteriores si existen
  try {
    console.log('🧹 Limpiando testimonios antiguos de usuarios...')
    await client.delete({ query: '*[_type == "userTestimonial"]' })
    console.log('✅ Documentos userTestimonial limpiados.')
  } catch (e) {
    console.warn('Advertencia al limpiar userTestimonial:', e)
  }

  // 2. Procesar cada testimonio y subir sus imágenes a Sanity
  const processedTestimonials = []

  for (let i = 0; i < GOOGLE_REVIEWS.length; i++) {
    const r = GOOGLE_REVIEWS[i]
    console.log(`\n📸 [${i + 1}/${GOOGLE_REVIEWS.length}] Procesando opinión de "${r.name}"...`)

    const uploadedImages = []
    if (r.photoUrls && r.photoUrls.length > 0) {
      for (let pIdx = 0; pIdx < r.photoUrls.length; pIdx++) {
        const photoUrl = r.photoUrls[pIdx]
        const cleanName = r.name.toLowerCase().replace(/[^a-z0-9]/g, '_')
        const asset = await downloadAndUploadImage(photoUrl, `review_${cleanName}_${pIdx + 1}`)
        if (asset) {
          uploadedImages.push({
            _type: 'image',
            _key: `img_${Date.now()}_${pIdx}`,
            asset: {
              _type: 'reference',
              _ref: asset._id,
            },
          })
          console.log(`   ✅ Foto ${pIdx + 1}/${r.photoUrls.length} subida a Sanity Asset ID: ${asset._id}`)
        }
      }
    }

    const item: any = {
      _type: 'testimonialItem',
      _key: `testimonial-${i + 1}`,
      name: r.name,
      location: r.location || '',
      service: r.service || '',
      rating: r.rating,
      comment: r.comment,
      translations: r.translations,
    }

    if (uploadedImages.length > 0) {
      item.images = uploadedImages
      item.avatar = uploadedImages[0]
    }

    processedTestimonials.push(item)
  }

  // 3. Crear o reemplazar la sección 'testimonialsSection' en Sanity
  console.log('\n💾 Guardando testimonios en el documento testimonialsSection de Sanity...')
  const sectionDoc = {
    _type: 'testimonialsSection',
    _id: 'testimonialsSection',
    title: 'Lo que Dicen Nuestros Clientes',
    subtitle: 'Opiniones reales de viajeros que confían en nuestro servicio de transporte privado y tours en París.',
    testimonials: processedTestimonials,
    translations: {
      en: {
        title: 'What Our Clients Say',
        subtitle: 'Real reviews from travelers who trust our private transfer and tour services in Paris.',
      },
      fr: {
        title: 'Ce que Disent Nos Clients',
        subtitle: 'Avis réels de voyageurs qui font confiance à nos services de transfert privé et d\'excursions à Paris.',
      },
    },
  }

  const result = await client.createOrReplace(sectionDoc)
  console.log('🎉 ¡Testimonios subidos con éxito a Sanity! ID:', result._id)
  console.log(`Total de testimonios guardados: ${processedTestimonials.length}`)
}

run().catch((err) => {
  console.error('❌ Error fatal en el script:', err)
  process.exit(1)
})
