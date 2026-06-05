// ─── Itinerary UI Translation Dictionary ──────────────────────────────────────
//
// Covers every static label string in ItineraryDetail.tsx (both Simple and
// Detailed preview tabs). Content fields (itinerary names, descriptions, etc.)
// are NOT translated here — they display exactly as the operator entered them.
//
// Usage:
//   import { t, type Language } from '@/utils/translations';
//   t('departure', 'es')  →  "Salida"

export type Language = 'en' | 'es';

const TRANSLATIONS = {
  // ── Navigation / Toolbar ──────────────────────────────────────────────────
  backToItineraries: { en: 'Back to Itineraries', es: 'Volver a Itinerarios' },
  exportAsImage:     { en: 'Export as Image',     es: 'Exportar como Imagen' },
  generating:        { en: 'Generating...',        es: 'Generando...' },
  exportToPDF:       { en: 'Export to PDF',        es: 'Exportar a PDF' },
  generatingPDF:     { en: 'Generating PDF...',    es: 'Generando PDF...' },
  loading:           { en: 'Loading Itinerary...', es: 'Cargando Itinerario...' },

  // ── Tab Switcher ──────────────────────────────────────────────────────────
  simplePreview:   { en: 'Simple Preview',   es: 'Vista Simple'    },
  detailedPreview: { en: 'Detailed Preview', es: 'Vista Detallada' },

  // ── Language Toggle ───────────────────────────────────────────────────────
  languageToggleLabel: { en: 'Español', es: 'English' },

  // ── Simple Tab — Header Meta ──────────────────────────────────────────────
  departure:  { en: 'Departure:',  es: 'Salida:'   },
  arrival:    { en: 'Arrival:',    es: 'Llegada:'  },
  guests:     { en: 'Guests',      es: 'Huéspedes' },
  totalTrip:  { en: 'Total Trip:', es: 'Total del Viaje:' },
  pps:        { en: 'PPS',         es: 'PPP'       },
  startsAt:   { en: 'starts at',   es: 'desde'     },

  // ── Simple Tab — Activity Table Headers ───────────────────────────────────
  timeHeader:     { en: 'TIME:',     es: 'HORA:'      },
  activityHeader: { en: 'ACTIVITY:', es: 'ACTIVIDAD:' },
  notesHeader:    { en: 'NOTES:',    es: 'NOTAS:'     },

  // ── Simple Tab — Day Label Overlay ────────────────────────────────────────
  day: { en: 'DAY', es: 'DÍA' },

  // ── Detailed Tab — Prepared For ───────────────────────────────────────────
  preparedFor: { en: 'PREPARED FOR:', es: 'PREPARADO PARA:' },

  // ── Detailed Tab — Day Label ──────────────────────────────────────────────
  dayLabel: { en: 'DAY', es: 'DÍA' },

  // ── Detailed Tab — Section Headings ──────────────────────────────────────
  mainDestination:    { en: 'MAIN DESTINATION', es: 'DESTINO PRINCIPAL'  },
  todaysDestination:  { en: "Today's Destination", es: 'Destino de Hoy'  },
  wildlifeAttractions:{ en: 'Wildlife & Attractions', es: 'Vida Silvestre y Atracciones' },
  dailyHighlights:    { en: 'DAILY HIGHLIGHTS', es: 'MOMENTOS DEL DÍA'  },
  stayHere:           { en: 'STAY HERE',        es: 'ALOJAMIENTO'        },
  mealsAndDrinks:     { en: 'MEALS & DRINKS',   es: 'COMIDAS Y BEBIDAS'  },

  // ── Detailed Tab — Meals ─────────────────────────────────────────────────
  breakfast: { en: 'Breakfast', es: 'Desayuno' },
  lunch:     { en: 'Lunch',     es: 'Almuerzo' },
  dinner:    { en: 'Dinner',    es: 'Cena'     },
  drinkingWaterIncluded:     { en: 'Drinking water included',   es: 'Agua potable incluida'   },
  otherDrinksNotIncluded:    { en: 'Other drinks not included', es: 'Otras bebidas no incluidas' },

  // ── Detailed Tab — Accommodation Fallback Description ────────────────────
  accomFallbackDesc: {
    en: 'A premium stay carefully selected to match the tone of your adventure.',
    es: 'Una estadía premium cuidadosamente seleccionada para complementar su aventura.',
  },

  // ── Detailed Tab — Day Description Fallback ──────────────────────────────
  dayDescFallback: {
    en: 'Enjoy a wonderful day filled with carefully selected activities designed around your preferences. Experience the best the location has to offer with our expert guides.',
    es: 'Disfrute de un día maravilloso lleno de actividades cuidadosamente seleccionadas según sus preferencias. Experimente lo mejor que el destino tiene para ofrecer con nuestros guías expertos.',
  },
} as const;

type TranslationKey = keyof typeof TRANSLATIONS;

/**
 * Look up a UI label in the requested language.
 * Falls back to English if the key is missing (should not happen in practice).
 */
export function t(key: TranslationKey, lang: Language): string {
  return TRANSLATIONS[key]?.[lang] ?? TRANSLATIONS[key]?.en ?? key;
}

