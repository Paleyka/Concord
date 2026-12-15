// Генератор иллюстраций продукции CONCORD в едином стиле.
// Все изображения — векторные «студийные» рендеры фирменной коллекции.
// Их легко заменить реальными фотографиями: см. README.md → «Фотографии».

export const C = {
  navy950: '#050F20',
  navy900: '#07152B',
  navy800: '#0B1F3F',
  navy700: '#122B55',
  navy600: '#1A3A6E',
  blue: '#1E50D6',
  blueLight: '#4A78F0',
  silver: '#C9D2DE',
  silverDark: '#8E9BAE',
  white: '#FFFFFF',
  paper: '#F2F4F7',
};

/* ---------- общие определения ---------- */
export function defs() {
  return `<defs>
  <linearGradient id="gNavy" x1="0" y1="0" x2="1" y2="1">
    <stop offset="0" stop-color="#1B3B72"/><stop offset=".55" stop-color="#0E2550"/><stop offset="1" stop-color="#081A38"/>
  </linearGradient>
  <linearGradient id="gNavyV" x1="0" y1="0" x2="1" y2="0">
    <stop offset="0" stop-color="#0A1C3D"/><stop offset=".28" stop-color="#1D3F7A"/><stop offset=".42" stop-color="#14315F"/><stop offset="1" stop-color="#081733"/>
  </linearGradient>
  <linearGradient id="gNavyTop" x1="0" y1="0" x2="1" y2="1">
    <stop offset="0" stop-color="#2A4E8C"/><stop offset="1" stop-color="#173566"/>
  </linearGradient>
  <linearGradient id="gNavySide" x1="0" y1="0" x2="1" y2="0">
    <stop offset="0" stop-color="#0A1A36"/><stop offset="1" stop-color="#06122A"/>
  </linearGradient>
  <linearGradient id="gBlue" x1="0" y1="0" x2="1" y2="1">
    <stop offset="0" stop-color="#3D6CEB"/><stop offset=".6" stop-color="#1E50D6"/><stop offset="1" stop-color="#1640AE"/>
  </linearGradient>
  <linearGradient id="gBlueV" x1="0" y1="0" x2="1" y2="0">
    <stop offset="0" stop-color="#1640AE"/><stop offset=".3" stop-color="#4A78F0"/><stop offset=".45" stop-color="#2A5BDE"/><stop offset="1" stop-color="#1238A0"/>
  </linearGradient>
  <linearGradient id="gSilver" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#F4F6F9"/><stop offset=".35" stop-color="#C9D2DE"/><stop offset=".5" stop-color="#EEF1F5"/><stop offset=".75" stop-color="#9AA7B9"/><stop offset="1" stop-color="#D6DDE6"/>
  </linearGradient>
  <linearGradient id="gSilverH" x1="0" y1="0" x2="1" y2="0">
    <stop offset="0" stop-color="#8E9BAE"/><stop offset=".25" stop-color="#EEF1F5"/><stop offset=".45" stop-color="#C3CCD8"/><stop offset=".8" stop-color="#E4E9EF"/><stop offset="1" stop-color="#9AA7B9"/>
  </linearGradient>
  <linearGradient id="gWhite" x1="0" y1="0" x2="1" y2="1">
    <stop offset="0" stop-color="#FFFFFF"/><stop offset=".7" stop-color="#EEF1F5"/><stop offset="1" stop-color="#D9DFE7"/>
  </linearGradient>
  <linearGradient id="gWhiteV" x1="0" y1="0" x2="1" y2="0">
    <stop offset="0" stop-color="#D5DCE5"/><stop offset=".3" stop-color="#FFFFFF"/><stop offset=".55" stop-color="#F1F4F7"/><stop offset="1" stop-color="#C8D0DA"/>
  </linearGradient>
  <linearGradient id="gWhiteSide" x1="0" y1="0" x2="1" y2="0">
    <stop offset="0" stop-color="#C9D1DB"/><stop offset="1" stop-color="#AEB8C5"/>
  </linearGradient>
  <linearGradient id="gGraphite" x1="0" y1="0" x2="1" y2="1">
    <stop offset="0" stop-color="#2B3546"/><stop offset="1" stop-color="#121A27"/>
  </linearGradient>
  <linearGradient id="gKraft" x1="0" y1="0" x2="1" y2="1">
    <stop offset="0" stop-color="#F7F4EE"/><stop offset="1" stop-color="#E2DDD3"/>
  </linearGradient>
  <linearGradient id="gGlass" x1="0" y1="0" x2="1" y2="0">
    <stop offset="0" stop-color="#BFD0F5" stop-opacity=".55"/><stop offset=".35" stop-color="#FFFFFF" stop-opacity=".85"/><stop offset=".6" stop-color="#9DB6EE" stop-opacity=".45"/><stop offset="1" stop-color="#E4ECFC" stop-opacity=".75"/>
  </linearGradient>
  <radialGradient id="gShadow" cx=".5" cy=".5" r=".5">
    <stop offset="0" stop-color="#000" stop-opacity=".45"/><stop offset="1" stop-color="#000" stop-opacity="0"/>
  </radialGradient>
  <radialGradient id="gGlow" cx=".5" cy=".45" r=".55">
    <stop offset="0" stop-color="#2D5BD8" stop-opacity=".55"/><stop offset=".5" stop-color="#173A86" stop-opacity=".25"/><stop offset="1" stop-color="#07152B" stop-opacity="0"/>
  </radialGradient>
  <radialGradient id="gLight" cx=".5" cy=".42" r=".7">
    <stop offset="0" stop-color="#FFFFFF"/><stop offset=".6" stop-color="#F4F6F9"/><stop offset="1" stop-color="#E3E8EE"/>
  </radialGradient>
  <linearGradient id="gSheen" x1="0" y1="0" x2="1" y2="0">
    <stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff" stop-opacity=".18"/><stop offset="1" stop-color="#fff" stop-opacity="0"/>
  </linearGradient>
</defs>`;
}

/* ---------- фирменный знак ---------- */
// Двойная «C»: две концентрические разомкнутые дуги — согласие (concord).
export function mark(cx, cy, r, color, sw) {
  const s = sw ?? r * 0.26;
  const arc = (R) => {
    const a = (40 * Math.PI) / 180;
    const x = (R * Math.cos(a)).toFixed(2), y = (R * Math.sin(a)).toFixed(2);
    return `M${(cx + +x).toFixed(2)} ${(cy - +y).toFixed(2)} A${R} ${R} 0 1 0 ${(cx + +x).toFixed(2)} ${(cy + +y).toFixed(2)}`;
  };
  return `<g fill="none" stroke="${color}" stroke-width="${s}" stroke-linecap="round"><path d="${arc(r)}"/><path d="${arc(r * 0.52)}"/></g>`;
}

export function wordmark(x, y, size, color, anchor = 'middle', withMark = true, tracking = 0.28) {
  const t = `<text x="${x}" y="${y}" fill="${color}" font-family="Manrope, Arial, sans-serif" font-weight="700" font-size="${size}" letter-spacing="${(size * tracking).toFixed(2)}" text-anchor="${anchor}">CONCORD</text>`;
  if (!withMark) return t;
  return mark(x, y - size * 2.1, size * 0.95, color) + t;
}

