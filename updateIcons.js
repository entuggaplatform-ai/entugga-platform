const fs = require('fs');
const https = require('https');
const path = require('path');

const fetchJson = (url) => new Promise((resolve) => {
    https.get(url, { headers: { 'User-Agent': 'Mozilla/5.0' } }, res => {
        let body = '';
        res.on('data', d => body += d);
        res.on('end', () => {
            try { resolve(JSON.parse(body)); }
            catch (e) { resolve(null); }
        });
    }).on('error', () => resolve(null));
});

const EXACT_MAP = {
    // Big 5 & Large Mammals
    'lion': 'fluent-emoji-high-contrast:lion', // face usually, but we have it. Wait, let's use tiger shape for full body cats if lion is face. But let's use game-icons:lion
    'lion': 'game-icons:lion',
    'elephant': 'game-icons:elephant',
    'buffalo': 'fluent-emoji-high-contrast:water-buffalo',
    'leopard': 'fluent-emoji-high-contrast:leopard',
    'rhino': 'fluent-emoji-high-contrast:rhinoceros',
    'hippo': 'fluent-emoji-high-contrast:hippopotamus',
    'giraffe': 'fluent-emoji-high-contrast:giraffe',
    'zebra': 'fluent-emoji-high-contrast:zebra',
    'wildebeest': 'fluent-emoji-high-contrast:water-buffalo',
    'warthog': 'fluent-emoji-high-contrast:boar',
    'hyena': 'game-icons:hyena-head',
    'wild-dog': 'fluent-emoji-high-contrast:wolf',
    'camel': 'fluent-emoji-high-contrast:camel',
    'donkey': 'fluent-emoji-high-contrast:horse',
    'horse': 'fluent-emoji-high-contrast:horse',
    'white-rhino': 'fluent-emoji-high-contrast:rhinoceros',
    'black-rhino': 'fluent-emoji-high-contrast:rhinoceros',
    'bush-elephant': 'game-icons:elephant',
    'forest-elephant': 'game-icons:elephant',
    'pygmy-hippo': 'fluent-emoji-high-contrast:hippopotamus',
    'manatee': 'fluent-emoji-high-contrast:seal',
    'walrus': 'game-icons:walrus-head',
    'seal': 'fluent-emoji-high-contrast:seal',
    'ox': 'fluent-emoji-high-contrast:ox',
    'yak': 'fluent-emoji-high-contrast:ox',

    // Antelopes & Herbivores
    'impala': 'fluent-emoji-high-contrast:deer',
    'gazelle': 'fluent-emoji-high-contrast:deer',
    'kudu': 'fluent-emoji-high-contrast:deer',
    'eland': 'fluent-emoji-high-contrast:deer',
    'topi': 'fluent-emoji-high-contrast:deer',
    'hartebeest': 'fluent-emoji-high-contrast:deer',
    'waterbuck': 'fluent-emoji-high-contrast:deer',
    'dik-dik': 'fluent-emoji-high-contrast:deer',
    'oryx': 'fluent-emoji-high-contrast:deer',
    'sable': 'fluent-emoji-high-contrast:deer',
    'roan': 'fluent-emoji-high-contrast:deer',
    'springbok': 'fluent-emoji-high-contrast:deer',
    'gerenuk': 'fluent-emoji-high-contrast:deer',
    'bushbuck': 'fluent-emoji-high-contrast:deer',
    'sitatunga': 'fluent-emoji-high-contrast:deer',
    'nyala': 'fluent-emoji-high-contrast:deer',
    'bongo': 'fluent-emoji-high-contrast:deer',
    'klipspringer': 'fluent-emoji-high-contrast:deer',
    'duiker': 'fluent-emoji-high-contrast:deer',
    'deer': 'fluent-emoji-high-contrast:deer',

    // Primates
    'gorilla': 'fluent-emoji-high-contrast:gorilla',
    'chimpanzee': 'fluent-emoji-high-contrast:monkey',
    'baboon': 'fluent-emoji-high-contrast:monkey',
    'colobus': 'fluent-emoji-high-contrast:monkey',
    'vervet': 'fluent-emoji-high-contrast:monkey',
    'mandrill': 'fluent-emoji-high-contrast:monkey',
    'lemur': 'fluent-emoji-high-contrast:monkey',
    'bushbaby': 'fluent-emoji-high-contrast:monkey',
    'mangabey': 'fluent-emoji-high-contrast:monkey',
    'patas': 'fluent-emoji-high-contrast:monkey',
    'red-colobus': 'fluent-emoji-high-contrast:monkey',
    'blue-monkey': 'fluent-emoji-high-contrast:monkey',
    'golden-monkey': 'fluent-emoji-high-contrast:monkey',
    'debrazza': 'fluent-emoji-high-contrast:monkey',
    'orangutan': 'fluent-emoji-high-contrast:orangutan',

    // Birds
    'eagle': 'fluent-emoji-high-contrast:eagle',
    'flamingo': 'fluent-emoji-high-contrast:flamingo',
    'hornbill': 'fluent-emoji-high-contrast:bird',
    'kingfisher': 'fluent-emoji-high-contrast:bird',
    'ostrich': 'icon-park-outline:ostrich',
    'pelican': 'fluent-emoji-high-contrast:bird',
    'heron': 'fluent-emoji-high-contrast:flamingo',
    'vulture': 'fluent-emoji-high-contrast:eagle',
    'owl': 'fluent-emoji-high-contrast:owl',
    'parrot': 'fluent-emoji-high-contrast:parrot',
    'hawk': 'fluent-emoji-high-contrast:eagle',
    'crane': 'fluent-emoji-high-contrast:flamingo',
    'weaver': 'fluent-emoji-high-contrast:bird',
    'ibis': 'fluent-emoji-high-contrast:bird',
    'stork': 'fluent-emoji-high-contrast:bird',
    'sunbird': 'fluent-emoji-high-contrast:bird',
    'turaco': 'fluent-emoji-high-contrast:bird',
    'go-away-bird': 'fluent-emoji-high-contrast:bird',
    'bee-eater': 'fluent-emoji-high-contrast:bird',
    'roller': 'fluent-emoji-high-contrast:bird',
    'secretary-bird': 'fluent-emoji-high-contrast:eagle',
    'guinea-fowl': 'fluent-emoji-high-contrast:bird',
    'penguin': 'fluent-emoji-high-contrast:penguin',
    'toucan': 'fluent-emoji-high-contrast:bird',
    'peacock': 'fluent-emoji-high-contrast:peacock',
    'dove': 'fluent-emoji-high-contrast:dove',
    'woodpecker': 'fluent-emoji-high-contrast:bird',
    'sparrow': 'fluent-emoji-high-contrast:bird',
    'swift': 'fluent-emoji-high-contrast:bird',
    'cuckoo': 'fluent-emoji-high-contrast:bird',

    // Reptiles & Amphibians
    'crocodile': 'fluent-emoji-high-contrast:crocodile',
    'chameleon': 'fluent-emoji-high-contrast:lizard',
    'tortoise': 'fluent-emoji-high-contrast:turtle',
    'python': 'fluent-emoji-high-contrast:snake',
    'cobra': 'fluent-emoji-high-contrast:snake',
    'gecko': 'fluent-emoji-high-contrast:lizard',
    'monitor': 'fluent-emoji-high-contrast:lizard',
    'sea-turtle': 'fluent-emoji-high-contrast:turtle',
    'iguana': 'fluent-emoji-high-contrast:lizard',
    'mamba': 'fluent-emoji-high-contrast:snake',
    'puff-adder': 'fluent-emoji-high-contrast:snake',
    'agama': 'fluent-emoji-high-contrast:lizard',
    'tree-frog': 'fluent-emoji-high-contrast:frog',
    'bullfrog': 'fluent-emoji-high-contrast:frog',
    'skink': 'fluent-emoji-high-contrast:sauropod', // fallback

    // Insects & Arachnids
    'butterfly': 'fluent-emoji-high-contrast:butterfly',
    'beetle': 'fluent-emoji-high-contrast:beetle',
    'dragonfly': 'fluent-emoji-high-contrast:fly',
    'ant': 'fluent-emoji-high-contrast:ant',
    'spider': 'fluent-emoji-high-contrast:spider',
    'bee': 'fluent-emoji-high-contrast:honeybee',
    'scorpion': 'fluent-emoji-high-contrast:scorpion',
    'firefly': 'fluent-emoji-high-contrast:fly',
    'mantis': 'fluent-emoji-high-contrast:mantis',
    'moth': 'fluent-emoji-high-contrast:butterfly',
    'cricket': 'fluent-emoji-high-contrast:cricket',
    'grasshopper': 'fluent-emoji-high-contrast:cricket',
    'ladybug': 'fluent-emoji-high-contrast:lady-beetle',
    'caterpillar': 'fluent-emoji-high-contrast:bug',
    'centipede': 'fluent-emoji-high-contrast:bug',

    // Marine Life
    'dolphin': 'fluent-emoji-high-contrast:dolphin',
    'whale': 'fluent-emoji-high-contrast:whale',
    'shark': 'fluent-emoji-high-contrast:shark',
    'seahorse': 'fluent-emoji-high-contrast:spiral-shell',
    'manta-ray': 'fluent-emoji-high-contrast:fish',
    'jellyfish': 'fluent-emoji-high-contrast:jellyfish',
    'octopus': 'fluent-emoji-high-contrast:octopus',
    'starfish': 'fluent-emoji-high-contrast:star',
    'coral': 'fluent-emoji-high-contrast:coral',
    'clownfish': 'fluent-emoji-high-contrast:fish',
    'crab': 'fluent-emoji-high-contrast:crab',
    'lobster': 'fluent-emoji-high-contrast:lobster',
    'whale-shark': 'fluent-emoji-high-contrast:shark',
    'eel': 'fluent-emoji-high-contrast:snake',
    'swordfish': 'fluent-emoji-high-contrast:fish',

    // Predators & Carnivores
    'cheetah': 'fluent-emoji-high-contrast:leopard',
    'serval': 'fluent-emoji-high-contrast:cat',
    'caracal': 'fluent-emoji-high-contrast:cat',
    'civet': 'fluent-emoji-high-contrast:raccoon',
    'genet': 'fluent-emoji-high-contrast:cat',
    'jackal': 'fluent-emoji-high-contrast:wolf',
    'mongoose': 'fluent-emoji-high-contrast:badger',
    'honey-badger': 'fluent-emoji-high-contrast:badger',
    'otter': 'fluent-emoji-high-contrast:otter',
    'fox': 'fluent-emoji-high-contrast:fox',

    // Nature & Scenery
    'mountain': 'fluent-emoji-high-contrast:mountain',
    'river': 'fluent-emoji-high-contrast:water-wave',
    'lake': 'fluent-emoji-high-contrast:droplet',
    'waterfall': 'mdi:waterfall',
    'volcano': 'fluent-emoji-high-contrast:volcano',
    'forest': 'fluent-emoji-high-contrast:evergreen-tree',
    'savanna': 'fluent-emoji-high-contrast:deciduous-tree',
    'desert': 'fluent-emoji-high-contrast:desert',
    'beach': 'fluent-emoji-high-contrast:beach-with-umbrella',
    'reef': 'fluent-emoji-high-contrast:coral',
    'cave': 'fluent-emoji-high-contrast:rock',
    'island': 'fluent-emoji-high-contrast:desert-island',
    'canyon': 'fluent-emoji-high-contrast:national-park',
    'hot-spring': 'fluent-emoji-high-contrast:hot-springs',
    'glacier': 'fluent-emoji-high-contrast:ice',
    'rainforest': 'fluent-emoji-high-contrast:palm-tree',
    'wetland': 'fluent-emoji-high-contrast:four-leaf-clover',
    'crater': 'fluent-emoji-high-contrast:volcano',
    'cliff': 'fluent-emoji-high-contrast:mountain',
    'swamp': 'fluent-emoji-high-contrast:leaf-fluttering-in-wind',
    'delta': 'fluent-emoji-high-contrast:water-wave',
    'sunrise': 'fluent-emoji-high-contrast:sunrise',
    'sunset': 'fluent-emoji-high-contrast:sunset',
    'stars': 'fluent-emoji-high-contrast:sparkles',
    'rainbow': 'fluent-emoji-high-contrast:rainbow',

    // Culture & Heritage
    'village': 'fluent-emoji-high-contrast:house',
    'tribal-art': 'fluent-emoji-high-contrast:artist-palette',
    'drum': 'fluent-emoji-high-contrast:drum',
    'mask': 'fluent-emoji-high-contrast:performing-arts',
    'pottery': 'fluent-emoji-high-contrast:amphora',
    'dance': 'fluent-emoji-high-contrast:woman-dancing',
    'market': 'fluent-emoji-high-contrast:convenience-store',
    'temple': 'fluent-emoji-high-contrast:hindu-temple',
    'monument': 'fluent-emoji-high-contrast:moai',
    'museum': 'fluent-emoji-high-contrast:classical-building',
    'ruins': 'fluent-emoji-high-contrast:derelict-house',
    'fort': 'fluent-emoji-high-contrast:castle',
    'church': 'fluent-emoji-high-contrast:church',
    'mosque': 'fluent-emoji-high-contrast:mosque',
    'beadwork': 'fluent-emoji-high-contrast:prayer-beads',
    'spice-market': 'fluent-emoji-high-contrast:garlic',
    'coffee': 'fluent-emoji-high-contrast:hot-beverage',
    'tea': 'fluent-emoji-high-contrast:teacup-without-handle',
    'vineyard': 'fluent-emoji-high-contrast:grapes',
    'cooking': 'fluent-emoji-high-contrast:cook',

    // Activities & Attractions
    'safari-jeep': 'mdi:jeepney',
    'camping': 'fluent-emoji-high-contrast:tent',
    'hiking': 'fluent-emoji-high-contrast:hiking-boot',
    'canoe': 'fluent-emoji-high-contrast:canoe',
    'diving': 'fluent-emoji-high-contrast:diving-mask',
    'balloon': 'fluent-emoji-high-contrast:balloon',
    'binoculars': 'mdi:binoculars',
    'camera': 'fluent-emoji-high-contrast:camera-with-flash',
    'fishing-rod': 'fluent-emoji-high-contrast:fishing-pole',
    'horse-riding': 'fluent-emoji-high-contrast:horse-racing',
    'cycling': 'fluent-emoji-high-contrast:bicycle',
    'snorkeling': 'fluent-emoji-high-contrast:goggles',
    'kayak': 'fluent-emoji-high-contrast:canoe',
    'zip-line': 'fluent-emoji-high-contrast:parachute',
    'rock-climbing': 'fluent-emoji-high-contrast:person-climbing',
    'surfing': 'fluent-emoji-high-contrast:person-surfing',
    'paragliding': 'fluent-emoji-high-contrast:parachute',
    'boat-cruise': 'fluent-emoji-high-contrast:ship',
    'quad-bike': 'fluent-emoji-high-contrast:motorcycle',
    'spa': 'fluent-emoji-high-contrast:person-in-steamy-room',
    'golf': 'fluent-emoji-high-contrast:flag-in-hole',
    'sundowner': 'fluent-emoji-high-contrast:wine-glass',
    'bush-dinner': 'fluent-emoji-high-contrast:fork-and-knife-with-plate',
    'star-gazing': 'fluent-emoji-high-contrast:telescope',
    'tree-house': 'fluent-emoji-high-contrast:house-with-garden',

    // Tracks & Signs
    'paw-print': 'fluent-emoji-high-contrast:paw-prints',
    'bird-track': 'fluent-emoji-high-contrast:paw-prints',
    'hoof-print': 'fluent-emoji-high-contrast:paw-prints',
    'big-cat-print': 'fluent-emoji-high-contrast:paw-prints',
    'elephant-track': 'fluent-emoji-high-contrast:paw-prints',
    'snake-trail': 'fluent-emoji-high-contrast:snake',
    'dung': 'fluent-emoji-high-contrast:pile-of-poo',
    'feather': 'fluent-emoji-high-contrast:feather',
    'nest': 'fluent-emoji-high-contrast:nest-with-eggs',
    'burrow': 'fluent-emoji-high-contrast:hole',
};

