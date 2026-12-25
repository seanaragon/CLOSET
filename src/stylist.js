// Free Offline Smart Stylist Engine for Jagiya's Closet
// Scores combinations strictly from existing closet items using color harmony, weather, vibe, and wear freshness.

const NEUTRALS = new Set(['white', 'cream', 'beige', 'black', 'gray', 'brown', 'gold']);
const WARM_SOFT = new Set(['blush', 'pink', 'cream', 'beige', 'gold', 'red']);
const COOL_SOFT = new Set(['blue', 'navy', 'lavender', 'white', 'gray', 'sage']);

const WEATHER_SEASONS = {
  warm: ['summer', 'spring'],
  breezy: ['spring', 'fall'],
  cool: ['fall', 'winter'],
  rainy: ['fall', 'spring', 'winter']
};

const TITLE_PREFIXES = {
  cafe: ['Strawberry Latte', 'Patisserie', 'Croissant Date', 'Rose Tea'],
  date: ['Velvet Ribbon', 'Candlelight', 'Ballet Evening', 'Sweetheart'],
  casual: ['Sunday Ribbon', 'Soft Daydream', 'Effortless Chic', 'Cloud Nine'],
  dressy: ['Rococo Pearl', 'Champagne', 'Porcelain', 'Garden Party'],
  office: ['Parisian Desk', 'Polished Cream', 'Atelier', 'Classic Tweed'],
  cozy: ['Warm Cashmere', 'Soft Knit', 'Buttercream', 'Plush Evening']
};

function colorHarmonyScore(colorsA = [], colorsB = []) {
  if (!colorsA.length || !colorsB.length) return 6;
  let score = 0;
  for (const a of colorsA) {
    for (const b of colorsB) {
      if (a === b) score = Math.max(score, 12); // monochrome charm
      else if (NEUTRALS.has(a) || NEUTRALS.has(b)) score = Math.max(score, 11);
      else if (WARM_SOFT.has(a) && WARM_SOFT.has(b)) score = Math.max(score, 10);
      else if (COOL_SOFT.has(a) && COOL_SOFT.has(b)) score = Math.max(score, 10);
      else if ((a === 'blush' || a === 'pink') && (b === 'blue' || b === 'sage' || b === 'lavender')) score = Math.max(score, 11);
      else score = Math.max(score, 4);
    }
  }
  return score;
}

function itemMatchScore(item, vibe, weather) {
  let s = 10;
  if (vibe && vibe !== 'any') {
    if ((item.vibes || []).includes(vibe)) s += 18;
    else s -= 2;
  }
  if (weather && weather !== 'any') {
    const wanted = WEATHER_SEASONS[weather] || [];
    if ((item.seasons || []).some((se) => wanted.includes(se))) s += 12;
  }
  // Slightly boost favorites & forgotten gems
  if (item.favorite) s += 4;
  if ((item.wearCount || 0) === 0) s += 5;
  return s;
}

function buildStylistNote(combo, vibe, weather) {
  const colors = Array.from(new Set(combo.flatMap((i) => i.colors || []))).slice(0, 2);
  const colorText = colors.length === 2 ? `${colors[0]} & ${colors[1]}` : colors[0] || 'soft pastel';
  const hasJacket = combo.some((i) => i.category === 'jackets');
  const hasDress = combo.some((i) => i.category === 'dresses');
  const parts = [];

  if (hasDress) {
    parts.push(`The dress keeps the silhouette effortlessly romantic in ${colorText} tones.`);
  } else {
    parts.push(`Balanced ${colorText} harmony ties every piece together softly.`);
  }
  if (hasJacket && (weather === 'breezy' || weather === 'cool' || weather === 'rainy')) {
    parts.push('Layered with outerwear so you stay cozy.');
  } else if (vibe && vibe !== 'any') {
    parts.push(`Curated for a ${vibe} mood.`);
  }
  return parts.join(' ');
}