/* ---------- предметы (локальные координаты) ---------- */
const shadow = (cx, cy, rx, ry, o = 1) =>
  `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="url(#gShadow)" opacity="${o}"/>`;

export const items = {
  notebook() { // 260x340
    return `<g>
  ${shadow(135, 340, 150, 16)}
  <rect x="14" y="6" width="248" height="330" rx="6" fill="#E9EDF2"/>
  <rect x="14" y="10" width="248" height="322" rx="5" fill="#D3DAE3"/>
  <rect x="0" y="0" width="252" height="334" rx="7" fill="url(#gNavy)"/>
  <rect x="0" y="0" width="24" height="334" rx="7" fill="#081733"/>
  <rect x="22" y="0" width="2" height="334" fill="#1F4482" opacity=".8"/>
  <rect x="206" y="0" width="12" height="334" fill="url(#gBlueV)"/>
  <rect x="0.5" y="0.5" width="251" height="333" rx="7" fill="none" stroke="#fff" stroke-opacity=".12"/>
  ${mark(118, 140, 26, '#C9D2DE', 6)}
  <text x="118" y="208" fill="#C9D2DE" font-family="Manrope, Arial, sans-serif" font-weight="700" font-size="17" letter-spacing="5" text-anchor="middle">CONCORD</text>
  <rect x="88" y="222" width="60" height="1.5" fill="#C9D2DE" opacity=".5"/>
  <path d="M150 334 L150 372 L158 364 L166 372 L166 334 Z" fill="#1E50D6"/>
  <rect x="0" y="0" width="252" height="334" rx="7" fill="url(#gSheen)" opacity=".5"/>
</g>`;
  },

  pen() { // horizontal 300x24
    return `<g>
  ${shadow(150, 30, 150, 7, .8)}
  <path d="M0 12 L26 6 L26 18 Z" fill="#7F8B9C"/>
  <path d="M0 12 L8 10.2 L8 13.8 Z" fill="#2B3546"/>
  <rect x="26" y="4" width="64" height="16" rx="2" fill="#0D224A"/>
  <rect x="26" y="5" width="64" height="5" rx="2" fill="#2C5296" opacity=".7"/>
  <rect x="90" y="2.5" width="8" height="19" fill="url(#gSilver)"/>
  <rect x="98" y="3" width="190" height="18" rx="3" fill="url(#gSilver)"/>
  <rect x="288" y="4" width="12" height="16" rx="5" fill="url(#gSilver)"/>
  <rect x="190" y="-4" width="86" height="7" rx="3" fill="url(#gSilver)" stroke="#8E9BAE" stroke-width=".8"/>
  <text x="150" y="16" fill="#3A4659" font-family="Manrope, Arial, sans-serif" font-weight="700" font-size="9" letter-spacing="2.4" text-anchor="middle" opacity=".85">CONCORD</text>
</g>`;
  },

  tumbler() { // 150x290
    return `<g>
  ${shadow(75, 290, 90, 12)}
  <path d="M8 40 L142 40 L128 280 Q75 292 22 280 Z" fill="url(#gNavyV)"/>
  <path d="M22 280 Q75 292 128 280 L127 270 Q75 281 23 270 Z" fill="#06122A" opacity=".6"/>
  <rect x="2" y="16" width="146" height="28" rx="6" fill="url(#gSilverH)"/>
  <path d="M10 16 Q75 2 140 16 Z" fill="#DCE2EA"/>
  <rect x="40" y="6" width="50" height="8" rx="3" fill="#8E9BAE"/>
  <rect x="2" y="38" width="146" height="5" fill="#6E7B8E" opacity=".6"/>
  ${mark(75, 130, 17, '#C9D2DE', 4)}
  <text x="75" y="175" fill="#C9D2DE" font-family="Manrope, Arial, sans-serif" font-weight="700" font-size="11" letter-spacing="3.2" text-anchor="middle">CONCORD</text>
</g>`;
  },

  bottle() { // 120x330
    return `<g>
  ${shadow(60, 330, 76, 11)}
  <rect x="38" y="0" width="44" height="40" rx="8" fill="url(#gGraphite)"/>
  <path d="M44 0 Q60 -14 76 0" fill="none" stroke="#2B3546" stroke-width="7"/>
  <rect x="42" y="36" width="36" height="12" fill="url(#gSilverH)"/>
  <path d="M42 48 Q6 64 6 110 L6 306 Q6 326 26 326 L94 326 Q114 326 114 306 L114 110 Q114 64 78 48 Z" fill="url(#gWhiteV)"/>
  <path d="M6 296 L114 296 L114 306 Q114 326 94 326 L26 326 Q6 326 6 306 Z" fill="#B9C3D0" opacity=".55"/>
  <rect x="6" y="150" width="108" height="3" fill="#1E50D6"/>
  ${mark(60, 202, 15, '#0B1F3F', 3.6)}
  <text x="60" y="244" fill="#0B1F3F" font-family="Manrope, Arial, sans-serif" font-weight="700" font-size="10" letter-spacing="2.8" text-anchor="middle">CONCORD</text>
</g>`;
  },

  bag() { // 230x330 бумажный пакет
    return `<g>
  ${shadow(118, 330, 140, 14)}
  <path d="M62 70 Q62 -8 116 -8 Q170 -8 170 70" fill="none" stroke="#0B1F3F" stroke-width="5"/>
  <path d="M190 70 L232 58 L232 312 L190 326 Z" fill="url(#gWhiteSide)"/>
  <path d="M190 70 L232 58 L222 64 L200 72 Z" fill="#9AA6B5"/>
  <path d="M211 64 L211 320" stroke="#9AA6B5" stroke-width="1"/>
  <rect x="0" y="70" width="190" height="256" fill="url(#gWhite)"/>
  <rect x="0" y="70" width="190" height="30" fill="#E3E8EE"/>
  <path d="M52 76 Q52 14 106 14 Q160 14 160 76" fill="none" stroke="#0E2550" stroke-width="5"/>
  <circle cx="52" cy="84" r="4" fill="#0B1F3F"/><circle cx="160" cy="84" r="4" fill="#0B1F3F"/>
  <rect x="0" y="292" width="190" height="34" fill="#0B1F3F"/>
  ${mark(95, 180, 24, '#0B1F3F', 5.5)}
  <text x="95" y="238" fill="#0B1F3F" font-family="Manrope, Arial, sans-serif" font-weight="700" font-size="15" letter-spacing="4.4" text-anchor="middle">CONCORD</text>
  <text x="95" y="313" fill="#C9D2DE" font-family="Manrope, Arial, sans-serif" font-weight="600" font-size="8" letter-spacing="3" text-anchor="middle">GIFTS · UST-KAMENOGORSK</text>
</g>`;
  },

  box() { // подарочная коробка 300x230 (3/4 вид)
    return `<g>
  ${shadow(150, 232, 175, 16)}
  <path d="M0 70 L210 70 L210 228 L0 228 Z" fill="url(#gNavy)"/>
  <path d="M210 70 L292 34 L292 186 L210 228 Z" fill="url(#gNavySide)"/>
  <path d="M0 70 L82 34 L292 34 L210 70 Z" fill="url(#gNavyTop)"/>
  <path d="M-4 66 L210 66 L210 96 L-4 96 Z" fill="#163466"/>
  <path d="M210 66 L296 30 L296 58 L210 96 Z" fill="#0B1E40"/>
  <path d="M-4 66 L80 30 L296 30 L210 66 Z" fill="url(#gNavyTop)"/>
  <path d="M-4 66 L210 66" stroke="#fff" stroke-opacity=".18"/>
  <path d="M120 30 L38 66 L58 66 L140 30 Z" fill="url(#gSilverH)"/>
  <rect x="38" y="66" width="20" height="162" fill="url(#gSilverH)"/>
  <path d="M38 66 L58 66 L58 228 L38 228 Z" fill="#000" opacity=".08"/>
  ${mark(134, 140, 18, '#C9D2DE', 4.4)}
  <text x="134" y="186" fill="#C9D2DE" font-family="Manrope, Arial, sans-serif" font-weight="700" font-size="12" letter-spacing="3.4" text-anchor="middle">CONCORD</text>
</g>`;
  },

  giftbox() { // небольшая коробка с бантом-лентой 200x200
    return `<g>
  ${shadow(100, 202, 118, 12)}
  <rect x="0" y="62" width="150" height="138" fill="url(#gBlue)"/>
  <path d="M150 62 L196 40 L196 178 L150 200 Z" fill="#12369A"/>
  <path d="M-4 52 L152 52 L152 80 L-4 80 Z" fill="#2E5FE0"/>
  <path d="M152 52 L200 30 L200 56 L152 80 Z" fill="#1640AE"/>
  <path d="M-4 52 L44 30 L200 30 L152 52 Z" fill="#5582F2"/>
  <rect x="66" y="52" width="16" height="148" fill="url(#gSilverH)"/>
  <path d="M66 52 L114 30 L130 30 L82 52 Z" fill="#E4E9EF"/>
  <path d="M174 41 L174 190" stroke="#C9D2DE" stroke-width="10" opacity=".9"/>
  <path d="M98 41 C 70 0, 40 10, 74 40 Z" fill="none" stroke="url(#gSilverH)" stroke-width="7"/>
  <path d="M98 41 C 126 2, 160 10, 120 41 Z" fill="none" stroke="url(#gSilverH)" stroke-width="7"/>
</g>`;
  },

  tshirt() { // сложенная футболка 240x230
    return `<g>
  ${shadow(120, 232, 140, 12)}
  <path d="M0 26 Q0 6 20 6 L84 6 Q120 40 156 6 L220 6 Q240 6 240 26 L240 222 Q240 230 232 230 L8 230 Q0 230 0 222 Z" fill="url(#gWhite)"/>
  <path d="M84 6 Q120 40 156 6 L146 6 Q120 28 94 6 Z" fill="#C9D1DB"/>
  <path d="M84 6 Q120 48 156 6" fill="none" stroke="#B5BFCC" stroke-width="2"/>
  <path d="M0 40 L40 70 L40 230" fill="none" stroke="#CDD4DE" stroke-width="2"/>
  <path d="M240 40 L200 70 L200 230" fill="none" stroke="#CDD4DE" stroke-width="2"/>
  <path d="M0 40 L40 70 L40 230 L8 230 Q0 230 0 222 Z" fill="#E5E9EF" opacity=".7"/>
  <path d="M240 40 L200 70 L200 230 L232 230 Q240 230 240 222 Z" fill="#DDE2E9" opacity=".7"/>
  ${mark(120, 102, 18, '#0B1F3F', 4.4)}
  <text x="120" y="146" fill="#0B1F3F" font-family="Manrope, Arial, sans-serif" font-weight="700" font-size="12" letter-spacing="3.4" text-anchor="middle">CONCORD</text>
</g>`;
  },

  powerbank() { // 170x250 (вертикально, 3/4)
    return `<g>
  ${shadow(90, 252, 104, 11)}
  <path d="M150 8 L168 18 L168 248 L150 240 Z" fill="#0A1426"/>
  <path d="M14 0 L136 0 L156 10 L32 10 Z" fill="#3A4A63"/>
  <rect x="0" y="0" width="150" height="242" rx="16" fill="url(#gGraphite)"/>
  <rect x="0.5" y="0.5" width="149" height="241" rx="16" fill="none" stroke="#fff" stroke-opacity=".14"/>
  <rect x="58" y="0" width="34" height="4" rx="2" fill="#0A0F18"/>
  <circle cx="60" cy="208" r="3" fill="#4A78F0"/><circle cx="70" cy="208" r="3" fill="#4A78F0"/><circle cx="80" cy="208" r="3" fill="#4A78F0"/><circle cx="90" cy="208" r="3" fill="#3A4659"/>
  ${mark(75, 100, 18, '#C9D2DE', 4.4)}
  <text x="75" y="146" fill="#C9D2DE" font-family="Manrope, Arial, sans-serif" font-weight="700" font-size="11" letter-spacing="3.2" text-anchor="middle">CONCORD</text>
  <rect x="0" y="0" width="150" height="242" rx="16" fill="url(#gSheen)" opacity=".6"/>
</g>`;
  },

  mug() { // керамическая кружка 220x200
    return `<g>
  ${shadow(100, 200, 120, 12)}
  <path d="M150 50 Q214 46 210 104 Q206 160 148 156" fill="none" stroke="#E4E9EF" stroke-width="20"/>
  <path d="M150 50 Q214 46 210 104 Q206 160 148 156" fill="none" stroke="#C3CCD8" stroke-width="4" transform="translate(4 3)" opacity=".6"/>
  <path d="M0 20 L160 20 L160 180 Q160 198 142 198 L18 198 Q0 198 0 180 Z" fill="url(#gWhiteV)"/>
  <ellipse cx="80" cy="20" rx="80" ry="12" fill="#E8EDF2"/>
  <ellipse cx="80" cy="22" rx="72" ry="9" fill="#0B1F3F"/>
  <rect x="0" y="150" width="160" height="10" fill="#1E50D6"/>
  ${mark(80, 82, 18, '#0B1F3F', 4.4)}
  <text x="80" y="126" fill="#0B1F3F" font-family="Manrope, Arial, sans-serif" font-weight="700" font-size="11" letter-spacing="3.2" text-anchor="middle">CONCORD</text>
</g>`;
  },

  hoodie() { // 320x330
    return `<g>
  ${shadow(160, 330, 170, 14)}
  <path d="M110 22 Q160 -18 210 22 L268 44 Q300 56 306 92 L320 290 L282 296 L262 120 L262 312 Q160 324 58 312 L58 120 L38 296 L0 290 L14 92 Q20 56 52 44 Z" fill="url(#gNavy)"/>
  <path d="M110 22 Q160 -18 210 22 Q200 70 160 78 Q120 70 110 22 Z" fill="#0A1B39"/>
  <path d="M124 30 Q160 4 196 30 Q188 62 160 66 Q132 62 124 30 Z" fill="#05102A"/>
  <path d="M146 74 L144 130 M174 74 L176 130" stroke="#C9D2DE" stroke-width="3" stroke-linecap="round"/>
  <path d="M100 220 L220 220 L240 290 L80 290 Z" fill="#0C2149" stroke="#1F4482" stroke-width="1.5"/>
  <path d="M58 300 Q160 312 262 300 L262 312 Q160 324 58 312 Z" fill="#081733"/>
  <path d="M0 284 L38 290 L37 298 L-1 292 Z M282 290 L320 284 L321 292 L283 298 Z" fill="#081733"/>
  ${mark(160, 150, 16, '#C9D2DE', 4)}
  <text x="160" y="190" fill="#C9D2DE" font-family="Manrope, Arial, sans-serif" font-weight="700" font-size="11" letter-spacing="3.2" text-anchor="middle">CONCORD</text>
</g>`;
  },

  cap() { // 280x170
    return `<g>
  ${shadow(140, 168, 150, 10)}
  <path d="M20 130 Q16 20 120 12 Q214 8 226 120 Z" fill="url(#gNavy)"/>
  <path d="M120 12 Q150 60 152 126" fill="none" stroke="#06122A" stroke-width="2" opacity=".7"/>
  <path d="M120 12 Q80 60 70 128" fill="none" stroke="#06122A" stroke-width="2" opacity=".7"/>
  <circle cx="122" cy="12" r="6" fill="#0A1B39"/>
  <path d="M190 118 Q250 116 280 140 Q276 156 250 156 Q210 150 180 140 Z" fill="#0A1B39"/>
  <path d="M20 130 Q120 146 226 120 L222 132 Q120 158 22 142 Z" fill="#081733"/>
  ${mark(104, 72, 16, '#C9D2DE', 4)}
</g>`;
  },

  shopper() { // 230x340
    return `<g>
  ${shadow(115, 340, 135, 13)}
  <path d="M50 120 Q44 -10 115 -10 Q186 -10 180 120" fill="none" stroke="#E2DDD3" stroke-width="16"/>
  <path d="M0 110 L230 110 L224 336 L6 336 Z" fill="url(#gKraft)"/>
  <path d="M0 110 L230 110 L230 124 L0 124 Z" fill="#D8D2C6"/>
  <rect x="40" y="110" width="20" height="40" fill="#D3CDC0"/><rect x="170" y="110" width="20" height="40" fill="#D3CDC0"/>
  ${mark(115, 218, 26, '#0B1F3F', 6)}
  <text x="115" y="280" fill="#0B1F3F" font-family="Manrope, Arial, sans-serif" font-weight="700" font-size="15" letter-spacing="4.4" text-anchor="middle">CONCORD</text>
</g>`;
  },

  backpack() { // 240x320
    return `<g>
  ${shadow(120, 320, 140, 13)}
  <path d="M80 30 Q80 0 120 0 Q160 0 160 30" fill="none" stroke="#0A1B39" stroke-width="10"/>
  <rect x="10" y="26" width="220" height="292" rx="44" fill="url(#gGraphite)"/>
  <rect x="10.5" y="26.5" width="219" height="291" rx="44" fill="none" stroke="#fff" stroke-opacity=".1"/>
  <path d="M30 78 Q120 54 210 78" fill="none" stroke="#0A0F18" stroke-width="3"/>
  <rect x="44" y="170" width="152" height="126" rx="22" fill="#1B2433"/>
  <path d="M44 196 L196 196" stroke="#0A0F18" stroke-width="3"/>
  <rect x="104" y="188" width="32" height="10" rx="3" fill="url(#gSilverH)"/>
  <rect x="44" y="170" width="152" height="4" rx="2" fill="#1E50D6"/>
  ${mark(120, 236, 16, '#C9D2DE', 4)}
  <text x="120" y="276" fill="#C9D2DE" font-family="Manrope, Arial, sans-serif" font-weight="700" font-size="10" letter-spacing="2.8" text-anchor="middle">CONCORD</text>
</g>`;
  },

  usb() { // 220x80
    return `<g>
  ${shadow(110, 80, 110, 8)}
  <rect x="0" y="22" width="40" height="36" rx="2" fill="url(#gSilver)"/>
  <rect x="8" y="30" width="8" height="6" fill="#5C6878"/><rect x="22" y="30" width="8" height="6" fill="#5C6878"/>
  <rect x="38" y="10" width="180" height="60" rx="14" fill="url(#gNavy)"/>
  <rect x="46" y="4" width="160" height="72" rx="10" fill="none" stroke="url(#gSilverH)" stroke-width="5"/>
  ${mark(84, 40, 10, '#C9D2DE', 2.8)}
  <text x="146" y="45" fill="#C9D2DE" font-family="Manrope, Arial, sans-serif" font-weight="700" font-size="12" letter-spacing="3" text-anchor="middle">CONCORD</text>
</g>`;
  },

  folder() { // 260x330
    return `<g>
  ${shadow(130, 332, 150, 13)}
  <rect x="10" y="8" width="246" height="320" rx="4" fill="#E9EDF2"/>
  <rect x="0" y="0" width="250" height="324" rx="4" fill="url(#gNavy)"/>
  <path d="M0 230 L250 196 L250 324 L0 324 Z" fill="#0A1B39"/>
  <path d="M0 230 L250 196" stroke="#fff" stroke-opacity=".16"/>
  <rect x="160" y="250" width="56" height="8" rx="2" fill="url(#gSilverH)" transform="rotate(-7.8 188 254)"/>
  ${mark(125, 96, 22, '#C9D2DE', 5)}
  <text x="125" y="150" fill="#C9D2DE" font-family="Manrope, Arial, sans-serif" font-weight="700" font-size="14" letter-spacing="4" text-anchor="middle">CONCORD</text>
</g>`;
  },

  badge() { // 200x330 бейдж с лентой
    return `<g>
  ${shadow(100, 330, 90, 9)}
  <path d="M40 0 L100 170 L160 0" fill="none" stroke="#1E50D6" stroke-width="22"/>
  <path d="M40 0 L100 170 L160 0" fill="none" stroke="#fff" stroke-width="1.2" stroke-dasharray="6 10" opacity=".5"/>
  <rect x="92" y="160" width="16" height="22" rx="3" fill="url(#gSilverH)"/>
  <rect x="20" y="178" width="160" height="148" rx="10" fill="url(#gWhite)"/>
  <rect x="80" y="186" width="40" height="7" rx="3.5" fill="#C9D1DB"/>
  <rect x="20" y="178" width="160" height="56" rx="10" fill="#0B1F3F"/>
  <rect x="20" y="220" width="160" height="14" fill="#0B1F3F"/>
  ${mark(56, 206, 10, '#C9D2DE', 2.8)}
  <text x="122" y="211" fill="#C9D2DE" font-family="Manrope, Arial, sans-serif" font-weight="700" font-size="10" letter-spacing="2.4" text-anchor="middle">CONCORD</text>
  <rect x="40" y="256" width="96" height="10" rx="3" fill="#0B1F3F"/>
  <rect x="40" y="276" width="120" height="7" rx="3" fill="#B9C3D0"/>
  <rect x="40" y="292" width="80" height="7" rx="3" fill="#B9C3D0"/>
</g>`;
  },

  award() { // 180x320 стеклянная награда
    return `<g>
  ${shadow(90, 322, 110, 11)}
  <rect x="10" y="270" width="160" height="50" rx="4" fill="url(#gNavy)"/>
  <rect x="10" y="270" width="160" height="6" fill="#1F4482"/>
  <path d="M40 270 L28 40 Q28 0 90 0 Q152 0 152 40 L140 270 Z" fill="url(#gGlass)" stroke="#E4ECFC" stroke-opacity=".9" stroke-width="1.5"/>
  <path d="M52 268 L44 50 Q44 20 70 14" fill="none" stroke="#fff" stroke-opacity=".7" stroke-width="3"/>
  ${mark(90, 120, 22, '#0B1F3F', 3.5)}
  <text x="90" y="176" fill="#0B1F3F" font-family="Manrope, Arial, sans-serif" font-weight="700" font-size="11" letter-spacing="3" text-anchor="middle" opacity=".8">CONCORD</text>
  <rect x="62" y="190" width="56" height="2" fill="#0B1F3F" opacity=".4"/>
  <text x="90" y="300" fill="#C9D2DE" font-family="Manrope, Arial, sans-serif" font-weight="600" font-size="9" letter-spacing="2.6" text-anchor="middle">2026</text>
</g>`;
  },

  thermos() { // 120x340
    return `<g>
  ${shadow(60, 340, 74, 11)}
  <rect x="14" y="0" width="92" height="60" rx="10" fill="url(#gSilverH)"/>
  <rect x="14" y="52" width="92" height="8" fill="#6E7B8E"/>
  <rect x="8" y="60" width="104" height="276" rx="14" fill="url(#gNavyV)"/>
  <rect x="8" y="300" width="104" height="36" rx="10" fill="url(#gSilverH)"/>
  ${mark(60, 160, 15, '#C9D2DE', 3.6)}
  <text x="60" y="200" fill="#C9D2DE" font-family="Manrope, Arial, sans-serif" font-weight="700" font-size="10" letter-spacing="2.8" text-anchor="middle">CONCORD</text>
</g>`;
  },

  polo() { // 300x300
    return `<g>
  ${shadow(150, 300, 160, 13)}
  <path d="M100 10 L120 4 Q150 18 180 4 L200 10 L262 34 Q284 44 292 70 L300 130 L254 140 L246 110 L246 292 Q150 302 54 292 L54 110 L46 140 L0 130 L8 70 Q16 44 38 34 Z" fill="url(#gWhite)"/>
  <path d="M120 4 L150 44 L180 4 L168 0 L150 26 L132 0 Z" fill="#E2E7ED" stroke="#C9D1DB"/>
  <path d="M150 44 L150 96" stroke="#C9D1DB" stroke-width="2"/>
  <circle cx="150" cy="62" r="3" fill="#B9C3D0"/><circle cx="150" cy="82" r="3" fill="#B9C3D0"/>
  <path d="M0 130 L46 140 L48 132 L2 122 Z M254 140 L300 130 L298 122 L252 132 Z" fill="#1E50D6"/>
  ${mark(204, 90, 11, '#0B1F3F', 2.8)}
</g>`;
  },

  candy() { // коробка конфет / сладости 200x110
    return `<g>
  ${shadow(100, 112, 112, 9)}
  <rect x="0" y="20" width="200" height="90" rx="6" fill="url(#gWhite)"/>
  <rect x="0" y="20" width="200" height="16" rx="6" fill="#0B1F3F"/>
  ${[0,1,2,3].map(i=>`<circle cx="${34+i*44}" cy="${70}" r="16" fill="#5B3A2A"/><circle cx="${30+i*44}" cy="${65}" r="5" fill="#8A5E45" opacity=".7"/>`).join('')}
</g>`;
  },
};

