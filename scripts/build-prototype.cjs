const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');

const htmlPath = path.join(
  root, 'prototype', 'index.html'
);

const dataPath = path.join(
  root, 'data', 'baths.json'
);

const outputDir = path.join(
  root, 'src', 'features', 'prototype'
);

const outputPath = path.join(
  outputDir, 'prototypeHtml.ts'
);

let html = fs.readFileSync(htmlPath, 'utf8');

const bathData = JSON.parse(
  fs.readFileSync(dataPath, 'utf8')
);

// 기존 fetch 방식 대신 앱 내부 데이터를 사용
const dataScript =
  '<script>window.BATHDATA = ' +
  JSON.stringify(bathData).replace(/</g, '\\u003c') +
  ';</script>';

html = html.replace(
  /fetch\('baths\.json'\)[\s\S]*?window\.BATHDATA_ERROR = true; schedule\(\); \}\);/,
  ''
);

html = html.replace(
  '</head>',
  dataScript + '\n</head>'
);

fs.mkdirSync(outputDir, { recursive: true });

fs.writeFileSync(
  outputPath,
  '// Auto-generated file. Do not edit directly.\n' +
  'export const prototypeHtml = ' +
  JSON.stringify(html) +
  ';\n',
  'utf8'
);

console.log('PPODEUK prototype build complete!');
console.log(outputPath);