// ─── Icon Name Translations ──────────────────────────────────────────────────
// Maps English icon names to Spanish for TravelIconDisplay in the detailed view.
const ICON_NAMES_ES: Record<string, string> = {
  // Big 5 & Large Mammals
  'Lion': 'León',
  'Elephant': 'Elefante',
  'Leopard': 'Leopardo',
  'Cape Buffalo': 'Búfalo Cafre',
  'Rhinoceros': 'Rinoceronte',
  'Hippopotamus': 'Hipopótamo',
  'Giraffe': 'Jirafa',
  'Zebra': 'Cebra',
  'Wildebeest': 'Ñu',
  'Spotted Hyena': 'Hiena Manchada',
  'African Wild Dog': 'Licaón',
  'Camel': 'Camello',
  'Wild Donkey': 'Asno Salvaje',
  'Horse': 'Caballo',
  'White Rhino': 'Rinoceronte Blanco',
  'Black Rhino': 'Rinoceronte Negro',
  'Bush Elephant': 'Elefante de Sabana',
  'Forest Elephant': 'Elefante de Bosque',
  'Pygmy Hippo': 'Hipopótamo Pigmeo',
  'Manatee': 'Manatí',
  'Walrus': 'Morsa',
  'Seal': 'Foca',
  'Ox': 'Buey',
  'Yak': 'Yak',
  // Antelopes & Herbivores
  'Impala': 'Impala',
  'Kudu': 'Kudú',
  'Gazelle': 'Gacela',
  'Warthog': 'Jabalí Verrugoso',
  'Bushbuck': 'Antílope Chico',
  'Waterbuck': 'Antílope Acuático',
  'Hartebeest': 'Alcelafo',
  'Eland': 'Eland',
  'Oryx': 'Órice',
  'Topi': 'Topi',
  'Dik-dik': 'Dik-dik',
  'Klipspringer': 'Saltarrocas',
  'Duiker': 'Duiker',
  'Reedbuck': 'Antílope de los Cañaverales',
  'Puku': 'Puku',
  'Lechwe': 'Lechwe',
  'Sitatunga': 'Sitatunga',
  'Bushpig': 'Jabalí de Arbusto',
  'Giant Forest Hog': 'Jabalí Gigante de Bosque',
  'Hyrax': 'Daman',
  // Primates
  'Mountain Gorilla': 'Gorila de Montaña',
  'Chimpanzee': 'Chimpancé',
  'Bonobo': 'Bonobo',
  'Olive Baboon': 'Papión Oliva',
  'Colobus Monkey': 'Colobo',
  'Vervet Monkey': 'Mono Vervet',
  'Blue Monkey': 'Mono Azul',
  'Red-tailed Monkey': 'Mono de Cola Roja',
  "L'Hoest's Monkey": 'Mono de Hoest',
  'Golden Monkey': 'Mono Dorado',
  'Patas Monkey': 'Mono Patas',
  'Grey-cheeked Mangabey': 'Mangabey de Mejillas Grises',
  'Bushbaby': 'Gálago',
  'Potto': 'Poto',
  'Lemur': 'Lémur',
  // Birds
  'Ostrich': 'Avestruz',
  'Shoebill Stork': 'Cigüeña Picozapato',
  'Grey Crowned Crane': 'Grulla Coronada',
  'Fish Eagle': 'Águila Pescadora',
  'Vulture': 'Buitre',
  'Kingfisher': 'Martín Pescador',
  'Hornbill': 'Cálao',
  'Great Blue Turaco': 'Turaco Azul',
  'African Wood Owl': 'Búho Africano',
  'Pelican': 'Pelícano',
  'Flamingo': 'Flamenco',
  'Marabou Stork': 'Marabú',
  'Goliath Heron': 'Garza Goliat',
  'Hadada Ibis': 'Íbis Hadada',
  'Weaver Bird': 'Tejedor',
  'Sunbird': 'Suimanga',
  'Bee-eater': 'Abejaruco',
  'Lilac-breasted Roller': 'Carraca Lila',
  'Hoopoe': 'Abubilla',
  'Secretary Bird': 'Pájaro Secretario',
  'Kori Bustard': 'Avutarda Kori',
  'Helmeted Guineafowl': 'Pintada Común',
  'Francolin': 'Francolín',
  'Wild Turkey': 'Pavo Salvaje',
  'Grey Parrot': 'Loro Gris',
  'Woodpecker': 'Pájaro Carpintero',
  'Swallow': 'Golondrina',
  'Green Pigeon': 'Paloma Verde',
  'Peregrine Falcon': 'Halcón Peregrino',
  'Bateleur Eagle': 'Águila Bateleur',
  // Reptiles & Amphibians
  'Nile Crocodile': 'Cocodrilo del Nilo',
  'Monitor Lizard': 'Varanus',
  'African Python': 'Pitón Africana',
  'Forest Cobra': 'Cobra de Bosque',
  'Gaboon Viper': 'Víbora Gabón',
  'Black Mamba': 'Mamba Negra',
  'Chameleon': 'Camaleón',
  'Leopard Tortoise': 'Tortuga Leopardo',
  'Sea Turtle': 'Tortuga Marina',
  'Gecko': 'Geco',
  'Bullfrog': 'Rana Toro',
  'Common Toad': 'Sapo Común',
  'Skink': 'Eslizón',
  'Red-headed Agama': 'Agama Cabecirroja',
  'Terrapin': 'Galápago',
  // Insects & Arachnids
  'Butterfly': 'Mariposa',
  'Dragonfly': 'Libélula',
  'Dung Beetle': 'Escarabajo Pelotero',
  'Honey Bee': 'Abeja Melífera',
  'Termite': 'Termita',
  'Safari Ant': 'Hormiga Safari',
  'Baboon Spider': 'Tarántula Africana',
  'Scorpion': 'Escorpión',
  'Grasshopper': 'Saltamontes',
  'Praying Mantis': 'Mantis Religiosa',
  'Moth': 'Polilla',
  'Tsetse Fly': 'Mosca Tsetsé',
  'Mosquito': 'Mosquito',
  'Caterpillar': 'Oruga',
  'Giant Snail': 'Caracol Gigante',
  // Marine Life
  'Humpback Whale': 'Ballena Jorobada',
  'Dolphin': 'Delfín',
  'Shark': 'Tiburón',
  'Manta Ray': 'Manta Raya',
  'Cichlid': 'Cíclido',
  'Crab': 'Cangrejo',
  'Lobster': 'Langosta',
  'Octopus': 'Pulpo',
  'Starfish': 'Estrella de Mar',
  'Coral Reef': 'Arrecife de Coral',
  // Predators & Carnivores
  'Cheetah': 'Guepardo',
  'Caracal': 'Caracal',
  'Serval': 'Serval',
  'African Civet': 'Civeta Africana',
  'Genet': 'Gineta',
  'Banded Mongoose': 'Mangosta Rayada',
  'Honey Badger': 'Ratel',
  'Spotted-necked Otter': 'Nutria de Cuello Manchado',
  'Side-striped Jackal': 'Chacal de Flancos Rayados',
  'Bat-eared Fox': 'Zorro Orejudo',
  'Aardwolf': 'Aardwolf',
  'Serval Cat': 'Gato Serval',
  'African Wild Cat': 'Gato Salvaje Africano',
  'Golden Cat': 'Gato Dorado',
  'Zorilla': 'Zorrilla',
  // Nature & Scenery
  'Peak': 'Pico',
  'Volcano': 'Volcán',
  'Waterfall': 'Cascada',
  'River': 'Río',
  'Lake': 'Lago',
  'Rainforest': 'Selva',
  'Savanna': 'Sabana',
  'Cave': 'Cueva',
  'Island': 'Isla',
  'Beach': 'Playa',
  'Sunset': 'Atardecer',
  'Sunrise': 'Amanecer',
  'Starlit Sky': 'Cielo Estrellado',
  'Cloudy Sky': 'Cielo Nublado',
  'Rainy Day': 'Día Lluvioso',
  // Culture & Heritage
  'Tribal Village': 'Aldea Tribal',
  'Museum': 'Museo',
  'Royal Palace': 'Palacio Real',
  'Historic Church': 'Iglesia Histórica',
  'Mosque': 'Mezquita',
  'Temple': 'Templo',
  'Monument': 'Monumento',
  'Local Market': 'Mercado Local',
  'Traditional Dance': 'Danza Tradicional',
  'African Drumming': 'Tamborileo Africano',
  'Rock Art': 'Arte Rupestre',
  'Handicrafts': 'Artesanías',
  'Local Cuisine': 'Cocina Local',
  'Coffee Ceremony': 'Ceremonia del Café',
  'Cultural Festival': 'Festival Cultural',
  // Activities & Attractions
  'Game Drive': 'Safari en Vehículo',
  'Walking Safari': 'Safari a Pie',
  'Boat Cruise': 'Paseo en Barco',
  'Balloon Safari': 'Safari en Globo',
  'Bird Watching': 'Observación de Aves',
  'Hiking': 'Senderismo',
  'Camping': 'Campamento',
  'Photography': 'Fotografía',
  'Fishing': 'Pesca',
  'Diving': 'Buceo',
  'Surfing': 'Surf',
  'Golfing': 'Golf',
  'Biking': 'Ciclismo',
  'Horse Riding': 'Paseo a Caballo',
  'White Water Rafting': 'Rafting',
  // Tracks & Signs
  'Paw Print': 'Huella de Zarpa',
  'Hoof Print': 'Huella de Pezuña',
  'Bird Track': 'Huella de Ave',
  'Elephant Track': 'Huella de Elefante',
  'Bird Nest': 'Nido de Ave',
  'Burrow': 'Madriguera',
  'Animal Dung': 'Excremento Animal',
  'Animal Skull': 'Cráneo Animal',
  'Bone': 'Hueso',
  'Feather': 'Pluma',
};

export function translateIconName(name: string, lang: Language): string {
  if (lang === 'es') {
    return ICON_NAMES_ES[name] ?? name;
  }
  return name;
}
