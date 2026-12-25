// Outfit Builder View: Mix & Match Rack (Clueless Style) + Freeform Flat-Lay Moodboard Canvas

import { exportOutfitCard } from '../share-card.js';
import { pickSmartFill } from '../stylist.js';

const RACK_SLOTS = [
  { key: 'outerwear', label: 'Outerwear', cats: ['jackets'], optional: true },
  { key: 'top', label: 'Top / Dress', cats: ['tops', 'dresses'], optional: false },
  { key: 'bottom', label: 'Bottom', cats: ['pants', 'shorts', 'skirts'], optional: true },
  { key: 'shoes', label: 'Shoes', cats: ['shoes'], optional: true },
  { key: 'accessory', label: 'Accessory', cats: ['accessories'], optional: true }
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

  if (!state.builderMode) state.builderMode = 'rack';
  if (!state.rackSelection) state.rackSelection = {};
  if (!state.rackLocks) state.rackLocks = {};
  if (!state.canvasPieces) state.canvasPieces = [];

  if (items.length < 2) {
    container.innerHTML = `
      <div class="scallop-card empty-closet">
        <div class="empty-icon-bubble">
          <svg viewBox="0 0 24 24"><use href="#icon-shuffle"/></svg>
        </div>
        <h2 class="section-heading">Add a Few Pieces First</h2>
        <p class="section-sub">Once you have at least 2 items in your closet, you can mix &amp; match outfits or collage them on the moodboard canvas.</p>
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

  // Ensure initial defaults in rack
  for (const slot of RACK_SLOTS) {
    const pool = items.filter((i) => slot.cats.includes(i.category));
    if (state.rackSelection[slot.key] === undefined && pool.length) {
      state.rackSelection[slot.key] = pool[0].id;
    }
    if (state.rackSelection[slot.key] && !byId.has(state.rackSelection[slot.key])) {
      state.rackSelection[slot.key] = pool[0]?.id || null;
    }
  }

  const selectedTop = byId.get(state.rackSelection.top);
  const topIsDress = selectedTop?.category === 'dresses';

  const getActiveItems = () => {
    const list = [];
    for (const slot of RACK_SLOTS) {
      if (slot.key === 'bottom' && topIsDress) continue;
      const it = byId.get(state.rackSelection[slot.key]);
      if (it) list.push(it);
    }
    return list;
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
    state.canvasPieces = active.map((item, idx) => ({
      uid: `cp_${item.id}_${idx}`,
      itemId: item.id,
      ...(layout[idx % layout.length])
    }));
    state.selectedCanvasUid = state.canvasPieces[0]?.uid || null;
  };

  const openSaveLookModal = (itemIds, canvasLayout = null) => {
    ctx.openModal({
      title: 'Save to Lookbook',
      render(bodyEl, close) {
        let lookName = 'Soft Rococo Look';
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

  if (state.builderMode === 'rack') {
    const activeItems = getActiveItems();
    container.innerHTML = `
      <div class="seg-tabs">
        <button class="seg-tab active" data-bmode="rack" type="button">Mix</button>
        <button class="seg-tab" data-bmode="canvas" type="button">Canvas</button>
      </div>

      <div class="outfit-stage-wrap" id="outfitStageWrap" role="button" tabindex="0" aria-label="View full outfit">
        <div class="outfit-stage">
          ${activeItems.length
            ? activeItems.map((it) => `
                <div class="stage-piece-float">
                  <img src="${esc(it.image)}" alt="${esc(it.name)}">
                </div>
              `).join('')
            : `<div style="text-align:center;color:var(--ink-3);font-size:13px;">Select pieces below to build your look</div>`
          }
        </div>
        ${activeItems.length ? `<span class="stage-view-hint">View Look</span>` : ''}
      </div>

      <div class="outfit-controls-row" style="grid-template-columns:1fr auto auto 1.2fr;">
        <button class="btn-secondary btn-sm" id="shuffleRackBtn" type="button">
          <svg viewBox="0 0 24 24"><use href="#icon-shuffle"/></svg>
          Shuffle
        </button>
        <button class="btn-secondary btn-sm" id="smartFillBtn" type="button" title="Smart Match" aria-label="Smart Match">
          <svg viewBox="0 0 24 24"><use href="#icon-sparkle"/></svg>
        </button>
        <button class="btn-secondary btn-sm" id="shareRackBtn" type="button" title="Share Outfit Card" aria-label="Share Outfit Card">
          <svg viewBox="0 0 24 24"><use href="#icon-share"/></svg>
        </button>
        <button class="btn-primary btn-sm" id="saveRackBtn" type="button">Save Look</button>
      </div>

      <div class="rack-list">
        ${RACK_SLOTS.map((slot) => {
          if (slot.key === 'bottom' && topIsDress) {
            return `
              <div class="rack-row" style="opacity:0.72;">
                <svg viewBox="0 0 24 24" width="16" height="16" style="margin:auto;color:var(--rose);"><use href="#icon-sparkle"/></svg>
                <div style="font-size:12px;color:var(--ink-secondary);">Dress selected — bottoms hidden automatically</div>
                <span></span>
              </div>
            `;
          }
          const pool = items.filter((i) => slot.cats.includes(i.category));
          const options = slot.optional ? [null, ...pool] : pool;
          if (!options.length) return '';
          const currId = state.rackSelection[slot.key] || null;
          const currItem = currId ? byId.get(currId) : null;
          const locked = !!state.rackLocks[slot.key];

          return `
            <div class="rack-row ${locked ? 'is-locked' : ''}">
              <button class="rack-arrow" data-step="-1" data-slot="${slot.key}" type="button" aria-label="Previous ${slot.label}">‹</button>
              <div class="rack-center">
                <div class="rack-thumb">
                  ${currItem ? `<img src="${esc(currItem.image)}" alt="${esc(currItem.name)}">` : `<span style="font-size:11px;color:var(--ink-tertiary);">None</span>`}
                </div>
                <div class="rack-info">
                  <div class="rack-slot-name">${slot.label}</div>
                  <div class="rack-item-name">${currItem ? esc(currItem.name) : 'Skip this layer'}</div>
                </div>
                <button class="lock-btn ${locked ? 'active' : ''}" data-lock="${slot.key}" type="button" aria-label="${locked ? 'Unlock' : 'Lock'} ${slot.label}" title="${locked ? 'Locked' : 'Lock piece'}">
                  <svg viewBox="0 0 24 24"><use href="#icon-lock"/></svg>
                </button>
              </div>
              <button class="rack-arrow" data-step="1" data-slot="${slot.key}" type="button" aria-label="Next ${slot.label}">›</button>
            </div>
          `;
        }).join('')}
      </div>
    `;

    // Wire mode switch
    container.querySelectorAll('[data-bmode]').forEach((b) => {
      b.addEventListener('click', () => {
        state.builderMode = b.dataset.bmode;
        if (state.builderMode === 'canvas' && !state.canvasPieces.length) syncCanvasFromRack();
        renderOutfitView(container, ctx);
      });
    });

    // Step arrows + touch swipe left/right on each rack row
    const stepSlot = (slotKey, delta) => {
      const slot = RACK_SLOTS.find((s) => s.key === slotKey);
      if (!slot) return;
      const pool = items.filter((i) => slot.cats.includes(i.category));
      const options = slot.optional ? [null, ...pool] : pool;
      if (!options.length) return;
      const currIdx = Math.max(0, options.findIndex((o) => (o?.id || null) === (state.rackSelection[slotKey] || null)));
      const nextIdx = (currIdx + delta + options.length) % options.length;
      state.rackSelection[slotKey] = options[nextIdx]?.id || null;
      renderOutfitView(container, ctx);
    };

    container.querySelectorAll('[data-step]').forEach((btn) => {
      btn.addEventListener('click', () => stepSlot(btn.dataset.slot, Number(btn.dataset.step)));
    });

    container.querySelectorAll('.rack-row').forEach((row) => {
      const arrow = row.querySelector('[data-slot]');
      if (!arrow) return;
      const slotKey = arrow.dataset.slot;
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
      btn.addEventListener('click', () => {
        const key = btn.dataset.lock;
        state.rackLocks[key] = !state.rackLocks[key];
        renderOutfitView(container, ctx);
      });
    });

    // Shuffle unlocked slots
    container.querySelector('#shuffleRackBtn').addEventListener('click', () => {
      for (const slot of RACK_SLOTS) {
        if (state.rackLocks[slot.key]) continue;
        const pool = items.filter((i) => slot.cats.includes(i.category));
        if (!pool.length) continue;
        const pick = pool[Math.floor(Math.random() * pool.length)];
        state.rackSelection[slot.key] = pick.id;
      }
      renderOutfitView(container, ctx);
    });

    // Smart Fill
    container.querySelector('#smartFillBtn').addEventListener('click', () => {
      const lockedMap = {};
      for (const slot of RACK_SLOTS) {
        if (state.rackLocks[slot.key] && state.rackSelection[slot.key]) {
          lockedMap[slot.key] = state.rackSelection[slot.key];
        }
      }
      const filled = pickSmartFill(items, lockedMap);
      for (const slot of RACK_SLOTS) {
        if (!state.rackLocks[slot.key]) state.rackSelection[slot.key] = filled[slot.key] || null;
      }
      ctx.toast('Styled a harmonious combo ✨');
      renderOutfitView(container, ctx);
    });

    // Tap stage preview to admire full head-to-toe Outfit View
    container.querySelector('#outfitStageWrap')?.addEventListener('click', () => {
      const ids = getActiveItems().map((i) => i.id);
      if (!ids.length) return;
      ctx.openLookViewer(
        { name: 'Outfit Preview', occasion: 'Preview', itemIds: ids, canvasLayout: null },
        { previewOnly: true, onRequestSave: () => openSaveLookModal(ids, null) }
      );
    });

    // Share aesthetic outfit card PNG
    container.querySelector('#shareRackBtn').addEventListener('click', async () => {
      const active = getActiveItems();
      if (!active.length) { ctx.toast('Select at least one piece first.'); return; }
      try {
        const mode = await exportOutfitCard({ name: 'Today\'s Look', occasion: 'Styled Look', items: active });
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
    if (!state.canvasPieces.length) syncCanvasFromRack();
    const selected = state.canvasPieces.find((p) => p.uid === state.selectedCanvasUid) || state.canvasPieces[0] || null;
    if (selected) state.selectedCanvasUid = selected.uid;

    container.innerHTML = `
      <div class="seg-tabs">
        <button class="seg-tab" data-bmode="rack" type="button">Mix</button>
        <button class="seg-tab active" data-bmode="canvas" type="button">Canvas</button>
      </div>

      <div class="moodboard-canvas" id="moodboardCanvas">
        ${state.canvasPieces.map((p) => {
          const item = byId.get(p.itemId);
          if (!item) return '';
          const isSel = p.uid === state.selectedCanvasUid;
          return `
            <div class="canvas-piece ${isSel ? 'is-selected' : ''}" data-uid="${esc(p.uid)}"
              style="transform:translate(${p.x}px, ${p.y}px) rotate(${p.rot}deg) scale(${p.scale}); z-index:${p.z};">
              <img src="${esc(item.image)}" alt="${esc(item.name)}" draggable="false">
            </div>
          `;
        }).join('')}
      </div>

      ${selected ? `
        <div class="canvas-toolbar">
          <span style="font-size:11px;font-weight:700;color:var(--gold-dark);">Size</span>
          <input id="canvasScaleInput" type="range" min="0.55" max="1.65" step="0.05" value="${selected.scale}">
          <span style="font-size:11px;font-weight:700;color:var(--gold-dark);">Tilt</span>
          <input id="canvasRotInput" type="range" min="-35" max="35" step="1" value="${selected.rot}">
          <button class="btn-secondary btn-sm" id="canvasFrontBtn" type="button">Front</button>
          <button class="btn-danger btn-sm" id="canvasRemoveBtn" type="button">Remove</button>
        </div>
      ` : ''}

      <div class="outfit-controls-row">
        <button class="btn-secondary btn-sm" id="canvasAddPieceBtn" type="button">+ Piece</button>
        <button class="btn-secondary btn-sm" id="canvasResetBtn" type="button">From Rack</button>
        <button class="btn-primary btn-sm" id="canvasSaveBtn" type="button">Save Look</button>
      </div>
    `;

    container.querySelectorAll('[data-bmode]').forEach((b) => {
      b.addEventListener('click', () => {
        state.builderMode = b.dataset.bmode;
        renderOutfitView(container, ctx);
      });
    });

    // Pointer-based drag inside moodboard
    const canvasEl = container.querySelector('#moodboardCanvas');
    canvasEl.querySelectorAll('.canvas-piece').forEach((el) => {
      el.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        const uid = el.dataset.uid;
        const piece = state.canvasPieces.find((p) => p.uid === uid);
        if (!piece) return;
        state.selectedCanvasUid = uid;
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
      const p = state.canvasPieces.find((x) => x.uid === state.selectedCanvasUid);
      if (!p) return;
      p.scale = Number(e.target.value);
      const el = canvasEl.querySelector(`[data-uid="${p.uid}"]`);
      if (el) el.style.transform = `translate(${p.x}px, ${p.y}px) rotate(${p.rot}deg) scale(${p.scale})`;
    });
    container.querySelector('#canvasRotInput')?.addEventListener('input', (e) => {
      const p = state.canvasPieces.find((x) => x.uid === state.selectedCanvasUid);
      if (!p) return;
      p.rot = Number(e.target.value);
      const el = canvasEl.querySelector(`[data-uid="${p.uid}"]`);
      if (el) el.style.transform = `translate(${p.x}px, ${p.y}px) rotate(${p.rot}deg) scale(${p.scale})`;
    });
    container.querySelector('#canvasFrontBtn')?.addEventListener('click', () => {
      const p = state.canvasPieces.find((x) => x.uid === state.selectedCanvasUid);
      if (!p) return;
      const maxZ = Math.max(1, ...state.canvasPieces.map((x) => x.z || 1));
      p.z = maxZ + 1;
      renderOutfitView(container, ctx);
    });
    container.querySelector('#canvasRemoveBtn')?.addEventListener('click', () => {
      state.canvasPieces = state.canvasPieces.filter((x) => x.uid !== state.selectedCanvasUid);
      state.selectedCanvasUid = state.canvasPieces[0]?.uid || null;
      renderOutfitView(container, ctx);
    });
    container.querySelector('#canvasResetBtn')?.addEventListener('click', () => {
      syncCanvasFromRack();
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
              const maxZ = Math.max(1, ...state.canvasPieces.map((x) => x.z || 1));
              const uid = `cp_${b.dataset.pick}_${Date.now()}`;
              state.canvasPieces.push({ uid, itemId: b.dataset.pick, x: 96, y: 96, scale: 0.9, rot: 0, z: maxZ + 1 });
              state.selectedCanvasUid = uid;
              close();
              renderOutfitView(container, ctx);
            });
          });
        }
      });
    });
    container.querySelector('#canvasSaveBtn')?.addEventListener('click', () => {
      const ids = Array.from(new Set(state.canvasPieces.map((p) => p.itemId)));
      if (!ids.length) return;
      openSaveLookModal(ids, state.canvasPieces.map((p) => ({ ...p })));
    });
  }
}
