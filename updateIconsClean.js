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
    'lion': 'game-icons:lion',
    'elephant': 'game-icons:elephant',
    'buffalo': 'game-icons:water-buffalo',
    'leopard': 'game-icons:leopard',
    'rhino': 'game-icons:rhinoceros',
    'hippo': 'game-icons:hippopotamus',
    'giraffe': 'game-icons:giraffe',
    'zebra': 'game-icons:zebra',
    'wildebeest': 'game-icons:water-buffalo',
    'warthog': 'game-icons:boar',
    'hyena': 'game-icons:hyena-head', // Unfortunately game-icons only has head, might need icon-park or stick with this
    'wild-dog': 'game-icons:wolf-head',
    'camel': 'game-icons:camel',
    'donkey': 'game-icons:horse',
    'horse': 'game-icons:horse',
    'white-rhino': 'game-icons:rhinoceros',
    'black-rhino': 'game-icons:rhinoceros',
    'bush-elephant': 'game-icons:elephant',
    'forest-elephant': 'game-icons:elephant',
    'pygmy-hippo': 'game-icons:hippopotamus',
    'manatee': 'game-icons:sea-cow',
    'walrus': 'game-icons:walrus-head',
    'seal': 'game-icons:sea-cow',
    'ox': 'game-icons:cow',
    'yak': 'game-icons:cow',

    // Antelopes & Herbivores
    'impala': 'game-icons:deer',
    'gazelle': 'game-icons:gazelle',
    'kudu': 'game-icons:deer',
    'eland': 'game-icons:deer',
    'topi': 'game-icons:deer',
    'hartebeest': 'game-icons:deer',
    'waterbuck': 'game-icons:deer',
    'dik-dik': 'game-icons:deer',
    'oryx': 'game-icons:deer',
    'sable': 'game-icons:deer',
    'roan': 'game-icons:deer',
    'springbok': 'game-icons:deer',
    'gerenuk': 'game-icons:deer',
    'bushbuck': 'game-icons:deer',
    'sitatunga': 'game-icons:deer',
    'nyala': 'game-icons:deer',
    'bongo': 'game-icons:deer',
    'klipspringer': 'game-icons:deer',
    'duiker': 'game-icons:deer',
    'deer': 'game-icons:deer',

    // Primates
    'gorilla': 'game-icons:gorilla',
    'chimpanzee': 'game-icons:monkey',
    'baboon': 'game-icons:monkey',
    'colobus': 'game-icons:monkey',
    'vervet': 'game-icons:monkey',
    'mandrill': 'game-icons:monkey',
    'lemur': 'game-icons:lemur-head',
    'bushbaby': 'game-icons:lemur-head',
    'mangabey': 'game-icons:monkey',
    'patas': 'game-icons:monkey',
    'red-colobus': 'game-icons:monkey',
    'blue-monkey': 'game-icons:monkey',
    'golden-monkey': 'game-icons:monkey',
    'debrazza': 'game-icons:monkey',
    'orangutan': 'game-icons:monkey',

    // Birds
    'eagle': 'game-icons:eagle-head',
    'flamingo': 'game-icons:flamingo',
    'hornbill': 'game-icons:toucan',
    'kingfisher': 'game-icons:hummingbird',
    'ostrich': 'game-icons:ostrich',
    'pelican': 'game-icons:pelican',
    'heron': 'game-icons:heron',
    'vulture': 'game-icons:vulture',
    'owl': 'game-icons:owl',
    'parrot': 'game-icons:parrot-head',
    'hawk': 'game-icons:eagle-head',
    'crane': 'game-icons:heron',
    'weaver': 'game-icons:sparrow',
    'ibis': 'game-icons:heron',
    'stork': 'game-icons:heron',
    'sunbird': 'game-icons:hummingbird',
    'turaco': 'game-icons:parrot-head',
    'go-away-bird': 'game-icons:sparrow',
    'bee-eater': 'game-icons:hummingbird',
    'roller': 'game-icons:sparrow',
    'secretary-bird': 'game-icons:ostrich',
    'guinea-fowl': 'game-icons:chicken',
    'penguin': 'game-icons:penguin',
    'toucan': 'game-icons:toucan',
    'peacock': 'game-icons:peacock',
    'dove': 'game-icons:dove',
    'woodpecker': 'game-icons:sparrow',
    'sparrow': 'game-icons:sparrow',
    'swift': 'game-icons:sparrow',
    'cuckoo': 'game-icons:sparrow',

    // Reptiles & Amphibians
    'crocodile': 'game-icons:crocodile',
    'chameleon': 'game-icons:chameleon-glyph',
    'tortoise': 'game-icons:turtle',
    'python': 'game-icons:snake',
    'cobra': 'game-icons:cobra',
    'gecko': 'game-icons:lizard',
    'monitor': 'game-icons:lizard',
    'sea-turtle': 'game-icons:turtle',
    'iguana': 'game-icons:lizard',
    'mamba': 'game-icons:snake',
    'puff-adder': 'game-icons:snake',
    'agama': 'game-icons:lizard',
    'tree-frog': 'game-icons:frog',
    'bullfrog': 'game-icons:frog',
    'skink': 'game-icons:lizard',

    // Insects & Arachnids
    'butterfly': 'game-icons:butterfly',
    'beetle': 'game-icons:beetle-bug',
    'dragonfly': 'game-icons:dragonfly',
    'ant': 'game-icons:ant',
    'spider': 'game-icons:spider-alt',
    'bee': 'game-icons:bee',
    'scorpion': 'game-icons:scorpion',
    'firefly': 'game-icons:bee',
    'mantis': 'game-icons:mantis',
    'moth': 'game-icons:butterfly',
    'cricket': 'game-icons:cricket',
    'grasshopper': 'game-icons:cricket',
    'ladybug': 'game-icons:ladybug',
    'caterpillar': 'game-icons:caterpillar',
    'centipede': 'game-icons:centipede',

    // Marine Life
    'dolphin': 'game-icons:dolphin',
    'whale': 'game-icons:sperm-whale',
    'shark': 'game-icons:shark-fin',
    'seahorse': 'game-icons:seahorse',
    'manta-ray': 'game-icons:manta-ray',
    'jellyfish': 'game-icons:jellyfish',
    'octopus': 'game-icons:octopus',
    'starfish': 'game-icons:starfish',
    'coral': 'game-icons:coral',
    'clownfish': 'game-icons:fish',
    'crab': 'game-icons:crab',
    'lobster': 'game-icons:lobster',
    'whale-shark': 'game-icons:shark',
    'eel': 'game-icons:eel',
    'swordfish': 'game-icons:swordfish',

    // Predators & Carnivores
    'cheetah': 'game-icons:leopard',
    'serval': 'game-icons:cat',
    'caracal': 'game-icons:cat',
    'civet': 'game-icons:cat',
    'genet': 'game-icons:cat',
    'jackal': 'game-icons:wolf-head',
    'mongoose': 'game-icons:badger',
    'honey-badger': 'game-icons:badger',
    'otter': 'game-icons:otter',
    'fox': 'game-icons:fox-head',

    // Nature & Scenery
    'mountain': 'game-icons:mountains',
    'river': 'game-icons:river',
    'lake': 'game-icons:lake',
    'waterfall': 'game-icons:waterfall',
    'volcano': 'game-icons:volcano',
    'forest': 'game-icons:pine-tree',
    'savanna': 'game-icons:tree-branch',
    'desert': 'game-icons:cactus',
    'beach': 'game-icons:palm-tree',
    'reef': 'game-icons:coral',
    'cave': 'game-icons:cave-entrance',
    'island': 'game-icons:island',
    'canyon': 'game-icons:canyon',
    'hot-spring': 'game-icons:hot-spices',
    'glacier': 'game-icons:iceberg',
    'rainforest': 'game-icons:jungle',
    'wetland': 'game-icons:swamp',
    'crater': 'game-icons:hole',
    'cliff': 'game-icons:cliff',
    'swamp': 'game-icons:swamp',
    'delta': 'game-icons:river',
    'sunrise': 'game-icons:sunrise',
    'sunset': 'game-icons:sunset',
    'stars': 'game-icons:stars-stack',
    'rainbow': 'game-icons:rainbow',

    // Culture & Heritage
    'village': 'game-icons:hut',
    'tribal-art': 'game-icons:tribal-mask',
    'drum': 'game-icons:tambourine',
    'mask': 'game-icons:domino-mask',
    'pottery': 'game-icons:amphora',
    'dance': 'game-icons:jump-across',
    'market': 'game-icons:market',
    'temple': 'game-icons:greek-temple',
    'monument': 'game-icons:obelisk',
    'museum': 'game-icons:coliseum',
    'ruins': 'game-icons:ruins',
    'fort': 'game-icons:stone-tower',
    'church': 'game-icons:church',
    'mosque': 'game-icons:minaret',
    'beadwork': 'game-icons:gem-necklace',
    'spice-market': 'game-icons:garlic',
    'coffee': 'game-icons:coffee-cup',
    'tea': 'game-icons:teapot',
    'vineyard': 'game-icons:grapes',
    'cooking': 'game-icons:cauldron',

    // Activities & Attractions
    'safari-jeep': 'game-icons:jeep',
    'camping': 'game-icons:camping-tent',
    'hiking': 'game-icons:walking-boot',
    'canoe': 'game-icons:canoe',
    'diving': 'game-icons:scuba-mask',
    'balloon': 'game-icons:hot-air-balloon',
    'binoculars': 'game-icons:binoculars',
    'camera': 'game-icons:photo-camera',
    'fishing-rod': 'game-icons:fishing-pole',
    'horse-riding': 'game-icons:horseshoe',
    'cycling': 'game-icons:bike',
    'snorkeling': 'game-icons:diving-mask',
    'kayak': 'game-icons:canoe',
    'zip-line': 'game-icons:rope-coil',
    'rock-climbing': 'game-icons:mountain-climbing',
    'surfing': 'game-icons:wave-surfer',
    'paragliding': 'game-icons:hang-glider',
    'boat-cruise': 'game-icons:sail-boat',
    'quad-bike': 'game-icons:jeep',
    'spa': 'game-icons:lotus-flower',
    'golf': 'game-icons:golf-flag',
    'sundowner': 'game-icons:martini',
    'bush-dinner': 'game-icons:campfire',
    'star-gazing': 'game-icons:telescope',
    'tree-house': 'game-icons:tree-house',

    // Tracks & Signs
    'paw-print': 'game-icons:pawprint',
    'bird-track': 'game-icons:bird-twitter',
    'hoof-print': 'game-icons:hoof',
    'big-cat-print': 'game-icons:tiger',
    'elephant-track': 'game-icons:elephant',
    'snake-trail': 'game-icons:snake',
    'dung': 'game-icons:spatter',
    'feather': 'game-icons:feather',
    'nest': 'game-icons:bird-twitter',
    'burrow': 'game-icons:hole',
};

