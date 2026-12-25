// Shareable 1080x1350 Aesthetic Outfit Card Exporter (iOS Share Sheet or PNG Download)

function loadImg(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Could not render one of the images.'));
    img.src = src;
  });
}

function drawRoundedRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function slugify(str) {
  return String(str || 'look')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '') || 'look';
}

export async function exportOutfitCard({ name = 'My Look', occasion = '', items = [] } = {}) {
  if (!items.length) throw new Error('Add at least one piece to share this look.');

  const W = 1080;
  const H = 1350;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');

  // Ensure webfonts are ready if loaded
  if (document.fonts?.ready) {
    try { await document.fonts.ready; } catch {}
  }

  // Soft alabaster-blush studio gradient background
  const bg = ctx.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, '#FFFDFB');
  bg.addColorStop(0.55, '#FAF4F6');
  bg.addColorStop(1, '#F3E8EC');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Subtle ambient rose light bloom
  const glow = ctx.createRadialGradient(W * 0.5, H * 0.42, 40, W * 0.5, H * 0.42, 520);
  glow.addColorStop(0, 'rgba(255, 255, 255, 0.92)');
  glow.addColorStop(1, 'rgba(244, 218, 228, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, W, H);

  // Delicate champagne inner frame
  drawRoundedRect(ctx, 48, 48, W - 96, H - 96, 36);
  ctx.strokeStyle = 'rgba(196, 162, 118, 0.48)';
  ctx.lineWidth = 2.5;
  ctx.stroke();

  // Header wordmark
  ctx.textAlign = 'center';
  ctx.fillStyle = '#231A1F';
  ctx.font = 'italic 600 54px "Cormorant Garamond", Georgia, serif';
  ctx.fillText("Strawberry Abuya's Closet", W / 2, 146);

  ctx.fillStyle = '#9C9096';
  ctx.font = '600 20px "Plus Jakarta Sans", -apple-system, sans-serif';
  const dateLabel = new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  const subParts = [occasion ? occasion.toUpperCase() : null, dateLabel.toUpperCase()].filter(Boolean);
  ctx.fillText(subParts.join('  ·  '), W / 2, 186);

  // Arrange garment cutouts cleanly inside central studio frame
  const areaX = 96;
  const areaY = 236;
  const areaW = W - 192;
  const areaH = 856;

  drawRoundedRect(ctx, areaX, areaY, areaW, areaH, 32);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.68)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.95)';
  ctx.lineWidth = 2;
  ctx.stroke();

  const shown = items.slice(0, 6);
  const cols = shown.length <= 2 ? shown.length : shown.length <= 4 ? 2 : 3;
  const rows = Math.ceil(shown.length / cols);
  const pad = 44;
  const cellW = (areaW - pad * 2) / cols;
  const cellH = (areaH - pad * 2) / rows;

  const loaded = await Promise.all(shown.map(async (item) => {
    try {
      const img = await loadImg(item.image);
      return { item, img };
    } catch {
      return null;
    }
  }));

  loaded.filter(Boolean).forEach(({ img }, idx) => {
    const col = idx % cols;
    const row = Math.floor(idx / cols);
    const cx = areaX + pad + col * cellW + cellW / 2;
    const cy = areaY + pad + row * cellH + cellH / 2;
    const maxW = cellW * 0.84;
    const maxH = cellH * 0.84;
    const iw = img.naturalWidth || img.width || 220;
    const ih = img.naturalHeight || img.height || 220;
    const scale = Math.min(maxW / iw, maxH / ih);
    const dw = iw * scale;
    const dh = ih * scale;

    ctx.save();
    ctx.shadowColor = 'rgba(35, 26, 31, 0.14)';
    ctx.shadowBlur = 24;
    ctx.shadowOffsetY = 12;
    ctx.drawImage(img, cx - dw / 2, cy - dh / 2, dw, dh);
    ctx.restore();
  });

  // Footer Look Title + subtle caption
  ctx.fillStyle = '#231A1F';
  ctx.font = 'italic 600 48px "Cormorant Garamond", Georgia, serif';
  ctx.fillText(name, W / 2, 1184);

  ctx.fillStyle = '#8A7E84';
  ctx.font = '500 22px "Plus Jakarta Sans", -apple-system, sans-serif';
  ctx.fillText(`${items.length} piece${items.length === 1 ? '' : 's'} styled together`, W / 2, 1230);

  const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
  if (!blob) throw new Error('Could not generate outfit card image.');

  const filename = `abuyas-look-${slugify(name)}.png`;
  const file = new File([blob], filename, { type: 'image/png' });

  if (navigator.canShare && navigator.canShare({ files: [file] }) && navigator.share) {
    try {
      await navigator.share({ files: [file], title: `${name} — Strawberry Abuya's Closet` });
      return 'shared';
    } catch (err) {
      if (err && err.name === 'AbortError') return 'cancelled';
    }
  }

  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1200);
  return 'downloaded';
}
