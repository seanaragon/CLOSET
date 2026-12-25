// 100% Free On-Device Canvas Background Removal (Edge Flood-Fill + Feathering + Auto-Trim)
// Preserves interior white/cream details (lace, pearl buttons, stripes) because flood-fill starts from image edges.

const NAMED_COLORS = [
  { name: 'white', rgb: [248, 248, 246] },
  { name: 'cream', rgb: [246, 234, 214] },
  { name: 'beige', rgb: [215, 194, 165] },
  { name: 'blush', rgb: [246, 206, 220] },
  { name: 'pink', rgb: [232, 136, 170] },
  { name: 'red', rgb: [190, 62, 74] },
  { name: 'lavender', rgb: [198, 176, 222] },
  { name: 'blue', rgb: [132, 168, 214] },
  { name: 'navy', rgb: [52, 68, 108] },
  { name: 'sage', rgb: [166, 192, 164] },
  { name: 'brown', rgb: [138, 100, 74] },
  { name: 'gold', rgb: [204, 166, 104] },
  { name: 'gray', rgb: [162, 162, 168] },
  { name: 'black', rgb: [38, 34, 38] }
];

export function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Could not read this image.'));
    img.src = src;
  });
}

export function fileToDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error('Could not read file.'));
    reader.readAsDataURL(file);
  });
}

function colorDist(r1, g1, b1, r2, g2, b2) {
  const dr = r1 - r2;
  const dg = g1 - g2;
  const db = b1 - b2;
  return Math.sqrt(dr * dr + dg * dg + db * db);
}

function nearestColorName(r, g, b) {
  let best = 'cream';
  let bestD = Infinity;
  for (const c of NAMED_COLORS) {
    const d = colorDist(r, g, b, c.rgb[0], c.rgb[1], c.rgb[2]);
    if (d < bestD) {
      bestD = d;
      best = c.name;
    }
  }
  return best;
}