/* ---------- оболочки ---------- */
export function svgDoc(w, h, body, bg) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}">${defs()}${bg || ''}${body}</svg>`;
}

const ITEM_SIZE = {
  notebook: [262, 380], pen: [300, 40], tumbler: [150, 304], bottle: [120, 344], bag: [236, 344],
  box: [300, 250], giftbox: [204, 216], tshirt: [240, 246], powerbank: [170, 266], mug: [222, 214],
  hoodie: [320, 346], cap: [282, 180], shopper: [230, 354], backpack: [240, 334], usb: [220, 90],
  folder: [260, 346], badge: [200, 342], award: [180, 334], thermos: [120, 352], polo: [300, 314], candy: [200, 122],
};

// Одиночный предмет по центру квадратного «студийного» кадра.
export function productImage(name, variant = 'light') {
  const W = 800, H = 800;
  const [iw, ih] = ITEM_SIZE[name];
  const long = iw / ih > 2.2;
  const scale = long ? Math.min(620 / iw, 3.2) : Math.min(460 / iw, 520 / ih);
  const tx = (W - iw * scale) / 2, ty = (H - ih * scale) / 2 + (long ? 0 : 30);
  const rot = long ? ` rotate(-28 ${iw / 2} ${ih / 2})` : '';
  const bg = variant === 'dark'
    ? `<rect width="${W}" height="${H}" fill="#0B1F3F"/><circle cx="400" cy="380" r="420" fill="url(#gGlow)"/>`
    : `<rect width="${W}" height="${H}" fill="#E9EDF2"/><rect width="${W}" height="${H}" fill="url(#gLight)"/>`;
  return svgDoc(W, H, `<g transform="translate(${tx.toFixed(1)} ${ty.toFixed(1)}) scale(${scale.toFixed(3)})${rot}">${items[name]()}</g>`, bg);
}

