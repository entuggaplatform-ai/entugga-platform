const fs = require('fs');
const filePath = 'components/itineraries/travelIconData.ts';
let content = fs.readFileSync(filePath, 'utf8');
let lines = content.split('\n');
let fixed = 0;
for (let i = 0; i < lines.length; i++) {
    if (lines[i].match(/^\s*mk\(/)) {
        let firstTick = lines[i].indexOf('\`');
        if (firstTick !== -1) {
            let secondTick = lines[i].indexOf('\`', firstTick + 1);
            if (secondTick !== -1) {
                let cleanLine = lines[i].substring(0, secondTick + 1) + '),';
                if (lines[i].includes('// Fallback silhouette')) {
                    cleanLine += ' // Fallback silhouette';
                }
                
                if (lines[i].trim() !== cleanLine.trim() && lines[i] !== cleanLine) {
                    lines[i] = cleanLine;
                    fixed++;
                }
            }
        }
    }
}
fs.writeFileSync(filePath, lines.join('\n'), 'utf8');
console.log('Fixed lines:', fixed);