const CATEGORY_FALLBACKS = {
    'Big 5 & Large Mammals': 'game-icons:elephant',
    'Antelopes & Herbivores': 'game-icons:deer',
    'Primates': 'game-icons:monkey',
    'Birds': 'game-icons:eagle-head',
    'Reptiles & Amphibians': 'game-icons:lizard',
    'Insects & Arachnids': 'game-icons:beetle-bug',
    'Marine Life': 'game-icons:fish',
    'Predators & Carnivores': 'game-icons:leopard',
    'Nature & Scenery': 'game-icons:pine-tree',
    'Culture & Heritage': 'game-icons:tribal-mask',
    'Activities & Attractions': 'game-icons:compass',
    'Tracks & Signs': 'game-icons:pawprint',
};

async function getIconPath(id, cat) {
    let iconName = EXACT_MAP[id] || CATEGORY_FALLBACKS[cat];
    if (!iconName) iconName = 'fluent-emoji-high-contrast:check-mark';

    let [prefix, name] = iconName.split(':');
    let info = await fetchJson(`https://api.iconify.design/${prefix}.json?icons=${name}`);
    if (info && info.icons && info.icons[name]) {
        return info.icons[name].body;
    } else {
        console.log(`FAILED to fetch ${iconName} for ID: ${id}`);
        let fallback = await fetchJson(`https://api.iconify.design/fluent-emoji-high-contrast.json?icons=deer`);
        if (fallback) return fallback.icons['deer'].body;
    }
    return null;
}