// Композиция из нескольких предметов (без фона либо с фоном).
// list: [[name, x, y, scale, rotate?]]
export function compose(w, h, list, bg = '') {
  const body = list.map(([n, x, y, s, r = 0]) => {
    const [iw, ih] = ITEM_SIZE[n];
    const rot = r ? ` rotate(${r} ${iw / 2} ${ih / 2})` : '';
    return `<g transform="translate(${x} ${y}) scale(${s})${rot}">${items[n]()}</g>`;
  }).join('');
  return svgDoc(w, h, body, bg);
}

/* ---------- макро-кадры технологий нанесения ---------- */
function fabric(w, h, color, line, step = 6) {
  let p = '';
  for (let y = 0; y < h; y += step) p += `M0 ${y}H${w}`;
  let q = '';
  for (let x = 0; x < w; x += step) q += `M${x} 0V${h}`;
  return `<rect width="${w}" height="${h}" fill="${color}"/><path d="${p}" stroke="${line}" stroke-width="1" opacity=".35"/><path d="${q}" stroke="${line}" stroke-width="1" opacity=".18"/>`;
}

function brushed(w, h) {
  let p = '';
  for (let y = 0; y < h; y += 3) p += `M0 ${y + Math.sin(y) * .6}H${w}`;
  return `<rect width="${w}" height="${h}" fill="url(#gSilverH)"/><path d="${p}" stroke="#fff" stroke-width=".8" opacity=".35"/>`;
}

