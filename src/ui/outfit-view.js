// Outfit Projects Studio: Multiple Outfit Drafts + Clear + Tap-to-Browse Category Picker + Guided "Help Me Generate" Q&A + Freeform Canvas

import { askGeminiStylist, getGeminiKey } from '../gemini.js';
import { exportOutfitCard } from '../share-card.js';
import { COLOR_PALETTES, generateRecommendations } from '../stylist.js';
import { fetchLiveWeather, getCachedWeather } from '../weather.js';

const RACK_SLOTS = [
  { key: 'outerwear', label: 'Outerwear', cats: ['jackets'], optional: true },
  { key: 'top', label: 'Top / Dress', cats: ['tops', 'dresses'], optional: false },
  { key: 'bottom', label: 'Bottom', cats: ['pants', 'shorts', 'skirts'], optional: true },
  { key: 'shoes', label: 'Shoes', cats: ['shoes'], optional: true },
  { key: 'accessory', label: 'Accessory', cats: ['accessories'], optional: true }
];

const WEATHER_Q = [
  { key: 'warm', label: 'Warm' },
  { key: 'breezy', label: 'Breezy' },
  { key: 'cool', label: 'Cool' },
  { key: 'rainy', label: 'Rainy' }
];

const VIBE_Q = [
  { key: 'any', label: 'Any' },
  { key: 'cafe', label: 'Cafe' },
  { key: 'date', label: 'Date' },
  { key: 'casual', label: 'Casual' },
  { key: 'dressy', label: 'Dressy' },
  { key: 'office', label: 'Office' },
  { key: 'cozy', label: 'Cozy' }
];

const SILHOUETTE_Q = [
  { key: 'any', label: 'Any' },
  { key: 'separates', label: 'Top + Bottom' },
  { key: 'dress', label: 'Dress' }
];

function esc(str = '') {
  return String(str).replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[c]));
}

