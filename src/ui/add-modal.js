// Add-to-Closet Studio Modal
// Supports Option 1 (Free Gemini Copy-Prompt + Upload) & Option 2 (Optional Built-In Gemini API Key Studio)
// Includes free on-device Magic Cutout background removal with live tolerance slider + auto-detected color tags.

import { fileToDataUrl, processGarmentImage } from '../bg-remove.js';
import {
  autoTagGarmentWithGemini,
  copyFlatLayPrompt,
  FLAT_LAY_PROMPT,
  generateFlatLayWithGemini,
  getGeminiKey
} from '../gemini.js';

const CATEGORIES = [
  { key: 'tops', label: 'Top' },
  { key: 'jackets', label: 'Jacket' },
  { key: 'dresses', label: 'Dress' },
  { key: 'pants', label: 'Pants' },
  { key: 'shorts', label: 'Shorts' },
  { key: 'skirts', label: 'Skirt' },
  { key: 'shoes', label: 'Shoes' },
  { key: 'accessories', label: 'Accessory' }
];

const COLOR_OPTIONS = [
  { name: 'white', hex: '#FFFFFF' },
  { name: 'cream', hex: '#F6EAD6' },
  { name: 'beige', hex: '#D7C2A5' },
  { name: 'blush', hex: '#F6CEDC' },
  { name: 'pink', hex: '#E888AA' },
  { name: 'red', hex: '#BE3E4A' },
  { name: 'lavender', hex: '#C6B0DE' },
  { name: 'blue', hex: '#84A8D6' },
  { name: 'navy', hex: '#34446C' },
  { name: 'sage', hex: '#A6C0A4' },
  { name: 'brown', hex: '#8A644A' },
  { name: 'gold', hex: '#CCA668' },
  { name: 'gray', hex: '#A2A2A8' },
  { name: 'black', hex: '#262226' }
];

const SEASONS = ['spring', 'summer', 'fall', 'winter'];
const VIBES = ['cafe', 'date', 'casual', 'dressy', 'office', 'cozy'];

function esc(str = '') {
  return String(str).replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[c]));
}