function stitches(cx, cy, r) {
  // имитация гладьевой вышивки по фирменному знаку
  let out = '';
  const ring = (R, w) => {
    for (let a = 40; a <= 320; a += 3.2) {
      const t = (a * Math.PI) / 180;
      const x1 = cx + (R - w / 2) * Math.cos(t), y1 = cy - (R - w / 2) * Math.sin(t);
      const x2 = cx + (R + w / 2) * Math.cos(t + 0.05), y2 = cy - (R + w / 2) * Math.sin(t + 0.05);
      out += `M${x1.toFixed(1)} ${y1.toFixed(1)}L${x2.toFixed(1)} ${y2.toFixed(1)}`;
    }
  };
  ring(r, r * 0.3); ring(r * 0.52, r * 0.3);
  return `<path d="${out}" stroke="#E4E9EF" stroke-width="3.2" stroke-linecap="round"/><path d="${out}" stroke="#8E9BAE" stroke-width="1" transform="translate(1 1.4)" opacity=".7"/>`;
}

export const techniques = {
  silkscreen: () => svgDoc(1000, 750, `
    ${fabric(1000, 750, '#0E2550', '#1A3A6E', 5)}
    <rect width="1000" height="750" fill="url(#gGlow)" opacity=".6"/>
    ${mark(500, 300, 110, '#FFFFFF', 30)}
    <text x="500" y="520" fill="#fff" font-family="Manrope, Arial, sans-serif" font-weight="800" font-size="70" letter-spacing="20" text-anchor="middle">CONCORD</text>
    <rect x="60" y="60" width="880" height="630" fill="none" stroke="#C9D2DE" stroke-width="22" opacity=".9"/>
    <rect x="60" y="60" width="880" height="630" fill="none" stroke="#8E9BAE" stroke-width="2" transform="translate(11 11) scale(.977)"/>
    <rect x="610" y="610" width="360" height="40" rx="6" fill="#1E50D6" transform="rotate(-8 790 630)"/>
    <rect x="610" y="590" width="360" height="24" rx="4" fill="url(#gSilverH)" transform="rotate(-8 790 630)"/>`),

  pad: () => svgDoc(1000, 750, `
    <rect width="1000" height="750" fill="#EEF1F5"/>
    <ellipse cx="500" cy="380" rx="560" ry="420" fill="#fff"/>
    <g transform="translate(-80 300) scale(3.9) rotate(-10 150 12)">${items.pen()}</g>
    <path d="M630 0 Q700 120 690 210 L560 210 Q550 120 630 0 Z" fill="#D9C7A7" opacity=".9"/>
    <path d="M560 210 L690 210 L682 230 L568 230 Z" fill="#B39A73"/>
    <text x="80" y="680" fill="#0B1F3F" font-family="Manrope, Arial, sans-serif" font-weight="600" font-size="20" letter-spacing="6">ТОЧНОСТЬ НАНЕСЕНИЯ 0,1 ММ</text>`),

  uv: () => svgDoc(1000, 750, `
    <rect width="1000" height="750" fill="#0B1F3F"/>
    <rect width="1000" height="750" fill="url(#gGlow)"/>
    <g transform="translate(330 40) scale(2.7)">${items.powerbank()}</g>
    <g opacity=".9">
      <rect x="352" y="100" width="300" height="580" rx="40" fill="none"/>
    </g>
    <defs><linearGradient id="uvPrint" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#4A78F0"/><stop offset=".5" stop-color="#1E50D6"/><stop offset="1" stop-color="#C9D2DE"/></linearGradient></defs>
    <path d="M330 540 Q480 420 600 480 Q690 520 735 470 L735 650 Q735 693 692 693 L373 693 Q330 693 330 650 Z" fill="url(#uvPrint)" opacity=".9"/>
    ${Array.from({ length: 40 }, (_, i) => `<circle cx="${350 + (i % 10) * 40}" cy="${560 + Math.floor(i / 10) * 28}" r="3" fill="#fff" opacity=".35"/>`).join('')}
`),

  dtf: () => svgDoc(1000, 750, `
    ${fabric(1000, 750, '#F2F4F7', '#C9D1DB', 5)}
    <g transform="translate(500 375)">
      <circle r="230" fill="#0B1F3F"/>
      <circle r="230" fill="none" stroke="#1E50D6" stroke-width="18"/>
      ${mark(0, -40, 80, '#FFFFFF', 22)}
      <text x="0" y="110" fill="#fff" font-family="Manrope, Arial, sans-serif" font-weight="800" font-size="42" letter-spacing="12" text-anchor="middle">CONCORD</text>
      <text x="0" y="160" fill="#C9D2DE" font-family="Manrope, Arial, sans-serif" font-weight="600" font-size="18" letter-spacing="8" text-anchor="middle">TEAM 2026</text>
    </g>`),

  transfer: () => svgDoc(1000, 750, `
    ${fabric(1000, 750, '#0E2550', '#1A3A6E', 5)}
    <rect x="200" y="140" width="600" height="420" rx="6" fill="#fff" opacity=".08"/>
    <text x="500" y="350" fill="#fff" font-family="Manrope, Arial, sans-serif" font-weight="800" font-size="150" text-anchor="middle">24</text>
    <text x="500" y="440" fill="#C9D2DE" font-family="Manrope, Arial, sans-serif" font-weight="700" font-size="40" letter-spacing="14" text-anchor="middle">IVANOV</text>
    <rect x="560" y="520" width="520" height="280" rx="18" fill="url(#gSilverH)" transform="rotate(-6 820 660)"/>
    <rect x="560" y="520" width="520" height="30" rx="10" fill="#5C6878" transform="rotate(-6 820 660)"/>`),

  embroidery: () => svgDoc(1000, 750, `
    ${fabric(1000, 750, '#0B1F3F', '#16346A', 4)}
    <circle cx="500" cy="375" r="330" fill="none" stroke="#C9A77A" stroke-width="26"/>
    <circle cx="500" cy="375" r="352" fill="none" stroke="#A88758" stroke-width="10"/>
    <rect x="474" y="12" width="52" height="40" rx="6" fill="url(#gSilverH)"/>
    ${stitches(500, 330, 120)}
    <text x="500" y="560" fill="#E4E9EF" font-family="Manrope, Arial, sans-serif" font-weight="800" font-size="52" letter-spacing="16" text-anchor="middle">CONCORD</text>
    <text x="500" y="560" fill="none" stroke="#8E9BAE" stroke-width="1" font-family="Manrope, Arial, sans-serif" font-weight="800" font-size="52" letter-spacing="16" text-anchor="middle" stroke-dasharray="2 2">CONCORD</text>`),

  laser: () => svgDoc(1000, 750, `
    ${brushed(1000, 750)}
    <g opacity=".85">${mark(500, 300, 120, '#3A4659', 30)}</g>
    <g transform="translate(2 3)" opacity=".35">${mark(500, 300, 120, '#fff', 30)}</g>
    <text x="500" y="540" fill="#3A4659" font-family="Manrope, Arial, sans-serif" font-weight="800" font-size="62" letter-spacing="18" text-anchor="middle">CONCORD</text>
    <path d="M760 0 L700 470" stroke="#7FA2FF" stroke-width="4" opacity=".9"/>
    <path d="M760 0 L700 470" stroke="#fff" stroke-width="1.5"/>
    <circle cx="700" cy="470" r="14" fill="#fff"/><circle cx="700" cy="470" r="40" fill="#7FA2FF" opacity=".35"/>`),

  emboss: () => svgDoc(1000, 750, `
    <rect width="1000" height="750" fill="#0E2550"/>
    ${Array.from({ length: 260 }, (_, i) => `<circle cx="${(i * 97) % 1000}" cy="${(i * 53) % 750}" r="${1 + (i % 3)}" fill="#06122A" opacity=".5"/>`).join('')}
    <rect width="1000" height="750" fill="url(#gGlow)" opacity=".5"/>
    <g transform="translate(-2 -2)" opacity=".9">${mark(500, 300, 120, '#06122A', 26)}</g>
    <g transform="translate(2 2)" opacity=".5">${mark(500, 300, 120, '#2A4E8C', 26)}</g>
    ${mark(500, 300, 120, '#0C224A', 26)}
    <text x="498" y="538" fill="#030A18" font-family="Manrope, Arial, sans-serif" font-weight="800" font-size="62" letter-spacing="18" text-anchor="middle">CONCORD</text>
    <text x="502" y="542" fill="#2A4E8C" font-family="Manrope, Arial, sans-serif" font-weight="800" font-size="62" letter-spacing="18" text-anchor="middle">CONCORD</text>
    <text x="500" y="540" fill="#0C224A" font-family="Manrope, Arial, sans-serif" font-weight="800" font-size="62" letter-spacing="18" text-anchor="middle">CONCORD</text>
    <path d="M0 690 L1000 690" stroke="#C9D2DE" stroke-width="2" stroke-dasharray="10 8" opacity=".5"/>`),

  fullcolor: () => svgDoc(1000, 750, `
    <rect width="1000" height="750" fill="#EEF1F5"/>
    <defs><linearGradient id="fcA" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#0B1F3F"/><stop offset=".45" stop-color="#1E50D6"/><stop offset=".8" stop-color="#7FA2FF"/><stop offset="1" stop-color="#E4ECFC"/></linearGradient></defs>
    <g transform="translate(120 120)">
      <path d="M0 80 L560 80 L560 560 L0 560 Z" fill="url(#fcA)"/>
      <path d="M560 80 L760 0 L760 470 L560 560 Z" fill="#0B1F3F"/>
      <path d="M0 80 L200 0 L760 0 L560 80 Z" fill="#2A4E8C"/>
      <circle cx="380" cy="300" r="150" fill="#fff" opacity=".12"/>
      <circle cx="160" cy="430" r="90" fill="#fff" opacity=".1"/>
      ${mark(140, 200, 44, '#fff', 11)}
      <text x="60" y="320" fill="#fff" font-family="Manrope, Arial, sans-serif" font-weight="800" font-size="46" letter-spacing="6">CONCORD</text>
      <text x="60" y="360" fill="#E4ECFC" font-family="Manrope, Arial, sans-serif" font-weight="500" font-size="18" letter-spacing="4">ГОДОВОЙ ОТЧЕТ · 2026</text>
    </g>
    <g transform="translate(860 610)">
      <circle r="12" fill="#00AEEF"/><circle cx="30" r="12" fill="#EC008C"/><circle cx="60" r="12" fill="#FFE600"/><circle cx="90" r="12" fill="#1A1A1A"/>
    </g>`),
};