export async function processGarmentImage(src, { removeBg = true, tolerance = 38, maxSize = 680 } = {}) {
  const img = await loadImage(src);
  const scale = Math.min(1, maxSize / Math.max(img.naturalWidth || img.width || 1, img.naturalHeight || img.height || 1));
  const w = Math.max(1, Math.round((img.naturalWidth || img.width) * scale));
  const h = Math.max(1, Math.round((img.naturalHeight || img.height) * scale));

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(img, 0, 0, w, h);

  const imageData = ctx.getImageData(0, 0, w, h);
  const data = imageData.data;

  // Check if the image already has significant transparency
  let transparentCorners = 0;
  const corners = [
    0,
    (w - 1) * 4,
    (h - 1) * w * 4,
    ((h - 1) * w + (w - 1)) * 4
  ];
  for (const idx of corners) {
    if (data[idx + 3] < 40) transparentCorners++;
  }

  if (removeBg && transparentCorners < 3) {
    // Average border samples to find backdrop color
    let sr = 0, sg = 0, sb = 0, count = 0;
    const samplePx = (x, y) => {
      const i = (y * w + x) * 4;
      if (data[i + 3] > 200) {
        sr += data[i];
        sg += data[i + 1];
        sb += data[i + 2];
        count++;
      }
    };
    const step = Math.max(1, Math.floor(Math.min(w, h) / 24));
    for (let x = 0; x < w; x += step) {
      samplePx(x, 0);
      samplePx(x, h - 1);
    }
    for (let y = 0; y < h; y += step) {
      samplePx(0, y);
      samplePx(w - 1, y);
    }

    const bgR = count ? sr / count : 255;
    const bgG = count ? sg / count : 255;
    const bgB = count ? sb / count : 255;

    const visited = new Uint8Array(w * h);
    const queue = new Int32Array(w * h);
    let head = 0;
    let tail = 0;
    const softTol = tolerance * 1.32;

    const trySeed = (x, y) => {
      const p = y * w + x;
      if (visited[p]) return;
      const i = p * 4;
      const d = colorDist(data[i], data[i + 1], data[i + 2], bgR, bgG, bgB);
      if (data[i + 3] < 30 || d <= softTol) {
        visited[p] = 1;
        queue[tail++] = p;
      }
    };

    for (let x = 0; x < w; x++) {
      trySeed(x, 0);
      trySeed(x, h - 1);
    }
    for (let y = 0; y < h; y++) {
      trySeed(0, y);
      trySeed(w - 1, y);
    }

    // Edge BFS flood-fill
    while (head < tail) {
      const p = queue[head++];
      const x = p % w;
      const y = (p - x) / w;
      const i = p * 4;
      const d = colorDist(data[i], data[i + 1], data[i + 2], bgR, bgG, bgB);

      if (d <= tolerance || data[i + 3] < 20) {
        data[i + 3] = 0;
      } else {
        // Gentle feather on near-edge backdrop pixels
        const factor = Math.max(0, Math.min(1, (d - tolerance) / (softTol - tolerance)));
        data[i + 3] = Math.round(data[i + 3] * factor);
      }

      if (d <= tolerance * 1.1) {
        if (x > 0 && !visited[p - 1]) {
          const ni = (p - 1) * 4;
          if (colorDist(data[ni], data[ni + 1], data[ni + 2], bgR, bgG, bgB) <= softTol) {
            visited[p - 1] = 1;
            queue[tail++] = p - 1;
          }
        }
        if (x < w - 1 && !visited[p + 1]) {
          const ni = (p + 1) * 4;
          if (colorDist(data[ni], data[ni + 1], data[ni + 2], bgR, bgG, bgB) <= softTol) {
            visited[p + 1] = 1;
            queue[tail++] = p + 1;
          }
        }
        if (y > 0 && !visited[p - w]) {
          const ni = (p - w) * 4;
          if (colorDist(data[ni], data[ni + 1], data[ni + 2], bgR, bgG, bgB) <= softTol) {
            visited[p - w] = 1;
            queue[tail++] = p - w;
          }
        }
        if (y < h - 1 && !visited[p + w]) {
          const ni = (p + w) * 4;
          if (colorDist(data[ni], data[ni + 1], data[ni + 2], bgR, bgG, bgB) <= softTol) {
            visited[p + w] = 1;
            queue[tail++] = p + w;
          }
        }
      }
    }

    ctx.putImageData(imageData, 0, 0);
  }

  // Detect bounding box for auto-trim & dominant garment color names
  let minX = w, minY = h, maxX = 0, maxY = 0;
  const colorCounts = new Map();
  let opaqueCount = 0;

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      if (data[i + 3] > 60) {
        opaqueCount++;
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
        if ((x + y) % 7 === 0) {
          const name = nearestColorName(data[i], data[i + 1], data[i + 2]);
          colorCounts.set(name, (colorCounts.get(name) || 0) + 1);
        }
      }
    }
  }

  const detectedColors = Array.from(colorCounts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 2)
    .map(([name]) => name);

  // Auto-trim transparent padding with cozy breathing margin
  if (opaqueCount > 20 && maxX > minX && maxY > minY) {
    const pad = Math.round(Math.max(maxX - minX, maxY - minY) * 0.05);
    const sx = Math.max(0, minX - pad);
    const sy = Math.max(0, minY - pad);
    const sw = Math.min(w - sx, maxX - minX + pad * 2);
    const sh = Math.min(h - sy, maxY - minY + pad * 2);

    const out = document.createElement('canvas');
    out.width = sw;
    out.height = sh;
    out.getContext('2d').drawImage(canvas, sx, sy, sw, sh, 0, 0, sw, sh);
    return {
      dataUrl: out.toDataURL('image/png'),
      detectedColors: detectedColors.length ? detectedColors : ['blush']
    };
  }

  return {
    dataUrl: canvas.toDataURL('image/png'),
    detectedColors: detectedColors.length ? detectedColors : ['blush']
  };
}