export function renderOutfitView(container, ctx) {
  const { state } = ctx;
  const items = state.items || [];
  const byId = new Map(items.map((i) => [i.id, i]));

  if (!Array.isArray(state.outfitProjects) || !state.outfitProjects.length) {
    const first = ctx.makeEmptyProject(1, 'Outfit 1');
    state.outfitProjects = [first];
    state.activeProjectId = first.id;
  }

  const project = ctx.getActiveProject();
  if (!project.builderMode) project.builderMode = 'rack';
  if (!project.rackSelection) project.rackSelection = { outerwear: null, top: null, bottom: null, shoes: null, accessory: null };
  if (!project.rackLocks) project.rackLocks = {};
  if (!Array.isArray(project.canvasPieces)) project.canvasPieces = [];

  if (items.length < 2) {
    container.innerHTML = `
      <div class="scallop-card empty-closet">
        <div class="empty-icon-bubble">
          <svg viewBox="0 0 24 24"><use href="#icon-shuffle"/></svg>
        </div>
        <h2 class="section-heading">Add a Few Pieces First</h2>
        <p class="section-sub">Once you have at least 2 items in your closet, you can create outfit projects, browse by category, or generate matching looks.</p>
        <div class="empty-actions">
          <button class="btn-primary btn-full" id="outfitAddBtn" type="button">Add Piece</button>
          <button class="btn-secondary btn-full" id="outfitSampleBtn" type="button">Try Sample Wardrobe</button>
        </div>
      </div>
    `;
    container.querySelector('#outfitAddBtn')?.addEventListener('click', () => ctx.openAddModal());
    container.querySelector('#outfitSampleBtn')?.addEventListener('click', () => ctx.loadSamples());
    return;
  }

  // Clean up deleted item IDs without auto-filling intentionally cleared or newly created projects
  for (const slot of RACK_SLOTS) {
    if (project.rackSelection[slot.key] && !byId.has(project.rackSelection[slot.key])) {
      project.rackSelection[slot.key] = null;
    }
  }
  // Auto-seed only the very first project before it has ever been initialized
  if (!project.initialized && state.outfitProjects.length === 1) {
    for (const slot of RACK_SLOTS) {
      const pool = items.filter((i) => slot.cats.includes(i.category));
      if (pool.length && !project.rackSelection[slot.key]) {
        project.rackSelection[slot.key] = pool[0].id;
      }
    }
    project.initialized = true;
    ctx.saveOutfitProjects();
  }

  const selectedTop = byId.get(project.rackSelection.top);
  const topIsDress = selectedTop?.category === 'dresses';

  const getActiveItems = () => {
    const list = [];
    for (const slot of RACK_SLOTS) {
      if (slot.key === 'bottom' && topIsDress) continue;
      const it = byId.get(project.rackSelection[slot.key]);
      if (it) list.push(it);
    }
    return list;
  };

  const countProjectPieces = (proj) => {
    if (proj.builderMode === 'canvas' && proj.canvasPieces?.length) {
      return new Set(proj.canvasPieces.map((p) => p.itemId).filter((id) => byId.has(id))).size;
    }
    const sel = proj.rackSelection || {};
    const topItem = byId.get(sel.top);
    const isDress = topItem?.category === 'dresses';
    return RACK_SLOTS.reduce((sum, slot) => {
      if (slot.key === 'bottom' && isDress) return sum;
      return sum + (sel[slot.key] && byId.has(sel[slot.key]) ? 1 : 0);
    }, 0);
  };

  const syncCanvasFromRack = () => {
    const active = getActiveItems();
    const layout = [
      { x: 112, y: 24, scale: 1.05, rot: -2, z: 2 },
      { x: 120, y: 150, scale: 1.02, rot: 2, z: 1 },
      { x: 26, y: 40, scale: 0.9, rot: -6, z: 3 },
      { x: 222, y: 196, scale: 0.85, rot: 6, z: 4 },
      { x: 218, y: 38, scale: 0.78, rot: 8, z: 5 }
    ];
    project.canvasPieces = active.map((item, idx) => ({
      uid: `cp_${item.id}_${idx}`,
      itemId: item.id,
      ...(layout[idx % layout.length])
    }));
    project.selectedCanvasUid = project.canvasPieces[0]?.uid || null;
  };

  const renderProjectBarHtml = () => `
    <div class="project-bar" aria-label="Outfit projects">
      ${state.outfitProjects.map((p) => {
        const isActive = p.id === project.id;
        const cnt = countProjectPieces(p);
        return `
          <button class="project-pill ${isActive ? 'active' : ''}" data-select-proj="${esc(p.id)}" type="button">
            <span>${esc(p.name)}</span>
            ${cnt ? `<span class="project-pill-count">${cnt}</span>` : ''}
            ${isActive && state.outfitProjects.length > 1
              ? `<span class="project-pill-close" data-del-proj="${esc(p.id)}" role="button" aria-label="Remove ${esc(p.name)}">×</span>`
              : ''}
          </button>
        `;
      }).join('')}
      <button class="project-add-btn" id="newProjectBtn" type="button">+ New</button>
    </div>
  `;

  const wireProjectBar = () => {
    container.querySelectorAll('[data-del-proj]').forEach((x) => {
      x.addEventListener('click', (e) => {
        e.stopPropagation();
        const delId = x.dataset.delProj;
        if (state.outfitProjects.length <= 1) return;
        state.outfitProjects = state.outfitProjects.filter((p) => p.id !== delId);
        if (state.activeProjectId === delId) {
          state.activeProjectId = state.outfitProjects[0].id;
        }
        ctx.saveOutfitProjects();
        renderOutfitView(container, ctx);
      });
    });

    container.querySelectorAll('[data-select-proj]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.selectProj;
        if (id === state.activeProjectId) return;
        state.activeProjectId = id;
        ctx.saveOutfitProjects();
        renderOutfitView(container, ctx);
      });
    });

    container.querySelector('#newProjectBtn')?.addEventListener('click', () => {
      let n = state.outfitProjects.length + 1;
      const existingNames = new Set(state.outfitProjects.map((p) => p.name));
      while (existingNames.has(`Outfit ${n}`)) n++;
      const next = ctx.makeEmptyProject(n, `Outfit ${n}`);
      next.initialized = true; // Keep brand-new project intentionally empty
      state.outfitProjects.push(next);
      state.activeProjectId = next.id;
      ctx.saveOutfitProjects();
      renderOutfitView(container, ctx);
      ctx.toast(`Created ${next.name}`);
    });
  };

  const openSaveLookModal = (itemIds, canvasLayout = null) => {
    ctx.openModal({
      title: 'Save to Lookbook',
      render(bodyEl, close) {
        let lookName = project.name || 'My Outfit';
        let occasion = 'cafe';
        const draw = () => {
          bodyEl.innerHTML = `
            <div class="form-group">
              <label class="field-label" for="lookNameInput">Outfit Name</label>
              <input class="text-input" id="lookNameInput" type="text" value="${esc(lookName)}" placeholder="e.g., Sunday Café Date">
            </div>
            <div class="form-group">
              <span class="field-label">Occasion</span>
              <div class="pill-wrap">
                ${['cafe', 'date', 'casual', 'dressy', 'office', 'cozy'].map((o) => `
                  <button class="chip ${occasion === o ? 'active' : ''}" data-occ="${o}" type="button" style="text-transform:capitalize;">${o}</button>
                `).join('')}
              </div>
            </div>
            <button class="btn-primary btn-full" id="confirmSaveLookBtn" type="button">Save Look</button>
          `;
          bodyEl.querySelector('#lookNameInput').addEventListener('input', (e) => { lookName = e.target.value; });
          bodyEl.querySelectorAll('[data-occ]').forEach((b) => {
            b.addEventListener('click', () => { occasion = b.dataset.occ; draw(); });
          });
          bodyEl.querySelector('#confirmSaveLookBtn').addEventListener('click', async () => {
            const saved = await ctx.saveLook({
              name: lookName.trim() || 'Sweet Look',
              occasion,
              itemIds,
              canvasLayout
            });
            ctx.burstSparkles();
            close();
            if (saved && ctx.openLookViewer) {
              setTimeout(() => ctx.openLookViewer(saved), 120);
            }
          });
        };
        draw();
      }
    });
  };

  const openCategoryPickerModal = (slot) => {
    const pool = items.filter((i) => slot.cats.includes(i.category));
    const currentId = project.rackSelection[slot.key] || null;
    ctx.openModal({
      title: `Choose ${slot.label}`,
      render(bodyEl, close) {
        if (!pool.length) {
          bodyEl.innerHTML = `
            <div style="text-align:center;padding:24px 12px;">
              <p style="margin:0 0 14px;color:var(--ink-2);font-size:13px;">You haven't added any ${esc(slot.label.toLowerCase())} yet.</p>
              <button class="btn-primary" id="pickerAddNewBtn" type="button">+ Add ${esc(slot.label)}</button>
            </div>
          `;
          bodyEl.querySelector('#pickerAddNewBtn')?.addEventListener('click', () => {
            close();
            ctx.openAddModal();
          });
          return;
        }

        bodyEl.innerHTML = `
          ${currentId ? `
            <button class="btn-secondary btn-full" id="pickerClearSlotBtn" type="button" style="margin-bottom:12px;">
              Remove / None
            </button>
          ` : ''}
          <div class="closet-grid">
            ${pool.map((it) => {
              const picked = it.id === currentId;
              return `
                <button class="closet-mini-card picker-card ${picked ? 'is-picked' : ''}" data-pick-item="${esc(it.id)}" type="button">
                  ${it.favorite ? '<svg class="garment-fav-dot" viewBox="0 0 24 24" aria-label="Favorite"><use href="#icon-heart-fill"/></svg>' : ''}
                  <div class="garment-thumb"><img src="${esc(it.image)}" alt="${esc(it.name)}"></div>
                  <div class="garment-name">${esc(it.name)}</div>
                  <div class="garment-meta">${esc((it.colors || []).join(' · ') || it.category)}</div>
                </button>
              `;
            }).join('')}
          </div>
        `;

        bodyEl.querySelector('#pickerClearSlotBtn')?.addEventListener('click', () => {
          project.rackSelection[slot.key] = null;
          delete project.rackLocks[slot.key];
          project.initialized = true;
          ctx.saveOutfitProjects();
          close();
          renderOutfitView(container, ctx);
        });

        bodyEl.querySelectorAll('[data-pick-item]').forEach((b) => {
          b.addEventListener('click', () => {
            const chosen = byId.get(b.dataset.pickItem);
            if (!chosen) return;
            project.rackSelection[slot.key] = chosen.id;
            if (chosen.category === 'dresses') {
              project.rackSelection.bottom = null;
            }
            project.initialized = true;
            ctx.saveOutfitProjects();
            close();
            renderOutfitView(container, ctx);
          });
        });
      }
    });
  };

  const openHelpGenerateModal = () => {
    const cached = getCachedWeather();
    let weather = cached?.weatherKey || 'breezy';
    let vibe = 'any';
    let palette = 'any';
    let silhouette = 'any';
    let preferFresh = false;
    let weatherLabel = cached ? `${cached.tempC}°C · ${cached.label}` : '';
    let weatherBusy = false;
    let results = [];
    let geminiBusy = false;
    let genError = '';

    ctx.openModal({
      title: 'Help Me Generate',
      render(bodyEl, close) {
        const draw = () => {
          const hasKey = !!getGeminiKey();
          bodyEl.innerHTML = `
            <p style="margin:0 0 14px;font-size:12.5px;color:var(--ink-2);">
              Answer a few quick questions and I'll match outfits from your closet.
            </p>

            <div class="gen-question-block">
              <div class="gen-q-head">
                <span class="field-label" style="margin-bottom:0;">1. What's the weather?</span>
                <button class="btn-ghost btn-sm" id="genLiveWeatherBtn" type="button" ${weatherBusy ? 'disabled' : ''} style="padding:3px 9px;font-size:11px;color:var(--rose);">
                  <svg viewBox="0 0 24 24" width="12" height="12"><use href="#icon-locate"/></svg>
                  ${weatherBusy ? 'Checking…' : 'Use live weather'}
                </button>
              </div>
              <div class="pill-wrap">
                ${WEATHER_Q.map((w) => `
                  <button class="chip ${weather === w.key ? 'active' : ''}" data-gw="${w.key}" type="button">${w.label}</button>
                `).join('')}
              </div>
              ${weatherLabel ? `<div style="margin-top:5px;font-size:11px;color:var(--ink-3);">Detected: ${esc(weatherLabel)}</div>` : ''}
            </div>

            <div class="gen-question-block">
              <span class="field-label">2. Where are you going?</span>
              <div class="pill-wrap">
                ${VIBE_Q.map((v) => `
                  <button class="chip ${vibe === v.key ? 'active' : ''}" data-gv="${v.key}" type="button">${v.label}</button>
                `).join('')}
              </div>
            </div>

            <div class="gen-question-block">
              <span class="field-label">3. Color palette?</span>
              <div class="pill-wrap">
                ${Object.values(COLOR_PALETTES).map((p) => `
                  <button class="chip ${palette === p.key ? 'active' : ''}" data-gp="${p.key}" type="button">
                    <span class="palette-dots">
                      ${p.dots.map((hex) => `<span class="palette-dot" style="background:${hex};"></span>`).join('')}
                    </span>
                    ${esc(p.label)}
                  </button>
                `).join('')}
              </div>
            </div>

            <div class="gen-question-block">
              <span class="field-label">4. Style preference?</span>
              <div class="pill-wrap">
                ${SILHOUETTE_Q.map((s) => `
                  <button class="chip ${silhouette === s.key ? 'active' : ''}" data-gs="${s.key}" type="button">${s.label}</button>
                `).join('')}
                <button class="chip ${preferFresh ? 'active' : ''}" id="genFreshToggle" type="button">Unworn gems first</button>
              </div>
            </div>

            <div style="display:flex;gap:8px;margin-bottom:14px;">
              <button class="btn-primary" id="runGenerateBtn" type="button" style="flex:1;">Generate Outfits</button>
              ${hasKey ? `
                <button class="btn-secondary" id="runGeminiGenOutfitBtn" type="button" ${geminiBusy ? 'disabled' : ''}>
                  <svg viewBox="0 0 24 24"><use href="#icon-sparkle"/></svg>
                  ${geminiBusy ? 'Thinking…' : 'Ask Gemini AI'}
                </button>
              ` : ''}
            </div>

            ${genError ? `<div class="status-note is-error">${esc(genError)}</div>` : ''}

            ${results.length ? `
              <div class="field-label" style="margin-top:6px;">Generated Matches</div>
              ${results.map((rec, idx) => `
                <div class="rec-card">
                  <div class="rec-header">
                    <h3 class="rec-title">${esc(rec.title)}</h3>
                    <span class="match-badge">${rec.score}% match</span>
                  </div>
                  <div class="rec-pieces-strip">
                    ${rec.items.map((it) => `
                      <div class="rec-piece-tile">
                        <img src="${esc(it.image)}" alt="${esc(it.name)}">
                        <div style="font-size:9.5px;color:var(--ink-3);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${esc(it.name)}</div>
                      </div>
                    `).join('')}
                  </div>
                  <p class="rec-note">${esc(rec.note)}</p>
                  <div class="rec-actions">
                    <button class="btn-primary btn-sm" data-use-here="${idx}" type="button" style="flex:1;">Use Here</button>
                    <button class="btn-secondary btn-sm" data-use-new="${idx}" type="button" style="flex:1;">+ New Project</button>
                  </div>
                </div>
              `).join('')}
            ` : ''}
          `;

          bodyEl.querySelectorAll('[data-gw]').forEach((b) => {
            b.addEventListener('click', () => { weather = b.dataset.gw; draw(); });
          });
          bodyEl.querySelectorAll('[data-gv]').forEach((b) => {
            b.addEventListener('click', () => { vibe = b.dataset.gv; draw(); });
          });
          bodyEl.querySelectorAll('[data-gp]').forEach((b) => {
            b.addEventListener('click', () => { palette = b.dataset.gp; draw(); });
          });
          bodyEl.querySelectorAll('[data-gs]').forEach((b) => {
            b.addEventListener('click', () => { silhouette = b.dataset.gs; draw(); });
          });
          bodyEl.querySelector('#genFreshToggle')?.addEventListener('click', () => {
            preferFresh = !preferFresh;
            draw();
          });

          bodyEl.querySelector('#genLiveWeatherBtn')?.addEventListener('click', async () => {
            weatherBusy = true;
            genError = '';
            draw();
            try {
              const info = await fetchLiveWeather();
              weather = info.weatherKey;
              weatherLabel = `${info.tempC}°C · ${info.label}`;
              ctx.toast(`Matched weather: ${info.tempC}°C ${info.label}`);
            } catch (err) {
              ctx.toast(err.message || 'Could not detect weather.');
            } finally {
              weatherBusy = false;
              draw();
            }
          });

          bodyEl.querySelector('#runGenerateBtn')?.addEventListener('click', () => {
            genError = '';
            results = generateRecommendations(items, { vibe, weather, palette, silhouette, preferFresh, limit: 3 });
            if (!results.length) {
              genError = 'Try adding a few more pieces to generate outfits.';
            }
            draw();
            if (results.length) {
              bodyEl.querySelector('.rec-card')?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
            }
          });

          bodyEl.querySelector('#runGeminiGenOutfitBtn')?.addEventListener('click', async () => {
            if (geminiBusy) return;
            geminiBusy = true;
            genError = '';
            draw();
            try {
              const aiRecs = await askGeminiStylist(items, { vibe, weather, palette, silhouette });
              if (!aiRecs.length) {
                genError = 'Gemini did not find matching combinations — try the instant generator.';
              } else {
                results = aiRecs;
              }
            } catch (err) {
              genError = err.message || 'Could not reach Gemini AI.';
            } finally {
              geminiBusy = false;
              draw();
            }
          });

          bodyEl.querySelectorAll('[data-use-here]').forEach((b) => {
            b.addEventListener('click', () => {
              const rec = results[Number(b.dataset.useHere)];
              if (!rec) return;
              close();
              ctx.loadItemsIntoBuilder(rec.items.map((i) => i.id), null, { createNew: false });
              ctx.burstSparkles();
              ctx.toast(`Loaded into ${ctx.getActiveProject().name}`);
            });
          });

          bodyEl.querySelectorAll('[data-use-new]').forEach((b) => {
            b.addEventListener('click', () => {
              const rec = results[Number(b.dataset.useNew)];
              if (!rec) return;
              close();
              ctx.loadItemsIntoBuilder(rec.items.map((i) => i.id), null, { createNew: true });
              ctx.burstSparkles();
              ctx.toast(`Created ${ctx.getActiveProject().name}`);
            });
          });
        };

        draw();
      }
    });
  };

  if (project.builderMode === 'rack') {
    const activeItems = getActiveItems();
    container.innerHTML = `
      ${renderProjectBarHtml()}

      <div class="seg-tabs">
        <button class="seg-tab active" data-bmode="rack" type="button">Mix</button>
        <button class="seg-tab" data-bmode="canvas" type="button">Canvas</button>
      </div>

      <div class="outfit-stage-wrap" id="outfitStageWrap" role="button" tabindex="0" aria-label="View full outfit">
        <div class="outfit-stage">
          ${activeItems.length
            ? activeItems.map((it, idx) => `
                <div class="stage-piece-float" style="--stagger:${idx};">
                  <img src="${esc(it.image)}" alt="${esc(it.name)}">
                </div>
              `).join('')
            : `<div style="text-align:center;padding:8px 14px;color:var(--ink-3);font-size:13px;">Tap a category below to pick pieces,<br>or tap <strong>Help Me Generate</strong></div>`
          }
        </div>
        ${activeItems.length ? `<span class="stage-view-hint">View Look</span>` : ''}
      </div>

      <div class="outfit-primary-row">
        <button class="outfit-gen-btn" id="helpGenerateBtn" type="button">
          <svg viewBox="0 0 24 24"><use href="#icon-sparkle"/></svg>
          Help Me Generate
        </button>
        <button class="btn-primary btn-sm" id="saveRackBtn" type="button">Save Look</button>
      </div>

      <div class="outfit-utility-row">
        <button class="btn-secondary btn-sm" id="shuffleRackBtn" type="button">
          <svg viewBox="0 0 24 24"><use href="#icon-shuffle"/></svg>
          Shuffle
        </button>
        <button class="btn-secondary btn-sm" id="clearOutfitBtn" type="button">Clear</button>
        <button class="btn-secondary btn-sm" id="shareRackBtn" type="button">
          <svg viewBox="0 0 24 24"><use href="#icon-share"/></svg>
          Share
        </button>
      </div>

      <div class="rack-list">
        ${RACK_SLOTS.map((slot) => {
          if (slot.key === 'bottom' && topIsDress) {
            return `
              <div class="rack-row" style="opacity:0.72;">
                <svg viewBox="0 0 24 24" width="16" height="16" style="margin:auto;color:var(--rose);"><use href="#icon-sparkle"/></svg>
                <div style="font-size:12px;color:var(--ink-2);">Dress selected — bottoms hidden automatically</div>
                <span></span>
              </div>
            `;
          }
          const pool = items.filter((i) => slot.cats.includes(i.category));
          const currId = project.rackSelection[slot.key] || null;
          const currItem = currId ? byId.get(currId) : null;
          const locked = !!project.rackLocks[slot.key];

          return `
            <div class="rack-row ${locked ? 'is-locked' : ''}" data-row-slot="${slot.key}">
              <button class="rack-arrow" data-step="-1" data-slot="${slot.key}" type="button" ${pool.length ? '' : 'disabled style="opacity:0.28;"'} aria-label="Previous ${slot.label}">‹</button>
              <div class="rack-center">
                <button class="rack-pick-btn" data-pick-slot="${slot.key}" type="button" aria-label="Choose ${slot.label}">
                  <div class="rack-thumb">
                    ${currItem ? `<img src="${esc(currItem.image)}" alt="${esc(currItem.name)}">` : `<span style="font-size:11px;color:var(--ink-3);">None</span>`}
                  </div>
                  <div class="rack-info">
                    <div class="rack-slot-name">${slot.label} · ${pool.length}</div>
                    <div class="rack-item-name">${currItem ? esc(currItem.name) : `Tap to choose ${slot.label.toLowerCase()}`}</div>
                  </div>
                  <svg class="rack-chevron" viewBox="0 0 24 24"><use href="#icon-chevron"/></svg>
                </button>
                ${currItem ? `
                  <button class="lock-btn ${locked ? 'active' : ''}" data-lock="${slot.key}" type="button" aria-label="${locked ? 'Unlock' : 'Lock'} ${slot.label}" title="${locked ? 'Locked' : 'Lock piece'}">
                    <svg viewBox="0 0 24 24"><use href="#icon-lock"/></svg>
                  </button>
                ` : ''}
              </div>
              <button class="rack-arrow" data-step="1" data-slot="${slot.key}" type="button" ${pool.length ? '' : 'disabled style="opacity:0.28;"'} aria-label="Next ${slot.label}">›</button>
            </div>
          `;
        }).join('')}
      </div>
    `;

    wireProjectBar();

    // Wire mode switch
    container.querySelectorAll('[data-bmode]').forEach((b) => {
      b.addEventListener('click', () => {
        project.builderMode = b.dataset.bmode;
        if (project.builderMode === 'canvas' && !project.canvasPieces.length) syncCanvasFromRack();
        ctx.saveOutfitProjects();
        renderOutfitView(container, ctx);
      });
    });

    // Tap category row to view ALL items in that category
    container.querySelectorAll('[data-pick-slot]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const slot = RACK_SLOTS.find((s) => s.key === btn.dataset.pickSlot);
        if (slot) openCategoryPickerModal(slot);
      });
    });

    // Step arrows + touch swipe left/right on each rack row
    const stepSlot = (slotKey, delta) => {
      const slot = RACK_SLOTS.find((s) => s.key === slotKey);
      if (!slot) return;
      const pool = items.filter((i) => slot.cats.includes(i.category));
      if (!pool.length) return;
      const options = slot.optional ? [null, ...pool] : pool;
      const currIdx = Math.max(0, options.findIndex((o) => (o?.id || null) === (project.rackSelection[slotKey] || null)));
      const nextIdx = (currIdx + delta + options.length) % options.length;
      const nextItem = options[nextIdx] || null;
      project.rackSelection[slotKey] = nextItem?.id || null;
      if (nextItem?.category === 'dresses') project.rackSelection.bottom = null;
      project.initialized = true;
      ctx.saveOutfitProjects();
      renderOutfitView(container, ctx);
    };

    container.querySelectorAll('[data-step]').forEach((btn) => {
      btn.addEventListener('click', () => stepSlot(btn.dataset.slot, Number(btn.dataset.step)));
    });

    container.querySelectorAll('.rack-row[data-row-slot]').forEach((row) => {
      const slotKey = row.dataset.rowSlot;
      let startX = null;
      row.addEventListener('touchstart', (e) => {
        startX = e.touches?.[0]?.clientX ?? null;
      }, { passive: true });
      row.addEventListener('touchend', (e) => {
        if (startX === null) return;
        const dx = (e.changedTouches?.[0]?.clientX ?? startX) - startX;
        if (Math.abs(dx) > 36) {
          e.stopPropagation();
          stepSlot(slotKey, dx < 0 ? 1 : -1);
        }
        startX = null;
      }, { passive: true });
    });

    // Locks
    container.querySelectorAll('[data-lock]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const key = btn.dataset.lock;
        project.rackLocks[key] = !project.rackLocks[key];
        ctx.saveOutfitProjects();
        renderOutfitView(container, ctx);
      });
    });

    // Help Me Generate modal
    container.querySelector('#helpGenerateBtn').addEventListener('click', openHelpGenerateModal);

    // Clear active outfit project
    container.querySelector('#clearOutfitBtn').addEventListener('click', () => {
      project.rackSelection = { outerwear: null, top: null, bottom: null, shoes: null, accessory: null };
      project.rackLocks = {};
      project.canvasPieces = [];
      project.selectedCanvasUid = null;
      project.initialized = true;
      ctx.saveOutfitProjects();
      renderOutfitView(container, ctx);
      ctx.toast('Outfit cleared');
    });

    // Shuffle unlocked slots
    container.querySelector('#shuffleRackBtn').addEventListener('click', () => {
      for (const slot of RACK_SLOTS) {
        if (project.rackLocks[slot.key]) continue;
        const pool = items.filter((i) => slot.cats.includes(i.category));
        if (!pool.length) continue;
        const pick = pool[Math.floor(Math.random() * pool.length)];
        project.rackSelection[slot.key] = pick.id;
      }
      const chosenTop = byId.get(project.rackSelection.top);
      if (chosenTop?.category === 'dresses') project.rackSelection.bottom = null;
      project.initialized = true;
      ctx.saveOutfitProjects();
      ctx.burstSparkles();
      renderOutfitView(container, ctx);
    });

    // Tap stage preview to admire full head-to-toe Outfit View
    container.querySelector('#outfitStageWrap')?.addEventListener('click', () => {
      const ids = getActiveItems().map((i) => i.id);
      if (!ids.length) return;
      ctx.openLookViewer(
        { name: project.name || 'Outfit Preview', occasion: 'Preview', itemIds: ids, canvasLayout: null },
        { previewOnly: true, onRequestSave: () => openSaveLookModal(ids, null) }
      );
    });

    // Share aesthetic outfit card PNG
    container.querySelector('#shareRackBtn').addEventListener('click', async () => {
      const active = getActiveItems();
      if (!active.length) { ctx.toast('Select at least one piece first.'); return; }
      try {
        const mode = await exportOutfitCard({ name: project.name || "Today's Look", occasion: 'Styled Look', items: active });
        if (mode === 'downloaded') ctx.toast('Outfit card saved');
        else if (mode === 'shared') ctx.toast('Shared outfit card');
      } catch (err) {
        ctx.toast(err.message || 'Could not export outfit card.');
      }
    });

    // Save look
    container.querySelector('#saveRackBtn').addEventListener('click', () => {
      const ids = getActiveItems().map((i) => i.id);
      if (!ids.length) {
        ctx.toast('Select at least one piece first.');
        return;
      }
      openSaveLookModal(ids, null);
    });
  } else {
    // Freeform Moodboard Canvas mode
    if (!project.canvasPieces.length && getActiveItems().length) syncCanvasFromRack();
    const selected = project.canvasPieces.find((p) => p.uid === project.selectedCanvasUid) || project.canvasPieces[0] || null;
    if (selected) project.selectedCanvasUid = selected.uid;

    container.innerHTML = `
      ${renderProjectBarHtml()}

      <div class="seg-tabs">
        <button class="seg-tab" data-bmode="rack" type="button">Mix</button>
        <button class="seg-tab active" data-bmode="canvas" type="button">Canvas</button>
      </div>

      <div class="moodboard-canvas" id="moodboardCanvas">
        ${project.canvasPieces.length
          ? project.canvasPieces.map((p) => {
              const item = byId.get(p.itemId);
              if (!item) return '';
              const isSel = p.uid === project.selectedCanvasUid;
              return `
                <div class="canvas-piece ${isSel ? 'is-selected' : ''}" data-uid="${esc(p.uid)}"
                  style="transform:translate(${p.x}px, ${p.y}px) rotate(${p.rot}deg) scale(${p.scale}); z-index:${p.z};">
                  <img src="${esc(item.image)}" alt="${esc(item.name)}" draggable="false">
                </div>
              `;
            }).join('')
          : `<div style="height:100%;display:flex;align-items:center;justify-content:center;color:var(--ink-3);font-size:13px;text-align:center;padding:20px;">Tap <strong>+ Piece</strong> to start collaging</div>`
        }
      </div>

      ${selected ? `
        <div class="canvas-toolbar">
          <span style="font-size:11px;font-weight:700;color:var(--ink-2);">Size</span>
          <input id="canvasScaleInput" type="range" min="0.55" max="1.65" step="0.05" value="${selected.scale}">
          <span style="font-size:11px;font-weight:700;color:var(--ink-2);">Tilt</span>
          <input id="canvasRotInput" type="range" min="-35" max="35" step="1" value="${selected.rot}">
          <button class="btn-secondary btn-sm" id="canvasFrontBtn" type="button">Front</button>
          <button class="btn-danger btn-sm" id="canvasRemoveBtn" type="button">Remove</button>
        </div>
      ` : ''}

      <div class="outfit-controls-row" style="grid-template-columns:1fr 1fr 1fr 1.2fr;">
        <button class="btn-secondary btn-sm" id="canvasAddPieceBtn" type="button">+ Piece</button>
        <button class="btn-secondary btn-sm" id="canvasClearBtn" type="button">Clear</button>
        <button class="btn-secondary btn-sm" id="canvasResetBtn" type="button">From Mix</button>
        <button class="btn-primary btn-sm" id="canvasSaveBtn" type="button">Save Look</button>
      </div>
    `;

    wireProjectBar();

    container.querySelectorAll('[data-bmode]').forEach((b) => {
      b.addEventListener('click', () => {
        project.builderMode = b.dataset.bmode;
        ctx.saveOutfitProjects();
        renderOutfitView(container, ctx);
      });
    });

    // Pointer-based drag inside moodboard
    const canvasEl = container.querySelector('#moodboardCanvas');
    canvasEl.querySelectorAll('.canvas-piece').forEach((el) => {
      el.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        const uid = el.dataset.uid;
        const piece = project.canvasPieces.find((p) => p.uid === uid);
        if (!piece) return;
        project.selectedCanvasUid = uid;
        canvasEl.querySelectorAll('.canvas-piece').forEach((node) => {
          node.classList.toggle('is-selected', node.dataset.uid === uid);
        });
        const scaleEl = container.querySelector('#canvasScaleInput');
        const rotEl = container.querySelector('#canvasRotInput');
        if (scaleEl) scaleEl.value = piece.scale;
        if (rotEl) rotEl.value = piece.rot;
        const startX = e.clientX;
        const startY = e.clientY;
        const origX = piece.x;
        const origY = piece.y;
        el.setPointerCapture(e.pointerId);

        const onMove = (ev) => {
          piece.x = Math.round(origX + (ev.clientX - startX));
          piece.y = Math.round(origY + (ev.clientY - startY));
          el.style.transform = `translate(${piece.x}px, ${piece.y}px) rotate(${piece.rot}deg) scale(${piece.scale})`;
        };
        const onUp = () => {
          ctx.saveOutfitProjects();
          el.removeEventListener('pointermove', onMove);
          el.removeEventListener('pointerup', onUp);
          el.removeEventListener('pointercancel', onUp);
        };
        el.addEventListener('pointermove', onMove);
        el.addEventListener('pointerup', onUp);
        el.addEventListener('pointercancel', onUp);
      });
    });

    container.querySelector('#canvasScaleInput')?.addEventListener('input', (e) => {
      const p = project.canvasPieces.find((x) => x.uid === project.selectedCanvasUid);
      if (!p) return;
      p.scale = Number(e.target.value);
      const el = canvasEl.querySelector(`[data-uid="${p.uid}"]`);
      if (el) el.style.transform = `translate(${p.x}px, ${p.y}px) rotate(${p.rot}deg) scale(${p.scale})`;
      ctx.saveOutfitProjects();
    });
    container.querySelector('#canvasRotInput')?.addEventListener('input', (e) => {
      const p = project.canvasPieces.find((x) => x.uid === project.selectedCanvasUid);
      if (!p) return;
      p.rot = Number(e.target.value);
      const el = canvasEl.querySelector(`[data-uid="${p.uid}"]`);
      if (el) el.style.transform = `translate(${p.x}px, ${p.y}px) rotate(${p.rot}deg) scale(${p.scale})`;
      ctx.saveOutfitProjects();
    });
    container.querySelector('#canvasFrontBtn')?.addEventListener('click', () => {
      const p = project.canvasPieces.find((x) => x.uid === project.selectedCanvasUid);
      if (!p) return;
      const maxZ = Math.max(1, ...project.canvasPieces.map((x) => x.z || 1));
      p.z = maxZ + 1;
      ctx.saveOutfitProjects();
      renderOutfitView(container, ctx);
    });
    container.querySelector('#canvasRemoveBtn')?.addEventListener('click', () => {
      project.canvasPieces = project.canvasPieces.filter((x) => x.uid !== project.selectedCanvasUid);
      project.selectedCanvasUid = project.canvasPieces[0]?.uid || null;
      ctx.saveOutfitProjects();
      renderOutfitView(container, ctx);
    });
    container.querySelector('#canvasClearBtn')?.addEventListener('click', () => {
      project.canvasPieces = [];
      project.selectedCanvasUid = null;
      ctx.saveOutfitProjects();
      renderOutfitView(container, ctx);
      ctx.toast('Canvas cleared');
    });
    container.querySelector('#canvasResetBtn')?.addEventListener('click', () => {
      syncCanvasFromRack();
      ctx.saveOutfitProjects();
      renderOutfitView(container, ctx);
    });
    container.querySelector('#canvasAddPieceBtn')?.addEventListener('click', () => {
      ctx.openModal({
        title: 'Add Piece to Canvas',
        render(bodyEl, close) {
          bodyEl.innerHTML = `
            <div class="closet-grid">
              ${items.map((it) => `
                <button class="closet-mini-card" data-pick="${esc(it.id)}" type="button">
                  <div class="garment-thumb"><img src="${esc(it.image)}" alt="${esc(it.name)}"></div>
                  <div class="garment-name">${esc(it.name)}</div>
                </button>
              `).join('')}
            </div>
          `;
          bodyEl.querySelectorAll('[data-pick]').forEach((b) => {
            b.addEventListener('click', () => {
              const maxZ = Math.max(1, ...project.canvasPieces.map((x) => x.z || 1));
              const uid = `cp_${b.dataset.pick}_${Date.now()}`;
              project.canvasPieces.push({ uid, itemId: b.dataset.pick, x: 96, y: 96, scale: 0.9, rot: 0, z: maxZ + 1 });
              project.selectedCanvasUid = uid;
              ctx.saveOutfitProjects();
              close();
              renderOutfitView(container, ctx);
            });
          });
        }
      });
    });
    container.querySelector('#canvasSaveBtn')?.addEventListener('click', () => {
      const ids = Array.from(new Set(project.canvasPieces.map((p) => p.itemId)));
      if (!ids.length) {
        ctx.toast('Add at least one piece first.');
        return;
      }
      openSaveLookModal(ids, project.canvasPieces.map((p) => ({ ...p })));
    });
  }
}