/* ---------- кадры производства ---------- */
export const scenes = {
  // тираж: ряды одинаковых кружек в перспективе
  production: () => {
    let rows = '';
    for (let r = 0; r < 4; r++) {
      const s = 0.55 + r * 0.17, y = 120 + r * 120, n = 7 - r;
      for (let i = 0; i < n; i++) {
        const x = 500 - (n * 230 * s) / 2 + i * 230 * s;
        rows += `<g transform="translate(${x.toFixed(0)} ${y}) scale(${s.toFixed(2)})" opacity="${(0.55 + r * 0.15).toFixed(2)}">${items.tumbler()}</g>`;
      }
    }
    return svgDoc(1000, 750, rows, `<rect width="1000" height="750" fill="#0B1F3F"/><rect width="1000" height="750" fill="url(#gGlow)"/><path d="M0 610 H1000" stroke="#1F4482"/>`);
  },
  printing: () => svgDoc(1000, 750, `
    ${fabric(1000, 750, '#F2F4F7', '#C9D1DB', 5)}
    <rect x="140" y="110" width="720" height="530" fill="none" stroke="url(#gSilverH)" stroke-width="30"/>
    <rect x="170" y="140" width="660" height="470" fill="#E3E8EE" opacity=".6"/>
    ${mark(500, 330, 100, '#0B1F3F', 26)}
    <text x="500" y="530" fill="#0B1F3F" font-family="Manrope, Arial, sans-serif" font-weight="800" font-size="58" letter-spacing="16" text-anchor="middle">CONCORD</text>
    <g transform="rotate(-14 520 640)"><rect x="300" y="620" width="460" height="46" rx="6" fill="#0B1F3F"/><rect x="300" y="666" width="460" height="16" fill="#1E50D6"/><rect x="480" y="560" width="100" height="70" rx="10" fill="#122B55"/></g>`),
  embroidery: () => techniques.embroidery(),
  logo: () => compose(1000, 750, [
    ['folder', 90, 120, 1.25, -8], ['notebook', 420, 90, 1.25, 6], ['pen', 330, 620, 1.6, -18], ['usb', 760, 140, 1, 24], ['badge', 760, 330, .9, -4],
  ], `<rect width="1000" height="750" fill="#E9EDF2"/><rect width="1000" height="750" fill="url(#gLight)"/>`),
  packing: () => {
    const b = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})">${items.box()}</g>`;
    return svgDoc(1000, 750, b(40, 470, 1) + b(340, 470, 1) + b(640, 470, 1) + b(190, 312, 1) + b(490, 312, 1) + b(340, 154, 1),
      `<rect width="1000" height="750" fill="#EEF1F5"/><ellipse cx="500" cy="380" rx="600" ry="420" fill="#fff"/>`);
  },
};

