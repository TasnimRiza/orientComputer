/**
 * Generates full-bleed catalogue SVG product images (no tiny icon look).
 * Run: node generateProductImages.js
 */
const fs = require('fs');
const path = require('path');

const DIR = path.join(__dirname, 'uploads', 'products');
fs.mkdirSync(DIR, { recursive: true });

function wrap(art) {
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="900" height="700" viewBox="0 0 900 700">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#ffffff"/>
      <stop offset="100%" stop-color="#eef2f5"/>
    </linearGradient>
    <linearGradient id="body" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#2a3544"/>
      <stop offset="100%" stop-color="#0c1219"/>
    </linearGradient>
    <linearGradient id="teal" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#5eead4"/>
      <stop offset="100%" stop-color="#0fb89a"/>
    </linearGradient>
    <filter id="soft" x="-15%" y="-15%" width="130%" height="130%">
      <feDropShadow dx="0" dy="18" stdDeviation="22" flood-color="#0c1219" flood-opacity="0.22"/>
    </filter>
  </defs>
  <rect width="900" height="700" fill="url(#bg)"/>
  <ellipse cx="450" cy="620" rx="280" ry="28" fill="#0c1219" opacity="0.08"/>
  <g filter="url(#soft)">${art}</g>
</svg>`;
}

const products = {
  'ups-offline.svg': `
    <rect x="180" y="200" width="540" height="280" rx="28" fill="url(#body)"/>
    <rect x="220" y="240" width="260" height="110" rx="14" fill="#111827"/>
    <rect x="245" y="265" width="140" height="18" rx="4" fill="url(#teal)"/>
    <rect x="245" y="300" width="100" height="14" rx="3" fill="#64748b"/>
    <rect x="520" y="250" width="55" height="70" rx="10" fill="url(#teal)"/>
    <rect x="600" y="250" width="55" height="70" rx="10" fill="#334155"/>
    <rect x="230" y="390" width="130" height="50" rx="10" fill="#334155"/>
    <rect x="385" y="390" width="130" height="50" rx="10" fill="#334155"/>
    <rect x="540" y="390" width="130" height="50" rx="10" fill="#334155"/>
  `,
  'ups.svg': `
    <rect x="250" y="110" width="400" height="460" rx="26" fill="url(#body)"/>
    <rect x="290" y="160" width="320" height="120" rx="14" fill="#111827"/>
    <rect x="315" y="190" width="160" height="20" rx="4" fill="url(#teal)"/>
    <rect x="315" y="230" width="110" height="14" rx="3" fill="#64748b"/>
    <circle cx="560" cy="220" r="22" fill="url(#teal)"/>
    <rect x="300" y="320" width="300" height="55" rx="10" fill="#334155"/>
    <rect x="300" y="395" width="300" height="55" rx="10" fill="#334155"/>
    <rect x="300" y="470" width="140" height="50" rx="10" fill="url(#teal)"/>
    <rect x="460" y="470" width="140" height="50" rx="10" fill="#1e293b"/>
  `,
  'phone.svg': `
    <rect x="240" y="90" width="420" height="500" rx="28" fill="url(#body)"/>
    <rect x="280" y="130" width="340" height="140" rx="16" fill="#111827"/>
    <rect x="305" y="160" width="200" height="20" rx="4" fill="url(#teal)"/>
    <rect x="305" y="200" width="150" height="14" rx="3" fill="#64748b"/>
    <rect x="305" y="225" width="110" height="14" rx="3" fill="#64748b"/>
    ${[0,1,2,3].map((r) => [0,1,2].map((c) =>
      `<rect x="${290 + c * 110}" y="${310 + r * 55}" width="90" height="40" rx="10" fill="${r===3&&c===1?'url(#teal)':'#334155'}"/>`
    ).join('')).join('')}
  `,
  'printer.svg': `
    <rect x="160" y="280" width="580" height="230" rx="24" fill="url(#body)"/>
    <rect x="210" y="160" width="480" height="140" rx="18" fill="#1a2330"/>
    <rect x="245" y="195" width="240" height="22" rx="4" fill="url(#teal)"/>
    <rect x="245" y="240" width="160" height="16" rx="3" fill="#64748b"/>
    <rect x="220" y="330" width="460" height="100" rx="12" fill="#111827"/>
    <rect x="250" y="360" width="400" height="16" rx="3" fill="#e2e8f0" opacity="0.85"/>
    <rect x="250" y="390" width="320" height="16" rx="3" fill="#e2e8f0" opacity="0.5"/>
    <circle cx="680" cy="320" r="16" fill="url(#teal)"/>
  `,
  'webcam.svg': `
    <rect x="270" y="150" width="360" height="280" rx="40" fill="url(#body)"/>
    <circle cx="450" cy="290" r="95" fill="#111827" stroke="#5eead4" stroke-width="10"/>
    <circle cx="450" cy="290" r="50" fill="url(#teal)" opacity="0.55"/>
    <circle cx="450" cy="290" r="18" fill="#f8fafc"/>
    <rect x="390" y="430" width="120" height="36" rx="12" fill="#334155"/>
    <path d="M340 466 Q450 540 560 466" fill="none" stroke="#475569" stroke-width="16" stroke-linecap="round"/>
  `,
  'keyboard.svg': `
    <rect x="90" y="210" width="560" height="230" rx="22" fill="url(#body)"/>
    ${[0,1,2,3,4].map((r) => [0,1,2,3,4,5,6,7,8,9,10,11].map((c) =>
      `<rect x="${120 + c * 42}" y="${245 + r * 36}" width="34" height="26" rx="5" fill="${(r+c)%7===0?'url(#teal)':'#334155'}"/>`
    ).join('')).join('')}
    <rect x="690" y="250" width="130" height="170" rx="55" fill="url(#body)"/>
    <circle cx="755" cy="310" r="28" fill="url(#teal)"/>
    <rect x="720" y="360" width="70" height="40" rx="12" fill="#334155"/>
  `,
  'ram.svg': `
    <g transform="translate(200,120)">
      <rect x="0" y="0" width="100" height="420" rx="12" fill="url(#body)"/>
      <rect x="16" y="30" width="68" height="240" rx="8" fill="url(#teal)"/>
      <rect x="24" y="300" width="52" height="80" rx="6" fill="#334155"/>
      <rect x="140" y="0" width="100" height="420" rx="12" fill="url(#body)"/>
      <rect x="156" y="30" width="68" height="240" rx="8" fill="#5eead4" opacity="0.85"/>
      <rect x="164" y="300" width="52" height="80" rx="6" fill="#334155"/>
      <rect x="280" y="40" width="100" height="420" rx="12" fill="url(#body)" opacity="0.45"/>
      <rect x="420" y="40" width="100" height="420" rx="12" fill="url(#body)" opacity="0.25"/>
    </g>
  `,
  'case.svg': `
    <rect x="250" y="70" width="400" height="540" rx="22" fill="url(#body)"/>
    <rect x="280" y="110" width="260" height="460" rx="14" fill="#0b1220" stroke="#5eead4" stroke-width="3"/>
    <circle cx="410" cy="300" r="70" fill="none" stroke="url(#teal)" stroke-width="10" opacity="0.7"/>
    <circle cx="410" cy="300" r="28" fill="url(#teal)" opacity="0.45"/>
    <rect x="570" y="140" width="50" height="100" rx="8" fill="url(#teal)"/>
    <rect x="570" y="270" width="50" height="50" rx="8" fill="#334155"/>
    <rect x="570" y="350" width="50" height="50" rx="8" fill="#334155"/>
  `,
  'psu.svg': `
    <rect x="170" y="180" width="560" height="320" rx="24" fill="url(#body)"/>
    <circle cx="340" cy="340" r="100" fill="#111827" stroke="#64748b" stroke-width="12"/>
    <circle cx="340" cy="340" r="42" fill="url(#teal)" opacity="0.55"/>
    <rect x="480" y="230" width="200" height="32" rx="6" fill="url(#teal)"/>
    <rect x="480" y="290" width="170" height="20" rx="4" fill="#64748b"/>
    <rect x="480" y="330" width="150" height="20" rx="4" fill="#64748b"/>
    <rect x="480" y="390" width="60" height="50" rx="8" fill="#334155"/>
    <rect x="560" y="390" width="60" height="50" rx="8" fill="#334155"/>
    <rect x="640" y="390" width="60" height="50" rx="8" fill="#334155"/>
  `,
  'ips.svg': `
    <rect x="220" y="120" width="460" height="440" rx="26" fill="url(#body)"/>
    <rect x="260" y="170" width="380" height="140" rx="16" fill="#111827"/>
    <path d="M290 250 Q360 180 430 250 T570 250" fill="none" stroke="url(#teal)" stroke-width="10" stroke-linecap="round"/>
    <rect x="275" y="350" width="160" height="70" rx="12" fill="url(#teal)"/>
    <rect x="465" y="350" width="160" height="70" rx="12" fill="#334155"/>
    <rect x="275" y="450" width="350" height="55" rx="12" fill="#1e293b"/>
  `,
  'battery.svg': `
    <rect x="200" y="200" width="500" height="300" rx="28" fill="url(#body)"/>
    <rect x="280" y="150" width="110" height="60" rx="10" fill="#64748b"/>
    <rect x="510" y="150" width="110" height="60" rx="10" fill="url(#teal)"/>
    <text x="450" y="340" text-anchor="middle" font-family="Segoe UI, Arial" font-size="72" font-weight="700" fill="#5eead4">12V</text>
    <text x="450" y="410" text-anchor="middle" font-family="Segoe UI, Arial" font-size="32" fill="#94a3b8">100Ah VRLA</text>
  `,
  'inverter.svg': `
    <rect x="250" y="90" width="400" height="500" rx="26" fill="url(#body)"/>
    <rect x="290" y="140" width="320" height="110" rx="14" fill="#111827"/>
    <rect x="315" y="175" width="170" height="20" rx="4" fill="url(#teal)"/>
    <rect x="315" y="210" width="120" height="14" rx="3" fill="#64748b"/>
    <rect x="295" y="290" width="100" height="100" rx="14" fill="url(#teal)"/>
    <rect x="420" y="290" width="100" height="100" rx="14" fill="#334155"/>
    <rect x="545" y="290" width="65" height="100" rx="14" fill="#334155"/>
    <rect x="295" y="430" width="310" height="80" rx="14" fill="#1e293b"/>
    <circle cx="360" cy="470" r="14" fill="url(#teal)"/>
    <circle cx="420" cy="470" r="14" fill="#5eead4" opacity="0.5"/>
    <circle cx="480" cy="470" r="14" fill="#64748b"/>
  `,
  'projector.svg': `
    <rect x="140" y="190" width="620" height="300" rx="36" fill="url(#body)"/>
    <circle cx="320" cy="340" r="105" fill="#111827" stroke="#64748b" stroke-width="14"/>
    <circle cx="320" cy="340" r="52" fill="url(#teal)" opacity="0.5"/>
    <circle cx="320" cy="340" r="20" fill="#f8fafc"/>
    <rect x="470" y="240" width="230" height="28" rx="6" fill="url(#teal)"/>
    <rect x="470" y="295" width="180" height="18" rx="4" fill="#64748b"/>
    <rect x="470" y="335" width="200" height="18" rx="4" fill="#64748b"/>
    <rect x="470" y="390" width="90" height="42" rx="10" fill="#334155"/>
    <rect x="590" y="390" width="90" height="42" rx="10" fill="#334155"/>
  `,
};

for (const [file, art] of Object.entries(products)) {
  fs.writeFileSync(path.join(DIR, file), wrap(art), 'utf8');
  console.log('[ok]', file);
}
console.log('[done]', Object.keys(products).length);