export function openAddModal(ctx, existingItem = null) {
  const isEdit = !!existingItem;
  let tab = 'upload';
  let rawSrc = existingItem ? existingItem.image : null;
  let geminiRawInput = null;
  let geminiGenerated = null;
  let geminiBusy = false;
  let geminiError = '';

  let processedUrl = existingItem ? existingItem.image : null;
  let removeBg = !existingItem;
  let tolerance = 38;
  let processing = false;
  let autoTagBusy = false;
  let detailsOpen = isEdit;

  let name = existingItem?.name || '';
  let category = existingItem?.category || 'tops';
  let colors = new Set(existingItem?.colors || ['blush']);
  let seasons = new Set(existingItem?.seasons || ['spring', 'summer']);
  let vibes = new Set(existingItem?.vibes || ['cafe', 'casual']);
  let notes = existingItem?.notes || '';

  // Batch upload queue for multi-photo selection
  let batchQueue = [];
  let batchIndex = 0;

  ctx.openModal({
    title: isEdit ? 'Edit Piece' : 'Add to Closet',
    render(bodyEl, close) {
      const loadQueueFile = async (idx) => {
        const file = batchQueue[idx];
        if (!file) return;
        rawSrc = await fileToDataUrl(file);
        name = file.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').trim();
        removeBg = true;
        await runCutout(true);
      };
      const runCutout = async (updateColors = false) => {
        if (!rawSrc) return;
        processing = true;
        draw();
        try {
          const result = await processGarmentImage(rawSrc, { removeBg, tolerance });
          processedUrl = result.dataUrl;
          if (updateColors && result.detectedColors?.length) {
            colors = new Set(result.detectedColors);
          }
        } catch (err) {
          ctx.toast(err.message || 'Could not process image.');
        } finally {
          processing = false;
          draw();
        }
      };

      const draw = () => {
        const prevScroll = bodyEl.scrollTop;
        const existingDrawer = bodyEl.querySelector('#moreDetailsDrawer');
        if (existingDrawer) detailsOpen = existingDrawer.open;
        const hasKey = !!getGeminiKey();
        bodyEl.innerHTML = `
          ${!isEdit ? `
            <div class="seg-tabs">
              <button class="seg-tab ${tab === 'upload' ? 'active' : ''}" data-add-tab="upload" type="button">Upload (Free)</button>
              <button class="seg-tab ${tab === 'gemini' ? 'active' : ''}" data-add-tab="gemini" type="button">Gemini Studio</button>
            </div>
          ` : ''}

          ${!isEdit && batchQueue.length > 1 ? `
            <div class="batch-bar">
              <span>Photo ${batchIndex + 1} of ${batchQueue.length}</span>
              <button class="btn-ghost btn-sm" id="skipBatchBtn" type="button" style="padding:3px 10px;font-size:11.5px;">Skip</button>
            </div>
          ` : ''}

          ${!isEdit && tab === 'upload' ? `
            <label class="upload-zone">
              <input type="file" id="flatLayInput" accept="image/*" multiple>
              <svg viewBox="0 0 24 24"><use href="#icon-upload"/></svg>
              <span>${rawSrc ? 'Tap to replace photo' : 'Upload Flat-Lay Photo(s)'}</span>
              <span style="font-size:11.5px;font-weight:500;color:var(--ink-3);">Select 1 or multiple — backgrounds trim automatically</span>
            </label>

            <div class="compact-prompt-row">
              <span>Need a clean photo?</span>
              <span class="compact-prompt-actions">
                <button class="btn-secondary btn-sm" id="copyPromptBtn" type="button" style="padding:5px 10px;font-size:11.5px;">
                  <svg viewBox="0 0 24 24"><use href="#icon-copy"/></svg>
                  Copy Prompt
                </button>
                <a class="btn-ghost btn-sm" href="https://gemini.google.com/app" target="_blank" rel="noopener" style="text-decoration:none;padding:5px 8px;font-size:11.5px;">Gemini ↗</a>
              </span>
            </div>
          ` : ''}

          ${!isEdit && tab === 'gemini' ? `
            ${!hasKey ? `
              <div class="status-note">
                <strong>No Gemini API key yet — that’s totally okay!</strong><br>
                The Upload tab works 100% free with your regular Gemini app. To unlock 1-tap built-in generation inside this app, paste your Google AI Studio key once in Settings (saved privately on this phone only).
                <div style="margin-top:8px;">
                  <button class="btn-secondary btn-sm" id="goSettingsBtn" type="button">Open Settings</button>
                </div>
              </div>
            ` : `
              <label class="upload-zone">
                <input type="file" id="geminiRawInput" accept="image/*">
                <svg viewBox="0 0 24 24"><use href="#icon-camera"/></svg>
                <span>${geminiRawInput ? 'Replace raw clothing photo' : 'Snap or upload clothing photo'}</span>
                <span style="font-size:11.5px;font-weight:500;color:var(--ink-tertiary);">Uses your personal Gemini key on this device</span>
              </label>

              ${geminiError ? `<div class="status-note is-error">${esc(geminiError)}</div>` : ''}

              ${geminiRawInput && !geminiGenerated ? `
                <div class="velvet-preview" style="min-height:150px;">
                  <img src="${esc(geminiRawInput)}" alt="Source garment">
                </div>
                <button class="btn-primary btn-full" id="runGeminiGenBtn" type="button" ${geminiBusy ? 'disabled' : ''} style="margin-bottom:12px;">
                  ${geminiBusy ? 'Creating studio flat-lay…' : 'Generate Flat-Lay with Gemini'}
                </button>
              ` : ''}

              ${geminiGenerated ? `
                <div class="velvet-preview">
                  <img src="${esc(geminiGenerated)}" alt="Generated flat-lay">
                </div>
                <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:12px;">
                  <button class="btn-primary btn-sm" id="keepGeminiBtn" type="button">Keep Image</button>
                  <button class="btn-secondary btn-sm" id="regenGeminiBtn" type="button" ${geminiBusy ? 'disabled' : ''}>${geminiBusy ? 'Retrying…' : 'Try Again'}</button>
                </div>
              ` : ''}
            `}
          ` : ''}

          ${processedUrl ? (isEdit ? `
            <div class="boutique-showcase" style="min-height:190px;max-height:220px;padding:18px 16px 24px;">
              <span class="showcase-halo" aria-hidden="true"></span>
              <svg class="sc-spark sc-spark-1" viewBox="0 0 24 24" aria-hidden="true"><use href="#icon-sparkle"/></svg>
              <svg class="sc-spark sc-spark-2" viewBox="0 0 24 24" aria-hidden="true"><use href="#icon-sparkle"/></svg>
              <img class="showcase-garment" style="max-height:164px;" src="${esc(processedUrl)}" alt="Closet preview">
              <span class="showcase-pedestal" aria-hidden="true"></span>
            </div>
          ` : `
            <div class="velvet-preview">
              ${processing
                ? `<div style="font-size:13px;font-weight:600;color:var(--ink-2);">Trimming &amp; smoothing edges… ✨</div>`
                : `<img src="${esc(processedUrl)}" alt="Closet preview">`
              }
            </div>
            <div class="cutout-controls">
              <button class="chip ${removeBg ? 'active' : ''}" id="toggleBgBtn" type="button">
                ${removeBg ? 'Cutout ON' : 'Cutout OFF'}
              </button>
              <span style="font-size:11px;color:var(--ink-3);">Edge</span>
              <input id="tolSlider" type="range" min="15" max="85" value="${tolerance}" ${removeBg ? '' : 'disabled'}>
            </div>
          `) : ''}

          <div class="form-group">
            <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:6px;">
              <label class="field-label" for="itemNameInput" style="margin-bottom:0;">Name</label>
              ${processedUrl ? `
                <button
                  id="autoTagBtn"
                  type="button"
                  ${autoTagBusy ? 'disabled' : ''}
                  style="display:inline-flex;align-items:center;gap:4px;padding:4px 10px;border-radius:999px;font-size:11.5px;font-weight:600;background:var(--rose-soft);color:var(--rose);border:1px solid color-mix(in srgb, var(--rose) 22%, transparent);white-space:nowrap;cursor:pointer;opacity:${autoTagBusy ? '0.65' : '1'};"
                >
                  <svg viewBox="0 0 24 24" width="12" height="12" style="flex-shrink:0;"><use href="#icon-sparkle"/></svg>
                  <span>${autoTagBusy ? 'Filling…' : 'AI Auto-Fill'}</span>
                </button>
              ` : ''}
            </div>
            <input class="text-input" id="itemNameInput" type="text" placeholder="e.g., Cream Tweed Cardigan" value="${esc(name)}">
          </div>

          <div class="form-group">
            <span class="field-label">Category</span>
            <div class="pill-wrap">
              ${CATEGORIES.map((c) => `
                <button class="chip ${category === c.key ? 'active' : ''}" data-cat="${c.key}" type="button">${c.label}</button>
              `).join('')}
            </div>
          </div>

          <details class="details-drawer" id="moreDetailsDrawer" ${detailsOpen ? 'open' : ''}>
            <summary>
              <span>More details <span style="font-weight:400;color:var(--ink-tertiary);">(auto-filled)</span></span>
              <span class="details-summary-right">
                ${Array.from(colors).slice(0, 3).map((cn) => {
                  const found = COLOR_OPTIONS.find((x) => x.name === cn);
                  return `<span class="mini-color-dot" style="background:${found ? found.hex : '#F6CEDC'};"></span>`;
                }).join('')}
                <svg viewBox="0 0 24 24" width="14" height="14" style="color:var(--ink-tertiary);"><use href="#icon-chevron"/></svg>
              </span>
            </summary>
            <div class="details-drawer-body">
              <div class="form-group">
                <span class="field-label">Colors</span>
                <div class="swatch-grid">
                  ${COLOR_OPTIONS.map((c) => `
                    <button class="swatch-btn ${colors.has(c.name) ? 'active' : ''}" data-color="${c.name}" type="button">
                      <span class="swatch-dot" style="background:${c.hex};"></span>
                      <span>${c.name}</span>
                    </button>
                  `).join('')}
                </div>
              </div>

              <div class="form-group">
                <span class="field-label">Seasons</span>
                <div class="pill-wrap">
                  ${SEASONS.map((s) => `
                    <button class="chip ${seasons.has(s) ? 'active' : ''}" data-season="${s}" type="button" style="text-transform:capitalize;">${s}</button>
                  `).join('')}
                </div>
              </div>

              <div class="form-group">
                <span class="field-label">Vibes</span>
                <div class="pill-wrap">
                  ${VIBES.map((v) => `
                    <button class="chip ${vibes.has(v) ? 'active' : ''}" data-vibe="${v}" type="button" style="text-transform:capitalize;">${v}</button>
                  `).join('')}
                </div>
              </div>

              <div class="form-group" style="margin-bottom:0;">
                <label class="field-label" for="itemNotesInput">Note (optional)</label>
                <textarea class="textarea-input" id="itemNotesInput" placeholder="Matches pearl heels, delicate fabric…">${esc(notes)}</textarea>
              </div>
            </div>
          </details>

          <button class="btn-primary btn-full" id="saveItemBtn" type="button">
            ${isEdit
              ? 'Save Changes'
              : batchQueue.length > 1 && batchIndex < batchQueue.length - 1
                ? `Add & Next (${batchIndex + 1}/${batchQueue.length})`
                : batchQueue.length > 1
                  ? `Finish & Add (${batchQueue.length}/${batchQueue.length})`
                  : 'Add to Closet'}
          </button>
        `;

        // Tab switchers
        bodyEl.querySelectorAll('[data-add-tab]').forEach((btn) => {
          btn.addEventListener('click', () => {
            tab = btn.dataset.addTab;
            draw();
          });
        });

        // Copy prompt
        bodyEl.querySelector('#copyPromptBtn')?.addEventListener('click', async () => {
          try {
            await copyFlatLayPrompt();
            ctx.toast('Magic flat-lay prompt copied! ✨');
          } catch {
            ctx.toast('Could not copy automatically — expand "View prompt text".');
          }
        });

        // Settings shortcut
        bodyEl.querySelector('#goSettingsBtn')?.addEventListener('click', () => {
          close();
          ctx.openSettings();
        });

        // Upload flat-lay photo (supports single or batch multi-photo selection)
        bodyEl.querySelector('#flatLayInput')?.addEventListener('change', async (e) => {
          const files = Array.from(e.target.files || []);
          if (!files.length) return;
          try {
            if (files.length > 1) {
              batchQueue = files;
              batchIndex = 0;
              await loadQueueFile(0);
            } else {
              batchQueue = [];
              batchIndex = 0;
              rawSrc = await fileToDataUrl(files[0]);
              if (!name) name = files[0].name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').trim();
              await runCutout(true);
            }
          } catch (err) {
            ctx.toast(err.message || 'Could not load image.');
          }
        });

        bodyEl.querySelector('#skipBatchBtn')?.addEventListener('click', async () => {
          if (batchIndex < batchQueue.length - 1) {
            batchIndex++;
            await loadQueueFile(batchIndex);
          } else {
            close();
          }
        });

        // Gemini studio input
        bodyEl.querySelector('#geminiRawInput')?.addEventListener('change', async (e) => {
          const file = e.target.files?.[0];
          if (!file) return;
          geminiError = '';
          geminiGenerated = null;
          geminiRawInput = await fileToDataUrl(file);
          if (!name) name = file.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').trim();
          draw();
        });

        const runGemini = async () => {
          if (!geminiRawInput || geminiBusy) return;
          geminiBusy = true;
          geminiError = '';
          draw();
          try {
            geminiGenerated = await generateFlatLayWithGemini(geminiRawInput);
          } catch (err) {
            geminiError = err.message || 'Gemini could not generate the flat-lay.';
          } finally {
            geminiBusy = false;
            draw();
          }
        };

        bodyEl.querySelector('#runGeminiGenBtn')?.addEventListener('click', runGemini);
        bodyEl.querySelector('#regenGeminiBtn')?.addEventListener('click', runGemini);
        bodyEl.querySelector('#keepGeminiBtn')?.addEventListener('click', async () => {
          rawSrc = geminiGenerated;
          tab = 'upload';
          removeBg = true;
          await runCutout(true);
        });

        // Background removal controls
        bodyEl.querySelector('#toggleBgBtn')?.addEventListener('click', async () => {
          removeBg = !removeBg;
          await runCutout(false);
        });
        bodyEl.querySelector('#tolSlider')?.addEventListener('change', async (e) => {
          tolerance = Number(e.target.value);
          await runCutout(false);
        });

        // 1-tap AI Auto-Fill with Gemini
        bodyEl.querySelector('#autoTagBtn')?.addEventListener('click', async () => {
          if (!processedUrl || autoTagBusy) return;
          if (!getGeminiKey()) {
            ctx.toast('Add your Gemini key in Settings for 1-tap AI Auto-Fill');
            return;
          }
          autoTagBusy = true;
          draw();
          try {
            const tags = await autoTagGarmentWithGemini(processedUrl);
            if (tags.name) name = tags.name;
            if (tags.category) category = tags.category;
            if (tags.colors?.length) colors = new Set(tags.colors);
            if (tags.seasons?.length) seasons = new Set(tags.seasons);
            if (tags.vibes?.length) vibes = new Set(tags.vibes);
            if (tags.notes) notes = tags.notes;
            ctx.toast('Auto-filled with Gemini');
          } catch (err) {
            ctx.toast(err.message || 'Could not auto-fill details.');
          } finally {
            autoTagBusy = false;
            draw();
          }
        });

        // Sync form inputs
        bodyEl.querySelector('#itemNameInput')?.addEventListener('input', (e) => { name = e.target.value; });
        bodyEl.querySelector('#itemNotesInput')?.addEventListener('input', (e) => { notes = e.target.value; });

        const drawerEl = bodyEl.querySelector('#moreDetailsDrawer');
        drawerEl?.addEventListener('toggle', () => {
          detailsOpen = drawerEl.open;
        });

        bodyEl.querySelectorAll('[data-cat]').forEach((btn) => {
          btn.addEventListener('click', () => { category = btn.dataset.cat; draw(); });
        });
        bodyEl.querySelectorAll('[data-color]').forEach((btn) => {
          btn.addEventListener('click', () => {
            detailsOpen = true;
            const c = btn.dataset.color;
            if (colors.has(c)) colors.delete(c);
            else colors.add(c);
            draw();
          });
        });
        bodyEl.querySelectorAll('[data-season]').forEach((btn) => {
          btn.addEventListener('click', () => {
            detailsOpen = true;
            const s = btn.dataset.season;
            if (seasons.has(s)) seasons.delete(s);
            else seasons.add(s);
            draw();
          });
        });
        bodyEl.querySelectorAll('[data-vibe]').forEach((btn) => {
          btn.addEventListener('click', () => {
            detailsOpen = true;
            const v = btn.dataset.vibe;
            if (vibes.has(v)) vibes.delete(v);
            else vibes.add(v);
            draw();
          });
        });

        // Save to IndexedDB
        bodyEl.querySelector('#saveItemBtn')?.addEventListener('click', async () => {
          if (!processedUrl) {
            ctx.toast('Please upload a flat-lay photo first.');
            return;
          }
          const finalName = name.trim() || `My ${category.slice(0, -1) || category}`;
          await ctx.saveClosetItem({
            ...(existingItem || {}),
            name: finalName,
            category,
            image: processedUrl,
            colors: Array.from(colors),
            seasons: Array.from(seasons),
            vibes: Array.from(vibes),
            notes: notes.trim(),
            isSample: false
          });
          if (!isEdit && batchQueue.length > 1 && batchIndex < batchQueue.length - 1) {
            batchIndex++;
            await loadQueueFile(batchIndex);
            return;
          }
          ctx.burstSparkles();
          close();
        });

        bodyEl.scrollTop = prevScroll;
      };

      draw();
    }
  });
}
