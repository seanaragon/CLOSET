// Add-to-Closet Studio Modal
// Supports Option 1 (Free Gemini Copy-Prompt + Upload) & Option 2 (Optional Built-In Gemini API Key Studio)
// Includes free on-device Magic Cutout background removal with live tolerance slider + auto-detected color tags.

import { fileToDataUrl, processGarmentImage } from '../bg-remove.js';
import {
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

  let name = existingItem?.name || '';
  let category = existingItem?.category || 'tops';
  let colors = new Set(existingItem?.colors || ['blush']);
  let seasons = new Set(existingItem?.seasons || ['spring', 'summer']);
  let vibes = new Set(existingItem?.vibes || ['cafe', 'casual']);
  let notes = existingItem?.notes || '';

  ctx.openModal({
    title: isEdit ? 'Edit Piece' : 'Add to Closet',
    render(bodyEl, close) {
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
        const hasKey = !!getGeminiKey();
        bodyEl.innerHTML = `
          ${!isEdit ? `
            <div class="seg-tabs">
              <button class="seg-tab ${tab === 'upload' ? 'active' : ''}" data-add-tab="upload" type="button">Upload (Free)</button>
              <button class="seg-tab ${tab === 'gemini' ? 'active' : ''}" data-add-tab="gemini" type="button">Gemini Studio</button>
            </div>
          ` : ''}

          ${!isEdit && tab === 'upload' ? `
            <div class="prompt-card">
              <p><strong>Free Gemini workflow:</strong> Copy this prompt, paste it with your photo in the Gemini app, then upload the clean flat-lay below.</p>
              <div class="prompt-actions">
                <button class="btn-secondary btn-sm" id="copyPromptBtn" type="button">
                  <svg viewBox="0 0 24 24"><use href="#icon-copy"/></svg>
                  Copy Prompt
                </button>
                <a class="btn-ghost btn-sm" href="https://gemini.google.com/app" target="_blank" rel="noopener" style="text-decoration:none;">Open Gemini ↗</a>
              </div>
              <details style="margin-top:8px;font-size:11.5px;color:var(--ink-tertiary);">
                <summary style="cursor:pointer;">View prompt text</summary>
                <div style="margin-top:6px;padding:9px;border-radius:12px;background:rgba(58,35,46,0.04);">${esc(FLAT_LAY_PROMPT)}</div>
              </details>
            </div>

            <label class="upload-zone">
              <input type="file" id="flatLayInput" accept="image/*">
              <svg viewBox="0 0 24 24"><use href="#icon-upload"/></svg>
              <span>${rawSrc ? 'Tap to replace flat-lay image' : 'Upload Flat-Lay Photo'}</span>
              <span style="font-size:11.5px;font-weight:500;color:var(--ink-tertiary);">White backgrounds are removed automatically</span>
            </label>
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

          ${processedUrl ? `
            <div class="velvet-preview">
              ${processing
                ? `<div style="font-size:13px;font-weight:600;color:var(--berry-soft);">Trimming &amp; smoothing edges… ✨</div>`
                : `<img src="${esc(processedUrl)}" alt="Closet preview">`
              }
            </div>
            ${!isEdit ? `
              <div class="cutout-controls">
                <button class="chip ${removeBg ? 'active' : ''}" id="toggleBgBtn" type="button">
                  ${removeBg ? 'Cutout ON' : 'Cutout OFF'}
                </button>
                <span style="font-size:11px;color:var(--berry-muted);">Edge</span>
                <input id="tolSlider" type="range" min="15" max="85" value="${tolerance}" ${removeBg ? '' : 'disabled'}>
              </div>
            ` : ''}
          ` : ''}

          <div class="form-group">
            <label class="field-label" for="itemNameInput">Piece Name</label>
            <input class="text-input" id="itemNameInput" type="text" placeholder="e.g., Strawberry Lace Cardigan" value="${esc(name)}">
          </div>

          <div class="form-group">
            <span class="field-label">Closet Spot</span>
            <div class="pill-wrap">
              ${CATEGORIES.map((c) => `
                <button class="chip ${category === c.key ? 'active' : ''}" data-cat="${c.key}" type="button">${c.label}</button>
              `).join('')}
            </div>
          </div>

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

          <div class="form-group">
            <label class="field-label" for="itemNotesInput">Styling Note (optional)</label>
            <textarea class="textarea-input" id="itemNotesInput" placeholder="Matches pearl heels, delicate fabric...">${esc(notes)}</textarea>
          </div>

          <button class="btn-primary btn-full" id="saveItemBtn" type="button">
            ${isEdit ? 'Save Changes' : 'Add to Closet'}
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

        // Upload flat-lay photo
        bodyEl.querySelector('#flatLayInput')?.addEventListener('change', async (e) => {
          const file = e.target.files?.[0];
          if (!file) return;
          try {
            rawSrc = await fileToDataUrl(file);
            if (!name) name = file.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').trim();
            await runCutout(true);
          } catch (err) {
            ctx.toast(err.message || 'Could not load image.');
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

        // Sync form inputs
        bodyEl.querySelector('#itemNameInput')?.addEventListener('input', (e) => { name = e.target.value; });
        bodyEl.querySelector('#itemNotesInput')?.addEventListener('input', (e) => { notes = e.target.value; });

        bodyEl.querySelectorAll('[data-cat]').forEach((btn) => {
          btn.addEventListener('click', () => { category = btn.dataset.cat; draw(); });
        });
        bodyEl.querySelectorAll('[data-color]').forEach((btn) => {
          btn.addEventListener('click', () => {
            const c = btn.dataset.color;
            if (colors.has(c)) colors.delete(c);
            else colors.add(c);
            draw();
          });
        });
        bodyEl.querySelectorAll('[data-season]').forEach((btn) => {
          btn.addEventListener('click', () => {
            const s = btn.dataset.season;
            if (seasons.has(s)) seasons.delete(s);
            else seasons.add(s);
            draw();
          });
        });
        bodyEl.querySelectorAll('[data-vibe]').forEach((btn) => {
          btn.addEventListener('click', () => {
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
          ctx.burstSparkles();
          close();
        });
      };

      draw();
    }
  });
}