// Generic fallbacks mapped from categories if anything is missed
const CATEGORY_FALLBACKS = {
    'Big 5 & Large Mammals': 'fluent-emoji-high-contrast:elephant',
    'Antelopes & Herbivores': 'fluent-emoji-high-contrast:deer',
    'Primates': 'fluent-emoji-high-contrast:monkey',
    'Birds': 'fluent-emoji-high-contrast:bird',
    'Reptiles & Amphibians': 'fluent-emoji-high-contrast:lizard',
    'Insects & Arachnids': 'fluent-emoji-high-contrast:bug',
    'Marine Life': 'fluent-emoji-high-contrast:fish',
    'Predators & Carnivores': 'fluent-emoji-high-contrast:leopard',
    'Nature & Scenery': 'fluent-emoji-high-contrast:national-park',
    'Culture & Heritage': 'fluent-emoji-high-contrast:artist-palette',
    'Activities & Attractions': 'fluent-emoji-high-contrast:compass',
    'Tracks & Signs': 'fluent-emoji-high-contrast:paw-prints',
};

async function getIconPath(id, cat) {
    let iconName = EXACT_MAP[id] || CATEGORY_FALLBACKS[cat];
    if (!iconName) iconName = 'fluent-emoji-high-contrast:check-mark'; // ultimate fallback

    let [prefix, name] = iconName.split(':');
    let info = await fetchJson(`https://api.iconify.design/${prefix}.json?icons=${name}`);
    if (info && info.icons && info.icons[name]) {
        return info.icons[name].body;
    } else {
        console.log(`FAILED to fetch ${iconName} for ID: ${id}`);
        // fallback to deer if everything fails
        let fallback = await fetchJson(`https://api.iconify.design/fluent-emoji-high-contrast.json?icons=deer`);
        if (fallback) return fallback.icons['deer'].body;
    }
    return null;
}

