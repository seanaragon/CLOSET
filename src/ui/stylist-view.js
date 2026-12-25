// Personal Stylist View — Offline Smart Stylist (Free) + Optional Gemini AI Stylist

import { askGeminiStylist, getGeminiKey } from '../gemini.js';
import { generateRecommendations } from '../stylist.js';
import { fetchLiveWeather, getCachedWeather } from '../weather.js';

const VIBES = ['any', 'cafe', 'date', 'casual', 'dressy', 'office', 'cozy'];
const WEATHERS = [
  { key: 'warm', label: 'Warm', icon: 'icon-sun' },
  { key: 'breezy', label: 'Breezy', icon: 'icon-wind' },
  { key: 'cool', label: 'Cool', icon: 'icon-cloud' },
  { key: 'rainy', label: 'Rainy', icon: 'icon-rain' }
];

function esc(str = '') {
  return String(str).replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[c]));
}

export function renderStylistView(container, ctx) {
  const { state } = ctx;
  const items = state.items || [];
  if (!state.stylistVibe) state.stylistVibe = 'any';
  if (!state.stylistWeather) state.stylistWeather = 'breezy';
  if (state.liveWeather === undefined) state.liveWeather = getCachedWeather();
  if (state.liveWeather && !state.weatherManual) {
    state.stylistWeather = state.liveWeather.weatherKey;
  }
  if (state.stylistAnchorId && !items.some((i) => i.id === state.stylistAnchorId)) {
    state.stylistAnchorId = null;
  }

  if (items.length < 2) {
    container.innerHTML = `
      <div class="scallop-card empty-closet">
        <div class="empty-icon-bubble">
          <svg viewBox="0 0 24 24"><use href="#icon-sparkle"/></svg>
        </div>
        <h2 class="section-heading">Meet Your Personal Stylist</h2>
        <p class="section-sub">Add a couple of pieces to your closet (or load our sample wardrobe) to unlock tailored outfit combinations.</p>
        <div class="empty-actions">
          <button class="btn-primary btn-full" id="stylistAddBtn" type="button">Add Piece</button>
          <button class="btn-secondary btn-full" id="stylistSampleBtn" type="button">Try Sample Wardrobe</button>
        </div>
      </div>
    `;
    container.querySelector('#stylistAddBtn')?.addEventListener('click', () => ctx.openAddModal());
    container.querySelector('#stylistSampleBtn')?.addEventListener('click', () => ctx.loadSamples());
    return;
  }

  const recs = state.geminiRecs?.length
    ? state.geminiRecs
    : generateRecommendations(items, {
        vibe: state.stylistVibe,
        weather: state.stylistWeather,
        anchorId: state.stylistAnchorId,
        limit: 4
      });

  const anchorItem = state.stylistAnchorId ? items.find((i) => i.id === state.stylistAnchorId) : null;
  const hasKey = !!getGeminiKey();

  container.innerHTML = `
    <div class="stylist-top">
      <div class="pill-row">
        ${VIBES.map((v) => `
          <button class="chip ${state.stylistVibe === v ? 'active' : ''}" data-svibe="${v}" type="button" style="text-transform:capitalize;">
            ${v === 'any' ? 'For You' : v}
          </button>
        `).join('')}
      </div>

      <div class="stylist-meta-row">
        <div class="weather-seg" role="group" aria-label="Weather">
          ${WEATHERS.map((w) => `
            <button class="weather-seg-btn ${state.stylistWeather === w.key ? 'active' : ''}" data-sweather="${w.key}" type="button" title="${w.label}" aria-label="${w.label}">
              <svg viewBox="0 0 24 24"><use href="#${w.icon}"/></svg>
            </button>
          `).join('')}
          <button class="weather-seg-btn ${state.liveWeather && !state.weatherManual ? 'active' : ''}" id="liveWeatherBtn" type="button" title="Use live weather" aria-label="Use live weather">
            <svg viewBox="0 0 24 24"><use href="#icon-locate"/></svg>
          </button>
        </div>

        <div style="display:inline-flex;align-items:center;gap:6px;">
          ${anchorItem
            ? `<button class="chip active" id="clearAnchorBtn" type="button" style="max-width:130px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${esc(anchorItem.name)} ✕</button>`
            : `<button class="btn-secondary btn-sm" id="pickAnchorBtn" type="button">Pick 1</button>`
          }
          <button class="btn-primary btn-sm" id="askGeminiBtn" type="button" ${state.geminiBusy ? 'disabled' : ''}>
            <svg viewBox="0 0 24 24"><use href="#icon-sparkle"/></svg>
            ${state.geminiBusy ? '…' : 'AI'}
          </button>
        </div>
      </div>

      ${state.liveWeather ? `
        <div class="live-weather-pill">
          <svg viewBox="0 0 24 24" width="12" height="12"><use href="#icon-locate"/></svg>
          <span>${state.liveWeather.tempC}°C · ${esc(state.liveWeather.label)} · Live</span>
        </div>
      ` : ''}

      ${state.geminiRecs?.length ? `
        <div style="margin-top:8px;display:flex;align-items:center;justify-content:space-between;font-size:11.5px;color:var(--ink-secondary);padding:0 4px;">
          <span>Showing Gemini picks</span>
          <button class="btn-ghost btn-sm" id="backToBuiltinBtn" type="button" style="padding:2px 6px;">Built-in picks</button>
        </div>
      ` : ''}
    </div>

    ${recs.length
      ? recs.map((rec, idx) => `
          <div class="scallop-card rec-card">
            <div class="rec-header">
              <h3 class="rec-title">${esc(rec.title)}</h3>
              <span class="match-badge">${rec.source === 'gemini' ? 'Gemini Pick' : `${rec.score}% Match`}</span>
            </div>
            <div class="rec-pieces-strip">
              ${rec.items.map((it) => `
                <div class="rec-piece-tile">
                  <img src="${esc(it.image)}" alt="${esc(it.name)}">
                  <div style="font-size:10px;color:var(--ink-tertiary);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${esc(it.name)}</div>
                </div>
              `).join('')}
            </div>
            <p class="rec-note">${esc(rec.note)}</p>
            <div class="rec-actions">
              <button class="btn-secondary btn-sm" data-open-builder="${idx}" type="button" style="flex:1;">Open in Builder</button>
              <button class="btn-primary btn-sm" data-save-rec="${idx}" type="button" style="flex:1;">Save Look</button>
            </div>
          </div>
        `).join('')
      : `<div class="scallop-card" style="text-align:center;color:var(--berry-muted);">Try switching mood or clearing the locked piece to see more combos.</div>`
    }
  `;

  container.querySelectorAll('[data-svibe]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.stylistVibe = btn.dataset.svibe;
      state.geminiRecs = null;
      renderStylistView(container, ctx);
    });
  });
  container.querySelectorAll('[data-sweather]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.weatherManual = true;
      state.stylistWeather = btn.dataset.sweather;
      state.geminiRecs = null;
      renderStylistView(container, ctx);
    });
  });

  container.querySelector('#liveWeatherBtn')?.addEventListener('click', async () => {
    ctx.toast('Checking local weather…');
    try {
      const w = await fetchLiveWeather();
      state.liveWeather = w;
      state.weatherManual = false;
      state.stylistWeather = w.weatherKey;
      state.geminiRecs = null;
      renderStylistView(container, ctx);
      ctx.toast(`${w.tempC}°C · ${w.label}`);
    } catch (err) {
      ctx.toast(err.message || 'Could not load live weather.');
    }
  });

  container.querySelector('#clearAnchorBtn')?.addEventListener('click', () => {
    state.stylistAnchorId = null;
    state.geminiRecs = null;
    renderStylistView(container, ctx);
  });

  container.querySelector('#pickAnchorBtn')?.addEventListener('click', () => {
    ctx.openModal({
      title: 'Style This Piece',
      render(bodyEl, close) {
        bodyEl.innerHTML = `
          <div class="closet-grid">
            ${items.map((it) => `
              <button class="closet-mini-card" data-anchor-pick="${esc(it.id)}" type="button">
                <div class="garment-thumb"><img src="${esc(it.image)}" alt="${esc(it.name)}"></div>
                <div class="garment-name">${esc(it.name)}</div>
              </button>
            `).join('')}
          </div>
        `;
        bodyEl.querySelectorAll('[data-anchor-pick]').forEach((b) => {
          b.addEventListener('click', () => {
            state.stylistAnchorId = b.dataset.anchorPick;
            state.geminiRecs = null;
            close();
            renderStylistView(container, ctx);
          });
        });
      }
    });
  });

  container.querySelector('#askGeminiBtn')?.addEventListener('click', async () => {
    if (!hasKey) {
      ctx.toast('Add your optional Gemini key in Settings for AI notes ✨');
      ctx.openSettings();
      return;
    }
    state.geminiBusy = true;
    renderStylistView(container, ctx);
    try {
      const picks = await askGeminiStylist(items, {
        vibe: state.stylistVibe,
        weather: state.stylistWeather,
        anchorId: state.stylistAnchorId
      });
      if (picks.length) {
        state.geminiRecs = picks;
        ctx.burstSparkles();
      } else {
        ctx.toast('Gemini returned no matches — showing free stylist picks.');
      }
    } catch (err) {
      ctx.toast(err.message || 'Could not reach Gemini right now.');
    } finally {
      state.geminiBusy = false;
      renderStylistView(container, ctx);
    }
  });

  container.querySelector('#backToBuiltinBtn')?.addEventListener('click', () => {
    state.geminiRecs = null;
    renderStylistView(container, ctx);
  });

  container.querySelectorAll('[data-open-builder]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const rec = recs[Number(btn.dataset.openBuilder)];
      if (!rec) return;
      ctx.loadItemsIntoBuilder(rec.items.map((i) => i.id));
    });
  });

  container.querySelectorAll('[data-save-rec]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const rec = recs[Number(btn.dataset.saveRec)];
      if (!rec) return;
      await ctx.saveLook({
        name: rec.title,
        occasion: state.stylistVibe === 'any' ? 'cafe' : state.stylistVibe,
        itemIds: rec.items.map((i) => i.id),
        canvasLayout: null
      });
      ctx.burstSparkles();
    });
  });
}
