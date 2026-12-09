const fs = require('node:fs');
const path = require('node:path');
const { createRequire } = require('node:module');
const { payload } = require('../src/data/exhibition-qr.json');

// Use the QR encoder already installed with Expo CLI.
const expoRequire = createRequire(require.resolve('@expo/cli'));
const { toQR } = expoRequire('toqr');
const modules = toQR(payload);
const side = Math.sqrt(modules.length);
const margin = 4;
const size = side + 2 * margin;
const dark = [];

for (let y = 0; y < side; y += 1) {
  for (let x = 0; x < side; x += 1) {
    if (modules[y * side + x]) dark.push(`M${x + margin},${y + margin}h1v1h-1z`);
  }
}

const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="100mm" height="100mm" viewBox="0 0 ${size} ${size}" shape-rendering="crispEdges">
  <title>PPODEUK EXHIBITION VISIT QR</title>
  <rect width="${size}" height="${size}" fill="white"/>
  <path fill="black" d="${dark.join('')}"/>
</svg>
`;
const output = path.resolve(__dirname, '../assets/exhibition-visit-qr.svg');
fs.writeFileSync(output, svg);
console.log(output);