async function run() {
    const tzPath = path.join(__dirname, 'components', 'itineraries', 'travelIconData.ts');
    let content = fs.readFileSync(tzPath, 'utf8');

    // 1. CLEAN THE FILE
    let lines = content.split('\n');
    let items = [];
    for (let i = 0; i < lines.length; i++) {
        if (lines[i].includes('mk(')) {
            let mks = [...lines[i].matchAll(/mk\('([^']+)',\s*'([^']+)',\s*(C\d+),\s*'([^']+)'/g)];
            if (mks.length > 0) {
                let leadingWhitespaceMatch = lines[i].match(/^\s*/);
                let leadingWhitespace = leadingWhitespaceMatch ? leadingWhitespaceMatch[0] : '';

                let newLine = leadingWhitespace;
                for (let j = 0; j < mks.length; j++) {
                    newLine += `mk('${mks[j][1]}', '${mks[j][2]}', ${mks[j][3]}, '${mks[j][4]}')`;
                    if (j < mks.length - 1) {
                        newLine += ', ';
                    } else {
                        newLine += ',';
                    }
                    items.push({ id: mks[j][1], name: mks[j][2], cat: mks[j][3], emoji: mks[j][4] });
                }
                if (lines[i].includes('// Fallback silhouette')) {
                    newLine += ' // Fallback silhouette';
                }
                lines[i] = newLine;
            }
        }
    }
    content = lines.join('\n');

    console.log(`Cleaned file! Extracted ${items.length} items. Fetching SVGs...`);

    const catsMap = {
        'C1': 'Big 5 & Large Mammals', 'C2': 'Antelopes & Herbivores', 'C3': 'Primates',
        'C4': 'Birds', 'C5': 'Reptiles & Amphibians', 'C6': 'Insects & Arachnids',
        'C7': 'Marine Life', 'C8': 'Predators & Carnivores', 'C9': 'Nature & Scenery',
        'C10': 'Culture & Heritage', 'C11': 'Activities & Attractions', 'C12': 'Tracks & Signs'
    };

    let count = 0;
    for (let item of items) {
        let catName = catsMap[item.cat];
        let svgBody = await getIconPath(item.id, catName);
        if (svgBody) {
            // Replace ONLY the clean parameter signature to safely append the SVG
            let cleanCall = `mk('${item.id}', '${item.name}', ${item.cat}, '${item.emoji}')`;
            let newCall = `mk('${item.id}', '${item.name}', ${item.cat}, '${item.emoji}', \`${svgBody}\`)`;
            content = content.replace(cleanCall, newCall);
        }
        count++;
        if (count % 20 === 0) console.log(`Processed ${count}/${items.length}`);
    }

    fs.writeFileSync(tzPath, content, 'utf8');
    console.log('Successfully completed updateIconsClean!');
}

run();
