// Charming inline SVG flat-lay starter pieces for Jagiya's Closet.
// Every piece uses transparent background so it blends cleanly onto hangers, drawers, and the moodboard canvas.

function svgUrl(markup) {
  return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(markup.trim());
}

export const SAMPLE_ITEMS = [
  {
    id: 'sample_blouse',
    name: 'Lace Blush Blouse',
    category: 'tops',
    colors: ['blush', 'white'],
    seasons: ['spring', 'summer', 'fall'],
    vibes: ['cafe', 'date', 'dressy'],
    notes: 'Soft chiffon blouse with satin neckline ribbon.',
    favorite: true,
    wearCount: 2,
    image: svgUrl(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 220 220">
        <defs>
          <linearGradient id="b1" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#FFF2F6"/><stop offset="100%" stop-color="#F6C8D9"/>
          </linearGradient>
        </defs>
        <path d="M74 36 C88 48, 132 48, 146 36 L192 78 L168 112 L152 98 L156 188 Q110 198 64 188 L68 98 L52 112 L28 78 Z" fill="url(#b1)" stroke="#CA7A97" stroke-width="3" stroke-linejoin="round"/>
        <path d="M74 36 Q110 66 146 36" fill="none" stroke="#FFFDFB" stroke-width="6" stroke-linecap="round"/>
        <path d="M76 42 Q110 70 144 42" fill="none" stroke="#D998AF" stroke-width="1.8" stroke-dasharray="4 3"/>
        <path d="M110 56 C98 46, 86 46, 85 55 C84 62, 96 66, 110 58 C124 66, 136 62, 135 55 C134 46, 122 46, 110 56 Z" fill="#E593B0" stroke="#B65F7F" stroke-width="1.5"/>
        <circle cx="110" cy="84" r="3" fill="#FFFDFB" stroke="#C9A46B" stroke-width="1"/>
        <circle cx="110" cy="110" r="3" fill="#FFFDFB" stroke="#C9A46B" stroke-width="1"/>
        <circle cx="110" cy="136" r="3" fill="#FFFDFB" stroke="#C9A46B" stroke-width="1"/>
        <circle cx="110" cy="162" r="3" fill="#FFFDFB" stroke="#C9A46B" stroke-width="1"/>
        <path d="M64 184 Q80 192 94 185 Q110 193 126 185 Q140 192 156 184" fill="none" stroke="#FFFDFB" stroke-width="4"/>
      </svg>
    `)
  },
  {
    id: 'sample_cardigan',
    name: 'Cream Tweed Cardigan',
    category: 'jackets',
    colors: ['cream', 'gold'],
    seasons: ['spring', 'fall', 'winter'],
    vibes: ['cafe', 'dressy', 'office', 'cozy'],
    notes: 'Cropped pearl-button jacket with champagne trim.',
    favorite: true,
    wearCount: 1,
    image: svgUrl(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 220 220">
        <defs>
          <linearGradient id="c1" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#FFFDF8"/><stop offset="100%" stop-color="#F2E4D3"/>
          </linearGradient>
        </defs>
        <path d="M74 36 L146 36 L194 94 L182 182 L152 180 L152 106 L154 186 L66 186 L68 106 L68 180 L38 182 L26 94 Z" fill="url(#c1)" stroke="#C9A46B" stroke-width="3" stroke-linejoin="round"/>
        <line x1="110" y1="54" x2="110" y2="186" stroke="#C9A46B" stroke-width="2.5"/>
        <path d="M74 36 L110 72 L146 36" fill="none" stroke="#C9A46B" stroke-width="3"/>
        <rect x="76" y="130" width="24" height="22" rx="4" fill="#FAF0E4" stroke="#C9A46B" stroke-width="2"/>
        <rect x="120" y="130" width="24" height="22" rx="4" fill="#FAF0E4" stroke="#C9A46B" stroke-width="2"/>
        <circle cx="88" cy="134" r="3" fill="#FFFDFB" stroke="#C9A46B" stroke-width="1"/>
        <circle cx="132" cy="134" r="3" fill="#FFFDFB" stroke="#C9A46B" stroke-width="1"/>
        <circle cx="110" cy="88" r="4.2" fill="#FFFDFB" stroke="#C9A46B" stroke-width="1.4"/>
        <circle cx="110" cy="116" r="4.2" fill="#FFFDFB" stroke="#C9A46B" stroke-width="1.4"/>
        <circle cx="110" cy="144" r="4.2" fill="#FFFDFB" stroke="#C9A46B" stroke-width="1.4"/>
        <circle cx="110" cy="170" r="4.2" fill="#FFFDFB" stroke="#C9A46B" stroke-width="1.4"/>
      </svg>
    `)
  },
  {
    id: 'sample_dress',
    name: 'Strawberry Ribbon Dress',
    category: 'dresses',
    colors: ['pink', 'blush', 'cream'],
    seasons: ['spring', 'summer'],
    vibes: ['date', 'cafe', 'dressy'],
    notes: 'Sweetheart midi dress with dainty bow straps.',
    favorite: true,
    wearCount: 0,
    image: svgUrl(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 220 220">
        <defs>
          <linearGradient id="d1" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#FFF5F8"/><stop offset="60%" stop-color="#FAD4E2"/><stop offset="100%" stop-color="#EEA9C2"/>
          </linearGradient>
        </defs>
        <path d="M84 22 L84 56 M136 22 L136 56" stroke="#C96D8E" stroke-width="4" stroke-linecap="round"/>
        <path d="M76 52 Q94 64 110 54 Q126 64 144 52 L136 102 L84 102 Z" fill="url(#d1)" stroke="#C96D8E" stroke-width="2.6" stroke-linejoin="round"/>
        <path d="M84 102 C62 132, 42 168, 38 198 Q110 212 182 198 C178 168, 158 132, 136 102 Z" fill="url(#d1)" stroke="#C96D8E" stroke-width="2.6" stroke-linejoin="round"/>
        <path d="M98 102 L84 202 M110 102 L110 205 M122 102 L136 202" stroke="#D984A0" stroke-width="1.6" opacity="0.6"/>
        <path d="M110 100 C94 86, 78 88, 78 96 C78 104, 92 108, 110 102 C128 108, 142 104, 142 96 C142 88, 126 86, 110 100 Z" fill="#E48FAD" stroke="#B65F7F" stroke-width="1.5"/>
        <circle cx="110" cy="100" r="4.5" fill="#FFF8F5" stroke="#C9A46B" stroke-width="1.3"/>
        <path d="M44 188 Q62 196 78 190 Q94 198 110 191 Q126 198 142 190 Q158 196 176 188" fill="none" stroke="#FFFDFB" stroke-width="4" stroke-linecap="round"/>
      </svg>
    `)
  },
  {
    id: 'sample_trousers',
    name: 'High-Waist Cream Trousers',
    category: 'pants',
    colors: ['cream', 'beige'],
    seasons: ['spring', 'summer', 'fall', 'winter'],
    vibes: ['office', 'cafe', 'casual', 'dressy'],
    notes: 'Tailored wide-leg silhouette with gold waist button.',
    favorite: false,
    wearCount: 3,
    image: svgUrl(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 220 220">
        <defs>
          <linearGradient id="p1" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#FFFDF8"/><stop offset="100%" stop-color="#ECDEC9"/>
          </linearGradient>
        </defs>
        <path d="M68 24 L152 24 L162 200 L122 200 L110 88 L98 200 L58 200 Z" fill="url(#p1)" stroke="#BDA07C" stroke-width="3" stroke-linejoin="round"/>
        <line x1="68" y1="42" x2="152" y2="42" stroke="#BDA07C" stroke-width="2"/>
        <line x1="110" y1="42" x2="110" y2="88" stroke="#BDA07C" stroke-width="1.8"/>
        <line x1="88" y1="44" x2="78" y2="196" stroke="#D5BC9B" stroke-width="1.5" stroke-dasharray="5 4"/>
        <line x1="132" y1="44" x2="142" y2="196" stroke="#D5BC9B" stroke-width="1.5" stroke-dasharray="5 4"/>
        <circle cx="110" cy="33" r="4" fill="#E8CFA4" stroke="#9D763D" stroke-width="1.2"/>
      </svg>
    `)
  },
  {
    id: 'sample_shorts',
    name: 'Pearl Denim Shorts',
    category: 'shorts',
    colors: ['blue', 'white'],
    seasons: ['spring', 'summer'],
    vibes: ['casual', 'cafe'],
    notes: 'Soft vintage light-wash denim with pearl buttons.',
    favorite: false,
    wearCount: 1,
    image: svgUrl(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 220 220">
        <defs>
          <linearGradient id="s1" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#D5E5F4"/><stop offset="100%" stop-color="#9BB7D6"/>
          </linearGradient>
        </defs>
        <path d="M58 58 L162 58 L174 166 L124 170 L110 124 L96 170 L46 166 Z" fill="url(#s1)" stroke="#5F7FA3" stroke-width="3" stroke-linejoin="round"/>
        <line x1="58" y1="78" x2="162" y2="78" stroke="#5F7FA3" stroke-width="2"/>
        <line x1="110" y1="78" x2="110" y2="124" stroke="#5F7FA3" stroke-width="2"/>
        <path d="M50 156 Q72 162 94 158 M126 158 Q148 162 170 156" fill="none" stroke="#F8FAFC" stroke-width="3" stroke-dasharray="6 3"/>
        <circle cx="110" cy="68" r="4.2" fill="#FFFDFB" stroke="#C9A46B" stroke-width="1.3"/>
      </svg>
    `)
  },
  {
    id: 'sample_skirt',
    name: 'Pleated Rosé Skirt',
    category: 'skirts',
    colors: ['blush', 'pink'],
    seasons: ['spring', 'summer', 'fall'],
    vibes: ['cafe', 'date', 'casual', 'dressy'],
    notes: 'Box-pleat mini skirt that moves like ballet tulle.',
    favorite: true,
    wearCount: 0,
    image: svgUrl(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 220 220">
        <defs>
          <linearGradient id="k1" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#FAD8E5"/><stop offset="100%" stop-color="#E79EB9"/>
          </linearGradient>
        </defs>
        <rect x="68" y="48" width="84" height="18" rx="4" fill="#F2B4CB" stroke="#BA6080" stroke-width="2.5"/>
        <path d="M68 66 L152 66 L184 176 Q110 190 36 176 Z" fill="url(#k1)" stroke="#BA6080" stroke-width="2.8" stroke-linejoin="round"/>
        <path d="M84 66 L66 180 M100 66 L94 183 M110 66 L110 184 M120 66 L126 183 M136 66 L154 180" stroke="#BA6080" stroke-width="1.8" opacity="0.65"/>
        <path d="M40 166 Q110 179 180 166" fill="none" stroke="#FFF8F5" stroke-width="2.6" stroke-dasharray="5 4"/>
      </svg>
    `)
  },
  {
    id: 'sample_shoes',
    name: 'Mary Jane Bow Heels',
    category: 'shoes',
    colors: ['cream', 'gold'],
    seasons: ['spring', 'summer', 'fall', 'winter'],
    vibes: ['date', 'dressy', 'cafe', 'office'],
    notes: 'Ivory patent Mary Janes with pearl buckle strap.',
    favorite: true,
    wearCount: 2,
    image: svgUrl(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 220 220">
        <defs>
          <linearGradient id="sh1" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#FFFDFB"/><stop offset="100%" stop-color="#F2DFCF"/>
          </linearGradient>
        </defs>
        <path d="M36 144 C36 122, 62 104, 92 108 L108 134 C128 134, 152 126, 174 128 C190 130, 198 144, 194 156 L176 158 L62 158 L54 176 L38 176 Z" fill="url(#sh1)" stroke="#B78D56" stroke-width="2.8" stroke-linejoin="round"/>
        <path d="M104 114 Q122 100 136 128" fill="none" stroke="#C9A46B" stroke-width="4" stroke-linecap="round"/>
        <circle cx="122" cy="112" r="4" fill="#FFFDFB" stroke="#C9A46B" stroke-width="1.3"/>
        <path d="M160 128 C152 118, 144 118, 144 125 C144 130, 154 132, 160 129 C166 132, 176 130, 176 125 C176 118, 168 118, 160 128 Z" fill="#EAA3BC" stroke="#B65F7F" stroke-width="1.2"/>
        <path d="M36 158 L194 156" stroke="#C9A46B" stroke-width="3"/>
      </svg>
    `)
  },
  {
    id: 'sample_bag',
    name: 'Pearl Quilted Mini Bag',
    category: 'accessories',
    colors: ['blush', 'gold', 'white'],
    seasons: ['spring', 'summer', 'fall', 'winter'],
    vibes: ['cafe', 'date', 'dressy', 'casual'],
    notes: 'Boxy vanity purse with pearl handle & ribbon charm.',
    favorite: true,
    wearCount: 1,
    image: svgUrl(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 220 220">
        <defs>
          <linearGradient id="bg1" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#FFF2F7"/><stop offset="100%" stop-color="#F2BDD1"/>
          </linearGradient>
        </defs>
        <path d="M74 84 C74 36, 146 36, 146 84" fill="none" stroke="#FFFDFB" stroke-width="8" stroke-linecap="round" stroke-dasharray="1 11"/>
        <path d="M74 84 C74 36, 146 36, 146 84" fill="none" stroke="#C9A46B" stroke-width="2" stroke-dasharray="1 11"/>
        <rect x="44" y="84" width="132" height="102" rx="18" fill="url(#bg1)" stroke="#C9A46B" stroke-width="3"/>
        <path d="M44 106 Q110 144 176 106" fill="none" stroke="#CA7A97" stroke-width="2.4"/>
        <path d="M68 128 L108 184 M108 128 L148 184 M148 128 L174 166 M152 128 L112 184 M112 128 L72 184 M72 128 L46 166" stroke="#D98BA6" stroke-width="1.3" opacity="0.48"/>
        <rect x="98" y="114" width="24" height="20" rx="6" fill="#F4DFB8" stroke="#9D763D" stroke-width="1.6"/>
        <circle cx="110" cy="124" r="3" fill="#FFFDFB"/>
      </svg>
    `)
  },
  {
    id: 'sample_bow',
    name: 'Satin Coquette Hair Bow',
    category: 'accessories',
    colors: ['pink', 'blush'],
    seasons: ['spring', 'summer', 'fall', 'winter'],
    vibes: ['cafe', 'date', 'dressy', 'casual', 'cozy'],
    notes: 'Oversized ballet ribbon clip for half-up hairstyles.',
    favorite: false,
    wearCount: 4,
    image: svgUrl(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 220 220">
        <defs>
          <linearGradient id="bw1" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#FCE0EA"/><stop offset="55%" stop-color="#E79BB7"/><stop offset="100%" stop-color="#CE7596"/>
          </linearGradient>
        </defs>
        <path d="M102 96 C82 134, 62 174, 48 198 L72 186 L86 202 C98 168, 106 130, 110 100 Z" fill="url(#bw1)" stroke="#B65F7F" stroke-width="2.2"/>
        <path d="M118 96 C138 134, 158 174, 172 198 L148 186 L134 202 C122 168, 114 130, 110 100 Z" fill="url(#bw1)" stroke="#B65F7F" stroke-width="2.2"/>
        <path d="M110 88 C92 48, 38 36, 26 68 C16 96, 46 118, 86 104 C98 100, 105 94, 110 88 Z" fill="url(#bw1)" stroke="#B65F7F" stroke-width="2.4"/>
        <path d="M110 88 C128 48, 182 36, 194 68 C204 96, 174 118, 134 104 C122 100, 115 94, 110 88 Z" fill="url(#bw1)" stroke="#B65F7F" stroke-width="2.4"/>
        <ellipse cx="110" cy="88" rx="18" ry="15" fill="#FFF2F6" stroke="#C9A46B" stroke-width="3"/>
        <circle cx="105" cy="83" r="4" fill="#FFFFFF" opacity="0.8"/>
      </svg>
    `)
  }
];
