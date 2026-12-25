// Dual-mode Gemini helper for Abuya's Closet
// Option 1 (Default, $0): Copy our curated flat-lay prompt -> paste in regular Gemini app -> upload winning image.
// Option 2 (Optional): User pastes their own Google AI Studio key into Settings (stored ONLY on their iPhone).

const KEY_STORAGE = 'abuyas_closet_gemini_key';
const MODEL_STORAGE = 'abuyas_closet_gemini_models';

export const DEFAULT_MODELS = {
  imageModel: 'gemini-2.5-flash-image',
  textModel: 'gemini-2.5-flash'
};

export const FLAT_LAY_PROMPT =
  'Create a clean, crisp studio flat-lay product photograph of ONLY this clothing item/accessory. ' +
  'Smooth out wrinkles naturally, lay it flat and neatly centered facing straight forward, ' +
  'on a pure solid #FFFFFF white background with no mannequin, no person, no hanger, no shadows, ' +
  'no props, no text, and accurate fabric colors, textures, lace, and details.';

export function getGeminiKey() {
  try {
    return (localStorage.getItem(KEY_STORAGE) || '').trim();
  } catch {
    return '';
  }
}

export function setGeminiKey(key) {
  try {
    const clean = (key || '').trim();
    if (clean) localStorage.setItem(KEY_STORAGE, clean);
    else localStorage.removeItem(KEY_STORAGE);
  } catch {}
}

export function getGeminiModels() {
  try {
    const saved = JSON.parse(localStorage.getItem(MODEL_STORAGE) || '{}');
    return {
      imageModel: (saved.imageModel || DEFAULT_MODELS.imageModel).trim(),
      textModel: (saved.textModel || DEFAULT_MODELS.textModel).trim()
    };
  } catch {
    return { ...DEFAULT_MODELS };
  }
}

export function setGeminiModels(patch) {
  const next = { ...getGeminiModels(), ...patch };
  try {
    localStorage.setItem(MODEL_STORAGE, JSON.stringify(next));
  } catch {}
  return next;
}

export async function copyFlatLayPrompt() {
  if (navigator.clipboard && navigator.clipboard.writeText) {
    await navigator.clipboard.writeText(FLAT_LAY_PROMPT);
    return true;
  }
  const ta = document.createElement('textarea');
  ta.value = FLAT_LAY_PROMPT;
  ta.style.position = 'fixed';
  ta.style.opacity = '0';
  document.body.appendChild(ta);
  ta.focus();
  ta.select();
  const ok = document.execCommand('copy');
  ta.remove();
  return ok;
}

export async function testGeminiKey(apiKey) {
  const key = (apiKey || getGeminiKey()).trim();
  if (!key) throw new Error('Please enter a Gemini API key first.');
  const { textModel } = getGeminiModels();
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(textModel)}:generateContent?key=${encodeURIComponent(key)}`;
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ parts: [{ text: 'Reply with OK' }] }],
      generationConfig: { maxOutputTokens: 8 }
    })
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data?.error?.message || `Gemini API returned HTTP ${res.status}.`);
  }
  return true;
}

export async function generateFlatLayWithGemini(dataUrl, apiKey, modelOverride) {
  const key = (apiKey || getGeminiKey()).trim();
  if (!key) throw new Error('Add your Gemini API key in Settings first.');
  const model = (modelOverride || getGeminiModels().imageModel).trim();
  const match = /^data:([^;]+);base64,(.+)$/.exec(dataUrl || '');
  if (!match) throw new Error('Please upload a valid photo first.');

  const mimeType = match[1];
  const base64Data = match[2];

  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(key)}`;
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{
        parts: [
          { text: FLAT_LAY_PROMPT },
          { inlineData: { mimeType, data: base64Data } }
        ]
      }],
      generationConfig: {
        responseModalities: ['TEXT', 'IMAGE']
      }
    })
  });

  const payload = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(payload?.error?.message || `Image generation failed (HTTP ${res.status}).`);
  }

  const parts = payload?.candidates?.[0]?.content?.parts || [];
  const imgPart = parts.find((p) => p.inlineData && p.inlineData.data);
  if (!imgPart) {
    throw new Error('Gemini responded without an image. Check that your key has image generation access or try again.');
  }
  const outMime = imgPart.inlineData.mimeType || 'image/png';
  return `data:${outMime};base64,${imgPart.inlineData.data}`;
}