async function run() {
    const tzPath = path.join(__dirname, 'components', 'itineraries', 'travelIconData.ts');
    let content = fs.readFileSync(tzPath, 'utf8');

    const mkRegex = /mk\('([^']+)',\s*'([^']+)',\s*(C\d+),\s*'([^']+)'(?:,\s*[^)]+)?\)/g;
    let match;
    const items = [];
    while ((match = mkRegex.exec(content)) !== null) {
        items.push({ full: match[0], id: match[1], name: match[2], cat: match[3], emoji: match[4] });
    }

    console.log(`Processing ${items.length} mapped items...`);
    let count = 0;

    // Convert C1, C2 variables to category names if needed, or just pass cat
    const catsMap = {
        'C1': 'Big 5 & Large Mammals', 'C2': 'Antelopes & Herbivores', 'C3': 'Primates',
        'C4': 'Birds', 'C5': 'Reptiles & Amphibians', 'C6': 'Insects & Arachnids',
        'C7': 'Marine Life', 'C8': 'Predators & Carnivores', 'C9': 'Nature & Scenery',
        'C10': 'Culture & Heritage', 'C11': 'Activities & Attractions', 'C12': 'Tracks & Signs'
    };

    for (let item of items) {
        let catName = catsMap[item.cat];
        let svgBody = await getIconPath(item.id, catName);
        if (svgBody) {
            const newMk = `mk('${item.id}', '${item.name}', ${item.cat}, '${item.emoji}', \`${svgBody}\`)`;
            content = content.replace(item.full, newMk);
        }
        count++;
        if (count % 20 === 0) console.log(`Processed ${count}/${items.length}`);
    }

    fs.writeFileSync(tzPath, content, 'utf8');
    console.log('Update complete with curated mapping!');
}

run();
