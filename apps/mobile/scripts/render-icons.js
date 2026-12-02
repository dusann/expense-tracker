// Regenerate the app icons: npm i --no-save @resvg/resvg-js && node scripts/render-icons.js assets/images
// Renders the app icon set: a white Lucide "wallet" glyph on the brand green (#166534).
const { Resvg } = require('@resvg/resvg-js');
const fs = require('fs');
const path = require('path');

const out = process.argv[2];
const GREEN = '#166534';
const PATHS = [
  'M19 7V4a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v4h-3a2 2 0 0 0 0 4h3a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1',
  'M3 5v14a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-4',
];

const glyph = (canvas, size, color, strokeWidth = 1.75) => {
  const scale = size / 24;
  const offset = (canvas - size) / 2;
  return `<g transform="translate(${offset} ${offset}) scale(${scale})" fill="none" stroke="${color}"
    stroke-width="${strokeWidth}" stroke-linecap="round" stroke-linejoin="round">
    ${PATHS.map((d) => `<path d="${d}"/>`).join('')}</g>`;
};

const svg = (canvas, body) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${canvas}" height="${canvas}" viewBox="0 0 ${canvas} ${canvas}">${body}</svg>`;

const files = {
  // iOS / default icon: full-bleed square (the OS rounds the corners).
  'icon.png': svg(
    1024,
    `<rect width="1024" height="1024" fill="${GREEN}"/>${glyph(1024, 540, '#FFFFFF')}`,
  ),
  // Android adaptive icon: glyph inside the 66% safe zone, on a green layer.
  'android-icon-foreground.png': svg(512, glyph(512, 220, '#FFFFFF')),
  'android-icon-background.png': svg(512, `<rect width="512" height="512" fill="${GREEN}"/>`),
  'android-icon-monochrome.png': svg(432, glyph(432, 186, '#000000')),
  // Splash: a rounded green tile, shown small on the light background.
  'splash-icon.png': svg(
    1024,
    `<rect x="112" y="112" width="800" height="800" rx="180" fill="${GREEN}"/>${glyph(1024, 440, '#FFFFFF')}`,
  ),
  'favicon.png': svg(
    48,
    `<rect width="48" height="48" rx="10" fill="${GREEN}"/>${glyph(48, 30, '#FFFFFF', 2)}`,
  ),
};

for (const [name, markup] of Object.entries(files)) {
  const png = new Resvg(markup, { background: 'rgba(0,0,0,0)' }).render().asPng();
  fs.writeFileSync(path.join(out, name), png);
  console.log(name, png.length);
}
