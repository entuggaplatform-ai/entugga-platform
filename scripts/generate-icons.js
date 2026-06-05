const fs = require('fs');
const path = require('path');
const sharp = require('sharp');
let pngToIco = require('png-to-ico');

if (pngToIco && typeof pngToIco !== 'function' && typeof pngToIco.default === 'function') {
  pngToIco = pngToIco.default;
}

const logoPath = path.join(__dirname, '..', 'public', 'images', 'logo.png');
const outputPngPath = path.join(__dirname, '..', 'assets', 'icons', 'icon.png');
const outputIcoPath = path.join(__dirname, '..', 'assets', 'icons', 'icon.ico');

async function generateIcons() {
  try {
    console.log('🔄 Checking if logo.png exists...');
    if (!fs.existsSync(logoPath)) {
      console.error(`❌ Logo not found at ${logoPath}`);
      process.exit(1);
    }

    console.log('📐 Resizing logo to 256x256 square (maintaining aspect ratio with transparency)...');
    // Ensure the output directory exists
    const iconsDir = path.dirname(outputPngPath);
    if (!fs.existsSync(iconsDir)) {
      fs.mkdirSync(iconsDir, { recursive: true });
    }

    await sharp(logoPath)
      .resize(256, 256, {
        fit: 'contain',
        background: { r: 0, g: 0, b: 0, alpha: 0 }
      })
      .toFile(outputPngPath);

    console.log(`✅ Saved square PNG to: ${outputPngPath}`);

    console.log('📦 Converting PNG to ICO...');
    if (typeof pngToIco !== 'function') {
      throw new Error('pngToIco is not a function');
    }
    const icoBuf = await pngToIco(outputPngPath);
    fs.writeFileSync(outputIcoPath, icoBuf);

    console.log(`✅ Saved ICO icon to: ${outputIcoPath}`);
    console.log('\n🎉 Icon generation completed successfully!');
  } catch (error) {
    console.error('❌ Error generating icons:', error);
    process.exit(1);
  }
}

generateIcons();
