const fs = require('fs');
const filePath = 'components/itineraries/travelIconData.ts';
let content = fs.readFileSync(filePath, 'utf8');
let lines = content.split('\n');
let fixed = 0;
for (let i = 0; i < lines.length; i++) {
    if (lines[i].includes("mk(") && lines[i].includes("\`")) {
        let lastBacktick = lines[i].lastIndexOf("\`");
        if (lastBacktick !== -1) {
            let after = lines[i].substring(lastBacktick + 1).trim();
            if (after === "") {
                lines[i] = lines[i] + "),";
                fixed++;
            } else if (after === ")") {
                lines[i] = lines[i] + ",";
                fixed++;
            } else if (after === ");") {
                lines[i] = lines[i].substring(0, lastBacktick + 1) + "),";
                fixed++;
            }
        }
    }
}
fs.writeFileSync(filePath, lines.join('\n'), 'utf8');
console.log('Fixed lines:', fixed);