/* ---------- главная композиция hero ---------- */
export function hero() {
  return compose(1100, 820, [
    ['bag', 40, 126, 1.0],
    ['notebook', 304, 90, 1.0],
    ['box', 596, 200, 1.15],
    ['tshirt', 20, 519, .9],
    ['tumbler', 262, 482, .85],
    ['powerbank', 414, 514, .85],
    ['giftbox', 572, 546, .9],
    ['bottle', 808, 448, .85],
    ['pen', 300, 772, 1.3, -5],
  ], `<ellipse cx="480" cy="430" rx="520" ry="400" fill="url(#gGlow)"/>`).replace('viewBox="0 0 1100 820" width="1100"', 'viewBox="0 0 960 820" width="960"');
}

// Подарочный набор: открытая коробка с предметами
export function giftSet(bgDark = true) {
  const bg = bgDark
    ? `<rect width="1000" height="750" fill="#0B1F3F"/><rect width="1000" height="750" fill="url(#gGlow)"/>`
    : `<rect width="1000" height="750" fill="#E9EDF2"/><rect width="1000" height="750" fill="url(#gLight)"/>`;
  const lid = `<g transform="translate(230 70)"><rect x="0" y="0" width="560" height="330" rx="4" fill="url(#gNavy)" transform="skewX(-6)"/>${mark(292, 70, 32, '#C9D2DE', 8)}<text x="286" y="148" fill="#C9D2DE" font-family="Manrope, Arial, sans-serif" font-weight="700" font-size="26" letter-spacing="8" text-anchor="middle">CONCORD</text></g>`;
  const inside = [
    ['notebook', 250, 250, .85, -4], ['tumbler', 470, 300, .8], ['thermos', 600, 300, .76], ['powerbank', 720, 360, .7, 6],
  ].map(([n, x, y, s, r = 0]) => `<g transform="translate(${x} ${y}) scale(${s}) rotate(${r})">${items[n]()}</g>`).join('');
  const base = `<path d="M170 500 L850 500 L830 690 L190 690 Z" fill="url(#gNavy)"/><path d="M170 500 L850 500 L850 520 L170 520 Z" fill="#1F4482"/><rect x="170" y="560" width="680" height="16" fill="url(#gSilverH)" opacity=".9"/>
  <path d="M200 500 Q260 470 330 500 Q400 476 470 500 Q540 474 610 500 Q680 476 750 500 Q800 480 830 500" fill="#E9EDF2" opacity=".95"/>`;
  return svgDoc(1000, 750, `<ellipse cx="510" cy="700" rx="380" ry="26" fill="url(#gShadow)"/>${lid}${inside}${base}<g transform="translate(300 600) scale(1.2) rotate(-4)">${items.pen()}</g>`, bg);
}

