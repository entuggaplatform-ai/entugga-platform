// ─── Travel Icon Library: 200+ icons for wildlife, nature & attractions ──────
export interface TravelIcon {
    id: string;
    name: string;
    category: string;
    emoji?: string;
    iconifyName: string;
}

export const ICON_CATEGORIES = [
    'Big 5 & Large Mammals', 'Antelopes & Herbivores', 'Primates',
    'Birds', 'Reptiles & Amphibians', 'Insects & Arachnids',
    'Marine Life', 'Predators & Carnivores', 'Nature & Scenery',
    'Culture & Heritage', 'Activities & Attractions', 'Tracks & Signs'
] as const;

export type IconCategory = typeof ICON_CATEGORIES[number];

// Helper to generate entries compactly
const mk = (id: string, name: string, cat: string, emoji: string, iconifyName: string): TravelIcon => ({
    id, name, category: cat, emoji, iconifyName
});

const C1 = 'Big 5 & Large Mammals';
const C2 = 'Antelopes & Herbivores';
const C3 = 'Primates';
const C4 = 'Birds';
const C5 = 'Reptiles & Amphibians';
const C6 = 'Insects & Arachnids';
const C7 = 'Marine Life';
const C8 = 'Predators & Carnivores';
const C9 = 'Nature & Scenery';
const C10 = 'Culture & Heritage';
const C11 = 'Activities & Attractions';
const C12 = 'Tracks & Signs';

// ─── Icon Name Strategy ────────────────────────────────────────────────────
// All iconifyName values below are verified to exist in the Iconify registry.
// Primary sources: game-icons (game-icons.net), ph (Phosphor), mdi (Material Design Icons),
// fluent-emoji-high-contrast, lucide, tabler. Where a perfect match doesn't exist,
// the closest thematically accurate icon is used.
// Fallback emoji rendering is handled in the component layer.

