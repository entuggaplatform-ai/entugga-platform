/**
 * setIconViewBoxes.js
 *
 * Systematically adds the correct `viewBox` string to every icon entry in travelIconData.ts.
 *
 * Strategy:
 *  - The `TravelIcon` interface gets a `viewBox?: string` field
 *  - The `mk()` helper gets a 6th optional `viewBox` arg
 *  - Each mk(...) call is patched to include the correct viewBox based on:
 *      • Presence of 'url(#SVG' in the path => '0 0 32 32' (fluent-emoji style)
 *      • Max numeric coordinate > 260   => '0 0 512 512' (game-icons large)
 *      • Max numeric coordinate > 100   => '0 0 256 256'
 *      • Max numeric coordinate > 48    => '0 0 64 64'
 *      • Max numeric coordinate > 32    => '0 0 32 32'
 *      • Otherwise                      => '0 0 24 24'
 *  - Icons with no path get no viewBox tag (emoji fallback handles them)
 */

const fs = require('fs');
const path = require('path');

const ICON_FILE = path.join(__dirname, 'components', 'itineraries', 'travelIconData.ts');

function detectViewBox(pathStr) {
    if (!pathStr) return null;
    if (pathStr.includes('url(#SVG')) return '0 0 32 32'; // clip-path pattern (fluent emoji)

    // Scan for max numeric coordinate
    const nums = pathStr.match(/\b\d+(\.\d+)?\b/g);
    if (!nums) return '0 0 24 24';

    let max = 0;
    for (const n of nums) {
        const val = parseFloat(n);
        if (val > max) max = val;
    }

    if (max > 600) return '0 0 1024 1024';
    if (max > 260) return '0 0 512 512';
    if (max > 100) return '0 0 256 256';
    if (max > 48) return '0 0 64 64';
    if (max > 32) return '0 0 32 32';
    if (max > 16) return '0 0 24 24';
    return '0 0 16 16';
}

function main() {
    let src = fs.readFileSync(ICON_FILE, 'utf8');

    // 1. Update TravelIcon interface: add viewBox field
    src = src.replace(
        /export interface TravelIcon \{[\s\S]*?\}/,
        `export interface TravelIcon {\n    id: string;\n    name: string;\n    category: string;\n    emoji?: string;\n    path?: string; // SVG inner HTML\n    viewBox?: string; // correct viewBox string e.g. '0 0 512 512'\n}`
    );

    // 2. Update mk() helper signature to accept viewBox
    src = src.replace(
        /const mk = \(id: string, name: string, cat: string, emoji: string, path\?:.*?\): TravelIcon => \(\{.*?\}\);/,
        `const mk = (id: string, name: string, cat: string, emoji: string, path?: string, viewBox?: string): TravelIcon => ({ id, name, category: cat, emoji, path, viewBox });`
    );

    // 3. Find every mk(...) call and inject the correct viewBox as last arg
    // Pattern: mk('id', 'Name', Cx, 'emoji', \`...\`) or mk('id', 'Name', Cx, 'emoji')
    // We need to handle both: with path and without path
    let count = 0;
    src = src.replace(/mk\('([^']+)',\s*'([^']+)',\s*(\w+),\s*'([^']+)'(?:,\s*(`[\s\S]*?`))?\)/g, (match, id, name, cat, emoji, pathArg) => {
        if (!pathArg) {
            // No path, no viewBox needed
            return match;
        }
        // Extract the raw path string (remove backticks)
        const rawPath = pathArg.slice(1, -1); // remove leading/trailing backtick
        const vb = detectViewBox(rawPath);
        count++;
        return `mk('${id}', '${name}', ${cat}, '${emoji}', ${pathArg}, '${vb}')`;
    });

    console.log(`✅ Updated ${count} icon entries with correct viewBox.`);

    fs.writeFileSync(ICON_FILE, src, 'utf8');
    console.log(`✅ Written: ${ICON_FILE}`);
}

main();