export async function askGeminiStylist(items, filters = {}, apiKey) {
  const key = (apiKey || getGeminiKey()).trim();
  if (!key) throw new Error('Add your Gemini API key in Settings to use AI Stylist.');
  const { textModel } = getGeminiModels();

  const inventory = items.map((i) => ({
    id: i.id,
    name: i.name,
    category: i.category,
    colors: i.colors || [],
    seasons: i.seasons || [],
    vibes: i.vibes || []
  }));

  const prompt = [
    'You are a warm, chic coquette fashion stylist for "Abuya\'s Closet".',
    'ONLY use item IDs from the provided closet inventory.',
    `Occasion/vibe: ${filters.vibe || 'any'}. Weather: ${filters.weather || 'any'}.`,
    filters.palette && filters.palette !== 'any' ? `Color palette preference: ${filters.palette}.` : '',
    filters.silhouette && filters.silhouette !== 'any' ? `Style preference: ${filters.silhouette === 'dress' ? 'Dress outfit' : 'Top + Bottom separates'}.` : '',
    filters.anchorId ? `Must include item ID: ${filters.anchorId}.` : '',
    'Return strictly valid JSON array of up to 3 outfits in this shape:',
    '[{"title":"short poetic outfit title","itemIds":["id1","id2"],"note":"1 sweet styling sentence"}]',
    `Inventory: ${JSON.stringify(inventory)}`
  ].filter(Boolean).join('\n');

  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(textModel)}:generateContent?key=${encodeURIComponent(key)}`;
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: {
        responseMimeType: 'application/json',
        temperature: 0.75
      }
    })
  });

  const payload = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(payload?.error?.message || `Stylist request failed (HTTP ${res.status}).`);
  }

  const text = payload?.candidates?.[0]?.content?.parts?.[0]?.text || '[]';
  const parsed = JSON.parse(text);
  const byId = new Map(items.map((i) => [i.id, i]));

  return (Array.isArray(parsed) ? parsed : [])
    .map((entry) => {
      const resolvedItems = (entry.itemIds || []).map((id) => byId.get(id)).filter(Boolean);
      return {
        title: entry.title || 'Boutique Pick',
        items: resolvedItems,
        note: entry.note || 'Styled especially from Abuya\'s Closet.',
        score: 96,
        source: 'gemini'
      };
    })
    .filter((rec) => rec.items.length >= 2);
}

const TAG_CATEGORIES = ['tops', 'jackets', 'dresses', 'pants', 'shorts', 'skirts', 'shoes', 'accessories'];
const TAG_COLORS = ['white', 'cream', 'beige', 'blush', 'pink', 'red', 'lavender', 'blue', 'navy', 'sage', 'brown', 'gold', 'gray', 'black'];
const TAG_SEASONS = ['spring', 'summer', 'fall', 'winter'];
const TAG_VIBES = ['cafe', 'date', 'casual', 'dressy', 'office', 'cozy'];

function filterAllowed(list, allowed) {
  if (!Array.isArray(list)) return [];
  const allowSet = new Set(allowed);
  return [...new Set(
    list
      .map((v) => String(v || '').trim().toLowerCase())
      .filter((v) => allowSet.has(v))
  )];
}

export async function autoTagGarmentWithGemini(dataUrl, apiKey) {
  const key = (apiKey || getGeminiKey()).trim();
  if (!key) throw new Error('Add your Gemini key in Settings for 1-tap AI Auto-Fill.');
  const match = /^data:([^;]+);base64,(.+)$/.exec(dataUrl || '');
  if (!match) throw new Error('Please upload a valid photo first.');

  const mimeType = match[1];
  const base64Data = match[2];
  const { textModel } = getGeminiModels();

  const prompt = [
    'Analyze this clothing or accessory photo for a personal wardrobe app called "Abuya\'s Closet".',
    'Return ONLY a single valid JSON object with these exact keys:',
    '{',
    '  "name": "short 2-4 word title, e.g. Cream Tweed Cardigan",',
    `  "category": one of ${JSON.stringify(TAG_CATEGORIES)},`,
    `  "colors": 1-3 items from ${JSON.stringify(TAG_COLORS)},`,
    `  "seasons": 1-4 items from ${JSON.stringify(TAG_SEASONS)},`,
    `  "vibes": 1-3 items from ${JSON.stringify(TAG_VIBES)},`,
    '  "notes": "1 brief styling or fabric detail note (max 12 words)"',
    '}'
  ].join('\n');

  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(textModel)}:generateContent?key=${encodeURIComponent(key)}`;
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{
        parts: [
          { text: prompt },
          { inlineData: { mimeType, data: base64Data } }
        ]
      }],
      generationConfig: {
        responseMimeType: 'application/json',
        temperature: 0.25
      }
    })
  });

  const payload = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(payload?.error?.message || `Auto-tag request failed (HTTP ${res.status}).`);
  }

  const text = payload?.candidates?.[0]?.content?.parts?.[0]?.text || '';
  let parsed;
  try {
    parsed = JSON.parse(text);
  } catch {
    throw new Error('Gemini returned an unexpected format. Please try again.');
  }

  const rawCategory = String(parsed?.category || '').trim().toLowerCase();
  const category = TAG_CATEGORIES.includes(rawCategory) ? rawCategory : '';
  const colors = filterAllowed(parsed?.colors, TAG_COLORS).slice(0, 3);
  const seasons = filterAllowed(parsed?.seasons, TAG_SEASONS);
  const vibes = filterAllowed(parsed?.vibes, TAG_VIBES).slice(0, 3);
  const name = typeof parsed?.name === 'string' ? parsed.name.trim().slice(0, 60) : '';
  const notes = typeof parsed?.notes === 'string' ? parsed.notes.trim().slice(0, 140) : '';

  return { name, category, colors, seasons, vibes, notes };
}