export function generateRecommendations(items, { vibe = 'any', weather = 'breezy', anchorId = null, limit = 4 } = {}) {
  const available = (items || []).filter((i) => !i.inLaundry || i.id === anchorId);
  if (available.length < 2) return [];

  const tops = available.filter((i) => i.category === 'tops');
  const jackets = available.filter((i) => i.category === 'jackets');
  const dresses = available.filter((i) => i.category === 'dresses');
  const bottoms = available.filter((i) => ['pants', 'shorts', 'skirts'].includes(i.category));
  const shoes = available.filter((i) => i.category === 'shoes');
  const accessories = available.filter((i) => i.category === 'accessories');

  const anchor = anchorId ? available.find((i) => i.id === anchorId) : null;
  const needLayer = weather === 'breezy' || weather === 'cool' || weather === 'rainy';

  const candidates = [];

  const pushCandidate = (combo) => {
    const unique = Array.from(new Map(combo.filter(Boolean).map((i) => [i.id, i])).values());
    if (unique.length < 2) return;
    if (anchor && !unique.some((i) => i.id === anchor.id)) return;

    let score = 0;
    for (const item of unique) {
      score += itemMatchScore(item, vibe, weather);
    }
    for (let i = 0; i < unique.length; i++) {
      for (let j = i + 1; j < unique.length; j++) {
        score += colorHarmonyScore(unique[i].colors, unique[j].colors);
      }
    }
    const maxPossible = unique.length * 42 + ((unique.length * (unique.length - 1)) / 2) * 12;
    const pct = Math.min(99, Math.max(76, Math.round((score / Math.max(1, maxPossible)) * 100) + 18));
    const sig = unique.map((i) => i.id).sort().join('|');
    candidates.push({ items: unique, score, pct, sig });
  };

  // Top + Bottom combinations
  const topPool = tops.slice(0, 8);
  const botPool = bottoms.slice(0, 8);
  const shoePool = shoes.length ? shoes.slice(0, 5) : [null];
  const accPool = accessories.length ? accessories.slice(0, 5) : [null];
  const jackPool = jackets.length ? [null, ...jackets.slice(0, 4)] : [null];

  for (const t of topPool) {
    for (const b of botPool) {
      const sh = shoePool[(topPool.indexOf(t) + botPool.indexOf(b)) % shoePool.length];
      const ac = accPool[(topPool.indexOf(t) + botPool.indexOf(b) + 1) % accPool.length];
      const jk = needLayer && jackets.length ? jackets[(topPool.indexOf(t)) % jackets.length] : null;
      pushCandidate([jk, t, b, sh, ac]);
      if (jackets.length && anchor && anchor.category === 'jackets') {
        pushCandidate([anchor, t, b, sh, ac]);
      }
    }
  }

  // Dress combinations
  for (const d of dresses.slice(0, 6)) {
    const sh = shoePool[dresses.indexOf(d) % shoePool.length];
    const ac = accPool[dresses.indexOf(d) % accPool.length];
    for (const jk of jackPool.slice(0, 2)) {
      pushCandidate([jk || (needLayer ? jackets[0] : null), d, sh, ac]);
    }
  }

  // Fallback if user has sparse categories
  if (candidates.length === 0 && anchor) {
    const others = items.filter((i) => i.id !== anchor.id);
    for (let i = 0; i < Math.min(3, others.length); i++) {
      pushCandidate([anchor, others[i], others[(i + 1) % others.length]]);
    }
  }

  // Sort, deduplicate by signature, diversify primary pieces
  candidates.sort((a, b) => b.score - a.score);
  const seen = new Set();
  const picked = [];
  const prefixes = TITLE_PREFIXES[vibe] || TITLE_PREFIXES.cafe;

  for (const c of candidates) {
    if (seen.has(c.sig)) continue;
    seen.add(c.sig);
    const titlePrefix = prefixes[picked.length % prefixes.length];
    picked.push({
      title: `${titlePrefix} Look`,
      items: c.items,
      score: c.pct,
      note: buildStylistNote(c.items, vibe, weather),
      source: 'built-in'
    });
    if (picked.length >= limit) break;
  }

  return picked;
}

export function pickSmartFill(items, lockedMap = {}) {
  const lockedIds = Object.values(lockedMap).filter(Boolean);
  const anchorId = lockedIds[0] || null;
  const recs = generateRecommendations(items, { vibe: 'any', weather: 'breezy', anchorId, limit: 1 });
  const chosen = recs[0]?.items || [];
  const slotMap = { outerwear: null, top: null, bottom: null, shoes: null, accessory: null };
  for (const item of chosen) {
    if (item.category === 'jackets') slotMap.outerwear = item.id;
    else if (item.category === 'dresses' || item.category === 'tops') slotMap.top = item.id;
    else if (['pants', 'shorts', 'skirts'].includes(item.category)) slotMap.bottom = item.id;
    else if (item.category === 'shoes') slotMap.shoes = item.id;
    else if (item.category === 'accessories') slotMap.accessory = item.id;
  }
  return slotMap;
}