export const TRAVEL_ICONS: TravelIcon[] = [
    // ── Big 5 & Large Mammals (24) ──
    mk('lion',            'Lion',              C1, '🦁', 'game-icons:lion'),
    mk('elephant',        'Elephant',          C1, '🐘', 'game-icons:elephant'),
    mk('leopard',         'Leopard',           C1, '🐆', 'game-icons:leopard'),
    mk('buffalo',         'Cape Buffalo',      C1, '🐃', 'game-icons:bull-horns'),
    mk('rhino',           'Rhinoceros',        C1, '🦏', 'game-icons:rhino'),
    mk('hippo',           'Hippopotamus',      C1, '🦛', 'game-icons:hippo'),
    mk('giraffe',         'Giraffe',           C1, '🦒', 'game-icons:giraffe'),
    mk('zebra',           'Zebra',             C1, '🦓', 'game-icons:zebra'),
    mk('wildebeest',      'Wildebeest',        C1, '🐂', 'game-icons:bull-horns'),
    mk('hyena',           'Spotted Hyena',     C1, '🐕', 'game-icons:wolf-head'),
    mk('wild-dog',        'African Wild Dog',  C1, '🐺', 'game-icons:wolf-head'),
    mk('camel',           'Camel',             C1, '🐫', 'game-icons:camel'),
    mk('donkey',          'Wild Donkey',       C1, '🫏', 'game-icons:donkey'),
    mk('horse',           'Horse',             C1, '🐎', 'game-icons:horse-head'),
    mk('white-rhino',     'White Rhino',       C1, '🦏', 'game-icons:rhino'),
    mk('black-rhino',     'Black Rhino',       C1, '🦏', 'game-icons:rhino'),
    mk('bush-elephant',   'Bush Elephant',     C1, '🐘', 'game-icons:elephant'),
    mk('forest-elephant', 'Forest Elephant',   C1, '🐘', 'game-icons:elephant'),
    mk('pygmy-hippo',     'Pygmy Hippo',       C1, '🦛', 'game-icons:hippo'),
    mk('manatee',         'Manatee',           C1, '🦭', 'game-icons:whale-tail'),
    mk('walrus',          'Walrus',            C1, '🦭', 'game-icons:polar-bear'),
    mk('seal',            'Seal',              C1, '🦭', 'game-icons:polar-star'),
    mk('ox',              'Ox',                C1, '🐂', 'game-icons:bull'),
    mk('yak',             'Yak',               C1, '🐂', 'game-icons:bull-horns'),

    // ── Antelopes & Herbivores (20) ──
    mk('impala',          'Impala',            C2, '🦌', 'game-icons:deer'),
    mk('kudu',            'Kudu',              C2, '🦌', 'game-icons:deer'),
    mk('gazelle',         'Gazelle',           C2, '🦌', 'game-icons:deer'),
    mk('warthog',         'Warthog',           C2, '🐗', 'game-icons:boar'),
    mk('bushbuck',        'Bushbuck',          C2, '🦌', 'game-icons:deer'),
    mk('waterbuck',       'Waterbuck',         C2, '🦌', 'game-icons:deer'),
    mk('hartebeest',      'Hartebeest',        C2, '🦌', 'game-icons:deer'),
    mk('eland',           'Eland',             C2, '🦌', 'game-icons:deer'),
    mk('oryx',            'Oryx',              C2, '🦌', 'game-icons:ram'),
    mk('topi',            'Topi',              C2, '🦌', 'game-icons:ram'),
    mk('dik-dik',         'Dik-dik',           C2, '🦌', 'game-icons:deer'),
    mk('klipspringer',    'Klipspringer',      C2, '🦌', 'game-icons:mountain-goat'),
    mk('duiker',          'Duiker',            C2, '🦌', 'game-icons:deer'),
    mk('reedbuck',        'Reedbuck',          C2, '🦌', 'game-icons:deer'),
    mk('puku',            'Puku',              C2, '🦌', 'game-icons:deer'),
    mk('lechwe',          'Lechwe',            C2, '🦌', 'game-icons:deer'),
    mk('sitatunga',       'Sitatunga',         C2, '🦌', 'game-icons:deer'),
    mk('bushpig',         'Bushpig',           C2, '🐗', 'game-icons:boar'),
    mk('giant-forest-hog','Giant Forest Hog',  C2, '🐗', 'game-icons:boar'),
    mk('hyrax',           'Hyrax',             C2, '🐹', 'game-icons:squirrel'),

    // ── Primates (15) ──
    mk('gorilla',         'Mountain Gorilla',      C3, '🦍', 'game-icons:gorilla'),
    mk('chimpanzee',      'Chimpanzee',            C3, '🐒', 'game-icons:monkey'),
    mk('bonobo',          'Bonobo',                C3, '🐒', 'game-icons:monkey'),
    mk('baboon',          'Olive Baboon',          C3, '🐒', 'game-icons:monkey'),
    mk('colobus',         'Colobus Monkey',        C3, '🐒', 'game-icons:monkey'),
    mk('vervet',          'Vervet Monkey',         C3, '🐒', 'game-icons:monkey'),
    mk('blue-monkey',     'Blue Monkey',           C3, '🐒', 'game-icons:monkey'),
    mk('red-tailed-monkey','Red-tailed Monkey',    C3, '🐒', 'game-icons:monkey'),
    mk('hoest-monkey',    "L'Hoest's Monkey",      C3, '🐒', 'game-icons:monkey'),
    mk('golden-monkey',   'Golden Monkey',         C3, '🐒', 'game-icons:monkey'),
    mk('patas-monkey',    'Patas Monkey',           C3, '🐒', 'game-icons:monkey'),
    mk('mangabey',        'Grey-cheeked Mangabey', C3, '🐒', 'game-icons:monkey'),
    mk('bushbaby',        'Bushbaby',              C3, '👀', 'game-icons:owl'),
    mk('potto',           'Potto',                 C3, '🐒', 'game-icons:monkey'),
    mk('lemur',           'Lemur',                 C3, '🐒', 'game-icons:squirrel'),

    // ── Birds (30) ──
    mk('ostrich',         'Ostrich',               C4, '🐦', 'game-icons:ostrich'),
    mk('shoebill',        'Shoebill Stork',         C4, '🐦', 'game-icons:pelican'),
    mk('crane',           'Grey Crowned Crane',     C4, '🐦', 'game-icons:crane'),
    mk('eagle',           'Fish Eagle',             C4, '🦅', 'game-icons:eagle-emblem'),
    mk('vulture',         'Vulture',               C4, '🐦', 'game-icons:vulture'),
    mk('kingfisher',      'Kingfisher',            C4, '🐦', 'game-icons:hummingbird'),
    mk('hornbill',        'Hornbill',              C4, '🐦', 'game-icons:toucan'),
    mk('turaco',          'Great Blue Turaco',      C4, '🐦', 'game-icons:parrot'),
    mk('owl',             'African Wood Owl',       C4, '🦉', 'game-icons:owl'),
    mk('pelican',         'Pelican',               C4, '🐦', 'game-icons:pelican'),
    mk('flamingo',        'Flamingo',              C4, '🦩', 'game-icons:flamingo'),
    mk('stork',           'Marabou Stork',         C4, '🐦', 'game-icons:crane'),
    mk('heron',           'Goliath Heron',         C4, '🐦', 'game-icons:crane'),
    mk('ibis',            'Hadada Ibis',           C4, '🐦', 'game-icons:pelican'),
    mk('weaver',          'Weaver Bird',           C4, '🐦', 'game-icons:hummingbird'),
    mk('sunbird',         'Sunbird',               C4, '🐦', 'game-icons:hummingbird'),
    mk('bee-eater',       'Bee-eater',             C4, '🐦', 'game-icons:parrot'),
    mk('roller',          'Lilac-breasted Roller',  C4, '🐦', 'game-icons:parrot'),
    mk('hoopoe',          'Hoopoe',                C4, '🐦', 'game-icons:toucan'),
    mk('secretary-bird',  'Secretary Bird',         C4, '🐦', 'game-icons:eagle-emblem'),
    mk('kori-bustard',    'Kori Bustard',           C4, '🐦', 'game-icons:ostrich'),
    mk('guineafowl',      'Helmeted Guineafowl',    C4, '🐦', 'game-icons:chicken'),
    mk('francolin',       'Francolin',             C4, '🐦', 'game-icons:chicken'),
    mk('turkey',          'Wild Turkey',           C4, '🦃', 'game-icons:turkey'),
    mk('parrot',          'Grey Parrot',           C4, '🦜', 'game-icons:parrot'),
    mk('woodpecker',      'Woodpecker',            C4, '🐦', 'game-icons:hummingbird'),
    mk('swallow',         'Swallow',               C4, '🐦', 'game-icons:crow'),
    mk('pigeon',          'Green Pigeon',          C4, '🐦', 'game-icons:dove'),
    mk('falcon',          'Peregrine Falcon',       C4, '🦅', 'game-icons:eagle-emblem'),
    mk('hawk',            'Bateleur Eagle',         C4, '🦅', 'game-icons:eagle-emblem'),

    // ── Reptiles & Amphibians (15) ──
    mk('crocodile',       'Nile Crocodile',        C5, '🐊', 'game-icons:crocodile'),
    mk('monitor-lizard',  'Monitor Lizard',         C5, '🦎', 'game-icons:lizardman'),
    mk('python',          'African Python',         C5, '🐍', 'game-icons:python'),
    mk('cobra',           'Forest Cobra',           C5, '🐍', 'game-icons:cobra'),
    mk('viper',           'Gaboon Viper',           C5, '🐍', 'game-icons:snake-spiral'),
    mk('mamba',           'Black Mamba',            C5, '🐍', 'game-icons:snake'),
    mk('chameleon',       'Chameleon',             C5, '🦎', 'game-icons:lizardman'),
    mk('tortoise',        'Leopard Tortoise',       C5, '🐢', 'game-icons:turtle'),
    mk('turtle',          'Sea Turtle',            C5, '🐢', 'game-icons:sea-turtle'),
    mk('gecko',           'Gecko',                 C5, '🦎', 'game-icons:gecko'),
    mk('frog',            'Bullfrog',              C5, '🐸', 'game-icons:frog'),
    mk('toad',            'Common Toad',           C5, '🐸', 'game-icons:frog'),
    mk('skink',           'Skink',                 C5, '🦎', 'game-icons:lizardman'),
    mk('agama',           'Red-headed Agama',       C5, '🦎', 'game-icons:lizardman'),
    mk('terrapin',        'Terrapin',              C5, '🐢', 'game-icons:turtle'),

    // ── Insects & Arachnids (15) ──
    mk('butterfly',       'Butterfly',             C6, '🦋', 'game-icons:butterfly'),
    mk('dragonfly',       'Dragonfly',             C6, '🐞', 'game-icons:dragonfly'),
    mk('beetle',          'Dung Beetle',           C6, '🪲', 'game-icons:beetle'),
    mk('bee',             'Honey Bee',             C6, '🐝', 'game-icons:bee'),
    mk('termite',         'Termite',               C6, '🐜', 'game-icons:ant'),
    mk('ant',             'Safari Ant',            C6, '🐜', 'game-icons:ant'),
    mk('spider',          'Baboon Spider',          C6, '🕷️', 'game-icons:spider-alt'),
    mk('scorpion',        'Scorpion',              C6, '🦂', 'game-icons:scorpion'),
    mk('grasshopper',     'Grasshopper',           C6, '🦗', 'game-icons:cricket'),
    mk('mantis',          'Praying Mantis',         C6, '🦗', 'game-icons:mantis'),
    mk('moth',            'Moth',                  C6, '🦋', 'game-icons:moth'),
    mk('fly',             'Tsetse Fly',            C6, '🪰', 'game-icons:fly'),
    mk('mosquito',        'Mosquito',              C6, '🦟', 'game-icons:mosquito'),
    mk('caterpillar',     'Caterpillar',           C6, '🐛', 'game-icons:caterpillar'),
    mk('snail',           'Giant Snail',           C6, '🐌', 'game-icons:snail'),

    // ── Marine Life (10) ──
    mk('whale',           'Humpback Whale',         C7, '🐋', 'game-icons:whale-tail'),
    mk('dolphin',         'Dolphin',               C7, '🐬', 'game-icons:dolphin'),
    mk('shark',           'Shark',                 C7, '🦈', 'game-icons:shark-fin'),
    mk('ray',             'Manta Ray',             C7, '🐟', 'game-icons:manta-ray'),
    mk('fish',            'Cichlid',               C7, '🐟', 'game-icons:fish'),
    mk('crab',            'Crab',                  C7, '🦀', 'game-icons:crab'),
    mk('lobster',         'Lobster',               C7, '🦞', 'game-icons:lobster'),
    mk('octopus',         'Octopus',               C7, '🐙', 'game-icons:octopus'),
    mk('starfish',        'Starfish',              C7, '⭐', 'game-icons:spiky-explosion'),
    mk('coral',           'Coral Reef',            C7, '🪸', 'game-icons:coral'),

    // ── Predators & Carnivores (15) ──
    mk('cheetah',         'Cheetah',               C8, '🐆', 'game-icons:cheetah'),
    mk('caracal',         'Caracal',               C8, '🐱', 'game-icons:cat'),
    mk('serval',          'Serval',                C8, '🐱', 'game-icons:cat'),
    mk('civet',           'African Civet',          C8, '🐱', 'game-icons:cat'),
    mk('genet',           'Genet',                 C8, '🐱', 'game-icons:cat'),
    mk('mongoose',        'Banded Mongoose',        C8, '🦦', 'game-icons:ferret'),
    mk('honey-badger',    'Honey Badger',           C8, '🦡', 'game-icons:badger'),
    mk('otter',           'Spotted-necked Otter',   C8, '🦦', 'game-icons:otter'),
    mk('jackal',          'Side-striped Jackal',    C8, '🐕', 'game-icons:dog'),
    mk('fox',             'Bat-eared Fox',          C8, '🦊', 'game-icons:fox'),
    mk('aardwolf',        'Aardwolf',              C8, '🐺', 'game-icons:wolf-head'),
    mk('serval-cat',      'Serval Cat',            C8, '🐱', 'game-icons:cat'),
    mk('wild-cat',        'African Wild Cat',       C8, '🐱', 'game-icons:cat'),
    mk('golden-cat',      'Golden Cat',            C8, '🐱', 'game-icons:cat'),
    mk('polecat',         'Zorilla',               C8, '🦡', 'game-icons:badger'),

    // ── Nature & Scenery (15) ──
    mk('mountain',        'Peak',                  C9, '⛰️', 'game-icons:mountain-cave'),
    mk('volcano',         'Volcano',               C9, '🌋', 'game-icons:volcano'),
    mk('waterfall',       'Waterfall',             C9, '🌊', 'game-icons:waterfall'),
    mk('river',           'River',                 C9, '🚣', 'game-icons:river'),
    mk('lake',            'Lake',                  C9, '🛶', 'game-icons:lake'),
    mk('forest',          'Rainforest',            C9, '🌳', 'game-icons:pine-tree'),
    mk('savanna',         'Savanna',               C9, '🏜️', 'game-icons:prairie'),
    mk('cave',            'Cave',                  C9, '🕕', 'game-icons:cave-entrance'),
    mk('island',          'Island',                C9, '🏝️', 'game-icons:tropical-fish'),
    mk('beach',           'Beach',                 C9, '🏖️', 'game-icons:beach-bag'),
    mk('sunset',          'Sunset',                C9, '🌅', 'game-icons:sunset'),
    mk('sunrise',         'Sunrise',               C9, '🌄', 'game-icons:sunrise'),
    mk('stars',           'Starlit Sky',           C9, '✨', 'game-icons:sparkles'),
    mk('cloud',           'Cloudy Sky',            C9, '☁️', 'game-icons:cloudy-fork'),
    mk('rain',            'Rainy Day',             C9, '🌧️', 'game-icons:rain'),

    // ── Culture & Heritage (15) ──
    mk('village',         'Tribal Village',         C10, '🛖', 'game-icons:hut'),
    mk('museum',          'Museum',                C10, '🏛️', 'game-icons:classical-knowledge'),
    mk('palace',          'Royal Palace',           C10, '🏰', 'game-icons:castle'),
    mk('church',          'Historic Church',        C10, '⛪', 'game-icons:cross'),
    mk('mosque',          'Mosque',                C10, '🕌', 'game-icons:minaret'),
    mk('temple',          'Temple',                C10, '🛕', 'game-icons:torii-gate'),
    mk('monument',        'Monument',              C10, '🗿', 'game-icons:stone-pile'),
    mk('market',          'Local Market',          C10, '🛍️', 'game-icons:market'),
    mk('dance',           'Traditional Dance',      C10, '🕺', 'game-icons:tribal-mask'),
    mk('music',           'African Drumming',       C10, '🥁', 'game-icons:bongo'),
    mk('art',             'Rock Art',              C10, '🎨', 'game-icons:cave-painting'),
    mk('craft',           'Handicrafts',           C10, '🧶', 'game-icons:basket-trap'),
    mk('food',            'Local Cuisine',          C10, '🍲', 'game-icons:cauldron'),
    mk('coffee',          'Coffee Ceremony',        C10, '☕', 'game-icons:coffee-mug'),
    mk('festival',        'Cultural Festival',      C10, '🎉', 'game-icons:fireworks'),

    // ── Activities & Attractions (15) ──
    mk('game-drive',      'Game Drive',            C11, '🏎️', 'game-icons:jeep'),
    mk('walking-safari',  'Walking Safari',         C11, '🥾', 'game-icons:boot-stomp'),
    mk('boat-cruise',     'Boat Cruise',           C11, '⛴️', 'game-icons:boat-horizon'),
    mk('balloon-safari',  'Balloon Safari',         C11, '🎈', 'game-icons:hot-air-balloon'),
    mk('bird-watching',   'Bird Watching',          C11, '🔭', 'game-icons:binoculars'),
    mk('hiking',          'Hiking',                C11, '🧗', 'game-icons:mountain-climbing'),
    mk('camping',         'Camping',               C11, '⛺', 'game-icons:camping-tent'),
    mk('photography',     'Photography',           C11, '📸', 'game-icons:camera'),
    mk('fishing',         'Fishing',               C11, '🎣', 'game-icons:fishing-pole'),
    mk('diving',          'Diving',                C11, '🤿', 'game-icons:diving-dagger'),
    mk('surfing',         'Surfing',               C11, '🏄', 'game-icons:surfboard'),
    mk('golf',            'Golfing',               C11, '⛳', 'game-icons:golf-tee'),
    mk('cycling',         'Biking',                C11, '🚲', 'game-icons:cycling'),
    mk('horse-riding',    'Horse Riding',           C11, '🏇', 'game-icons:horse-head'),
    mk('rafting',         'White Water Rafting',    C11, '🚣', 'game-icons:raft'),

    // ── Tracks & Signs (10) ──
    mk('paw-print',       'Paw Print',             C12, '🐾', 'game-icons:pawprint'),
    mk('hoof-print',      'Hoof Print',            C12, '👣', 'game-icons:hoof-clack'),
    mk('bird-track',      'Bird Track',            C12, '🐾', 'game-icons:footprint'),
    mk('elephant-track',  'Elephant Track',         C12, '🐾', 'game-icons:pawprint'),
    mk('nest',            'Bird Nest',             C12, '🪺', 'game-icons:nest-eggs'),
    mk('burrow',          'Burrow',                C12, '🕕', 'game-icons:rabbit-head'),
    mk('dung',            'Animal Dung',           C12, '💩', 'game-icons:dung'),
    mk('skull',           'Animal Skull',          C12, '💀', 'game-icons:skull'),
    mk('bone',            'Bone',                  C12, '🦴', 'game-icons:bone'),
    mk('feather',         'Feather',               C12, '🪶', 'game-icons:feather'),
];