/* ---------- обложки категорий ---------- */
const DARK = `<rect width="1200" height="900" fill="#0B1F3F"/><rect width="1200" height="900" fill="url(#gGlow)"/>`;
const LIGHT = `<rect width="1200" height="900" fill="#E9EDF2"/><rect width="1200" height="900" fill="url(#gLight)"/>`;
function blueprint() {
  let g = '';
  for (let x = 0; x <= 1200; x += 40) g += `M${x} 0V900`;
  for (let y = 0; y <= 900; y += 40) g += `M0 ${y}H1200`;
  return `<path d="${g}" stroke="#2A4E8C" stroke-width="1" opacity=".35"/>`;
}
export const covers = {
  gifts: () => compose(1200, 900, [['box', 120, 330, 1.5], ['giftbox', 640, 250, 1.45], ['notebook', 800, 290, 1.0, 8], ['pen', 260, 780, 1.6, -4]], DARK),
  apparel: () => compose(1200, 900, [['hoodie', 90, 170, 1.45], ['tshirt', 620, 380, 1.3], ['cap', 700, 150, .95, -6]], LIGHT),
  drinkware: () => compose(1200, 900, [['thermos', 170, 210, 1.5], ['tumbler', 400, 270, 1.4], ['bottle', 660, 230, 1.45], ['mug', 840, 520, 1.2]], DARK),
  stationery: () => compose(1200, 900, [['folder', 150, 150, 1.6, -6], ['notebook', 560, 170, 1.55, 5], ['pen', 330, 770, 1.9, -12]], LIGHT),
  tech: () => compose(1200, 900, [['powerbank', 260, 150, 2.2, -6], ['usb', 680, 520, 1.9, -20], ['powerbank', 760, 160, 1.3, 10]], DARK),
  bags: () => compose(1200, 900, [['shopper', 90, 220, 1.5], ['bag', 470, 200, 1.5], ['backpack', 860, 330, 1.2]], LIGHT),
  events: () => compose(1200, 900, [['badge', 160, 140, 1.8, -4], ['award', 560, 230, 1.7], ['cap', 800, 620, .9, 4]], DARK),
  custom: () => svgDoc(1200, 900, `${blueprint()}
    <g transform="translate(230 260)" fill="none" stroke="#C9D2DE" stroke-width="2" stroke-dasharray="10 8">
      <path d="M0 70 L210 70 L210 228 L0 228 Z M210 70 L292 34 L292 186 L210 228 M0 70 L82 34 L292 34" transform="scale(1.4)"/>
    </g>
    <path d="M300 680 H640 M300 670 V690 M640 670 V690" stroke="#4A78F0" stroke-width="2"/>
    <text x="470" y="720" fill="#7FA2FF" font-family="Manrope, Arial, sans-serif" font-size="20" letter-spacing="4" text-anchor="middle">300 MM</text>
    <path d="M660 520 L740 520" stroke="#C9D2DE" stroke-width="3" marker-end="url(#arr)"/>
    <g transform="translate(760 330) scale(1.25)">${items.box()}</g>`, `<rect width="1200" height="900" fill="#0B1F3F"/><rect width="1200" height="900" fill="url(#gGlow)"/>`),
  giftset: () => giftSet(true),
};

/* ---------- обложки кейсов (демо) ---------- */
export const caseImages = {
  'case-merch': () => compose(1200, 900, [['hoodie', 80, 170, 1.35], ['box', 560, 420, 1.3], ['notebook', 760, 120, .95, 6], ['tumbler', 560, 230, .95]], DARK),
  'case-gifts': () => compose(1200, 900, [['box', 120, 360, 1.6], ['notebook', 620, 150, 1.25, -5], ['powerbank', 900, 380, 1.1, 8], ['pen', 480, 790, 1.7, -6]], LIGHT),
  'case-forum': () => compose(1200, 900, [['folder', 90, 180, 1.4, -5], ['badge', 470, 130, 1.4], ['shopper', 760, 280, 1.3], ['pen', 160, 780, 1.6, -4]], LIGHT),
  'case-welcome': () => compose(1200, 900, [['box', 80, 420, 1.45], ['tshirt', 520, 140, 1.2], ['bottle', 900, 300, 1.25], ['notebook', 560, 470, .8, -8]], DARK),
};

/* ---------- логотип ---------- */
export function logo(color = '#FFFFFF', accent = '#4A78F0') {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 236 44" width="236" height="44" role="img" aria-label="CONCORD GIFTS">
  ${mark(22, 22, 18, color, 4.6).replace('<g ', '<g ')}
  <circle cx="22" cy="22" r="2.6" fill="${accent}"/>
  <text x="52" y="27" fill="${color}" font-family="Manrope, Arial, sans-serif" font-weight="700" font-size="19" letter-spacing="4.6">CONCORD</text>
  <text x="53" y="40" fill="${color}" opacity=".6" font-family="Manrope, Arial, sans-serif" font-weight="600" font-size="7.4" letter-spacing="5.4">GIFTS</text>
</svg>`;
}
