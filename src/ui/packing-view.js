// Trip Packing Checklist & Capsule Planner for Abuya's Closet

import { openItemDetailModal } from './closet-view.js';

const WEATHER_SEASONS = {
  warm: ['summer', 'spring'],
  breezy: ['spring', 'fall'],
  cool: ['fall', 'winter'],
  rainy: ['fall', 'spring', 'winter']
};

const WEATHER_OPTIONS = [
  { key: 'warm', label: 'Warm' },
  { key: 'breezy', label: 'Breezy' },
  { key: 'cool', label: 'Cool' },
  { key: 'rainy', label: 'Rainy' }
];

const CATEGORY_GROUPS = [
  { key: 'tops', label: 'Tops' },
  { key: 'jackets', label: 'Jackets' },
  { key: 'dresses', label: 'Dresses' },
  { key: 'pants', label: 'Pants' },
  { key: 'shorts', label: 'Shorts' },
  { key: 'skirts', label: 'Skirts' },
  { key: 'shoes', label: 'Shoes' },
  { key: 'accessories', label: 'Accessories' }
];

const CATEGORY_ORDER = new Map(CATEGORY_GROUPS.map((g, idx) => [g.key, idx]));

function esc(str = '') {
  return String(str).replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[c]));
}

export function buildCapsuleForTrip(items, { days = 3, weather = 'breezy' } = {}) {
  const pool = items || [];
  const wanted = WEATHER_SEASONS[weather] || [];

  const scoreItem = (i) => {
    let s = i.favorite ? 4 : 0;
    if ((i.seasons || []).some((se) => wanted.includes(se))) s += 6;
    if ((i.colors || []).some((c) => ['white', 'cream', 'beige', 'black', 'blush'].includes(c))) s += 2;
    return s;
  };

  const pick = (cats, count) => pool
    .filter((i) => cats.includes(i.category))
    .sort((a, b) => scoreItem(b) - scoreItem(a))
    .slice(0, count);

  const topCount = days <= 2 ? 2 : days <= 3 ? 2 : days <= 5 ? 3 : 4;
  const botCount = days <= 3 ? 2 : 3;
  const dressCount = days <= 3 ? 1 : 2;
  const jacketCount = weather === 'warm' ? 0 : 1;
  const shoeCount = days <= 3 ? 1 : 2;
  const accCount = days <= 3 ? 1 : 2;

  const chosen = [
    ...pick(['tops'], topCount),
    ...pick(['pants', 'shorts', 'skirts'], botCount),
    ...pick(['dresses'], dressCount),
    ...pick(['jackets'], jacketCount),
    ...pick(['shoes'], shoeCount),
    ...pick(['accessories'], accCount)
  ];

  return Array.from(new Set(chosen.map((i) => i.id)));
}

export function estimateOutfitCount(packedItems) {
  const tops = packedItems.filter((i) => i.category === 'tops').length;
  const bottoms = packedItems.filter((i) => ['pants', 'shorts', 'skirts'].includes(i.category)).length;
  const dresses = packedItems.filter((i) => i.category === 'dresses').length;
  return (tops * bottoms) + dresses;
}

export function renderPackingView(container, ctx) {
  const { state } = ctx;
  const trips = state.trips || [];
  const itemsById = new Map((state.items || []).map((i) => [i.id, i]));

  if (!trips.length) {
    container.innerHTML = `
      <div class="scallop-card empty-closet">
        <div class="empty-icon-bubble">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">
            <rect x="4" y="7" width="16" height="13" rx="3"/>
            <path d="M9 7V5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2"/>
            <line x1="9" y1="12" x2="15" y2="12"/>
          </svg>
        </div>
        <h3 class="section-heading">Pack Smarter</h3>
        <p class="section-sub">Create a trip and tap Auto-Fill to build a mix-and-match packing checklist from your closet.</p>
        <div class="empty-actions">
          <button class="btn-primary btn-full" id="emptyNewTripBtn" type="button">+ New Trip</button>
        </div>
      </div>
    `;
    container.querySelector('#emptyNewTripBtn')?.addEventListener('click', () => openTripModal(ctx));
    return;
  }

  let active = trips.find((t) => t.id === state.activeTripId) || trips[0];
  state.activeTripId = active.id;

  const packedItems = (active.itemIds || [])
    .map((id) => itemsById.get(id))
    .filter(Boolean)
    .sort((a, b) => (CATEGORY_ORDER.get(a.category) ?? 99) - (CATEGORY_ORDER.get(b.category) ?? 99));
  const checkedSet = new Set((active.checkedIds || []).filter((id) => itemsById.has(id) && (active.itemIds || []).includes(id)));
  const total = packedItems.length;
  const checkedCount = checkedSet.size;
  const pct = total ? Math.round((checkedCount / total) * 100) : 0;
  const comboCount = estimateOutfitCount(packedItems);

  let confirmDel = false;

  const draw = () => {
    container.innerHTML = `
      <div class="pill-row" style="margin-bottom:10px;">
        ${trips.map((t) => `
          <button class="chip ${t.id === active.id ? 'active' : ''}" data-select-trip="${esc(t.id)}" type="button">${esc(t.name)}</button>
        `).join('')}
        <button class="chip" id="newTripChipBtn" type="button" style="color:var(--rose);">+ New</button>
      </div>

      <div class="pack-card">
        <div class="pack-head">
          <div style="min-width:0;">
            <h3 class="pack-title">${esc(active.name)}</h3>
            <div class="pack-meta">${active.days} days · ${esc(active.weather)} · ${total} piece${total === 1 ? '' : 's'}${comboCount ? ` · ${comboCount} outfit${comboCount === 1 ? '' : 's'}` : ''}</div>
          </div>
          <button class="btn-secondary btn-sm" id="editTripBtn" type="button">Edit</button>
        </div>

        <div class="pack-progress-wrap">
          <div class="pack-progress">
            <div class="pack-progress-fill" style="width:${pct}%;"></div>
          </div>
          <span class="pack-progress-label">${checkedCount}/${total} packed</span>
        </div>

        ${packedItems.length
          ? `<div class="pack-list">
              ${packedItems.map((it) => {
                const isDone = checkedSet.has(it.id);
                return `
                  <div class="pack-row ${isDone ? 'is-checked' : ''}">
                    <button class="pack-check-btn" data-toggle-pack="${esc(it.id)}" type="button" aria-label="Toggle ${esc(it.name)} packed">
                      <span class="pack-check">${isDone ? '✓' : ''}</span>
                      <img class="pack-thumb" src="${esc(it.image)}" alt="${esc(it.name)}">
                      <span class="pack-item-info">
                        <span class="pack-item-name">${esc(it.name)}</span>
                        <span class="pack-item-cat">${esc(it.category)}</span>
                      </span>
                    </button>
                  </div>
                `;
              }).join('')}
            </div>`
          : `<div style="text-align:center;padding:18px 8px;color:var(--ink-3);font-size:12.5px;">Tap Edit to add pieces or auto-fill a capsule.</div>`
        }

        <div class="pack-footer">
          ${checkedCount > 0 ? `<button class="btn-ghost btn-sm" id="uncheckAllBtn" type="button" style="font-size:12px;">Uncheck All</button>` : '<span></span>'}
          ${confirmDel
            ? `<div style="display:inline-flex;gap:6px;">
                <button class="btn-danger btn-sm" id="confirmDelTripBtn" type="button">Delete?</button>
                <button class="btn-ghost btn-sm" id="cancelDelTripBtn" type="button">Keep</button>
              </div>`
            : `<button class="btn-ghost btn-sm" id="delTripBtn" type="button" style="color:var(--ink-3);font-size:12px;">Delete trip</button>`
          }
        </div>
      </div>
    `;

    container.querySelectorAll('[data-select-trip]').forEach((b) => {
      b.addEventListener('click', () => {
        state.activeTripId = b.dataset.selectTrip;
        renderPackingView(container, ctx);
      });
    });

    container.querySelector('#newTripChipBtn')?.addEventListener('click', () => openTripModal(ctx));
    container.querySelector('#editTripBtn')?.addEventListener('click', () => openTripModal(ctx, active));

    container.querySelectorAll('[data-toggle-pack]').forEach((b) => {
      b.addEventListener('click', async () => {
        const id = b.dataset.togglePack;
        if (checkedSet.has(id)) checkedSet.delete(id);
        else checkedSet.add(id);
        active.checkedIds = Array.from(checkedSet);
        await ctx.saveTrip(active);
      });
    });

    container.querySelector('#uncheckAllBtn')?.addEventListener('click', async () => {
      active.checkedIds = [];
      await ctx.saveTrip(active);
    });

    container.querySelector('#delTripBtn')?.addEventListener('click', () => {
      confirmDel = true;
      draw();
    });
    container.querySelector('#cancelDelTripBtn')?.addEventListener('click', () => {
      confirmDel = false;
      draw();
    });
    container.querySelector('#confirmDelTripBtn')?.addEventListener('click', async () => {
      await ctx.removeTrip(active.id);
    });
  };

  draw();
}

export function openTripModal(ctx, existingTrip = null) {
  const isEdit = !!existingTrip;
  const items = ctx.state.items || [];
  const outfits = ctx.state.outfits || [];

  let name = existingTrip?.name || '';
  let days = existingTrip?.days || 3;
  let weather = existingTrip?.weather || 'breezy';
  let selectedIds = new Set(existingTrip?.itemIds || []);
  let catFilter = 'all';
  let showSearch = false;
  let searchQuery = '';

  const renderPickerCard = (it) => {
    const picked = selectedIds.has(it.id);
    return `
      <button class="closet-mini-card ${picked ? 'diary-piece-picked' : ''}" data-pick-trip-item="${esc(it.id)}" type="button">
        <div class="garment-thumb"><img src="${esc(it.image)}" alt="${esc(it.name)}"></div>
        <div class="garment-name">${esc(it.name)}</div>
      </button>
    `;
  };

  ctx.openModal({
    title: isEdit ? 'Edit Trip' : 'New Trip',
    render(bodyEl, close) {
      const draw = () => {
        const q = searchQuery.trim().toLowerCase();
        const availableGroups = CATEGORY_GROUPS.filter((g) => items.some((i) => i.category === g.key));
        const matchingItems = items.filter((i) => {
          if (catFilter !== 'all' && i.category !== catFilter) return false;
          if (q) {
            const hay = `${i.name} ${i.category} ${(i.colors || []).join(' ')} ${(i.vibes || []).join(' ')} ${i.notes || ''}`.toLowerCase();
            if (!hay.includes(q)) return false;
          }
          return true;
        });

        let piecesHtml = '';
        if (!matchingItems.length) {
          piecesHtml = `<div style="text-align:center;padding:22px 10px;color:var(--ink-3);font-size:12.5px;">No pieces match your search.</div>`;
        } else if (catFilter === 'all') {
          piecesHtml = CATEGORY_GROUPS.map((g) => {
            const groupItems = matchingItems.filter((i) => i.category === g.key);
            if (!groupItems.length) return '';
            return `
              <div class="trip-cat-heading">${esc(g.label)} · ${groupItems.length}</div>
              <div class="closet-grid" style="margin-bottom:12px;">
                ${groupItems.map(renderPickerCard).join('')}
              </div>
            `;
          }).join('');
        } else {
          piecesHtml = `<div class="closet-grid">${matchingItems.map(renderPickerCard).join('')}</div>`;
        }

        bodyEl.innerHTML = `
          <div class="form-group">
            <label class="field-label" for="tripNameInput">Trip Name</label>
            <input class="text-input" id="tripNameInput" type="text" placeholder="e.g., 3-Day Weekend" value="${esc(name)}">
          </div>

          <div style="display:flex;gap:12px;align-items:flex-end;margin-bottom:14px;flex-wrap:wrap;">
            <div>
              <span class="field-label">Days</span>
              <div style="display:flex;gap:5px;">
                ${[2, 3, 5, 7].map((d) => `
                  <button class="chip ${days === d ? 'active' : ''}" data-days="${d}" type="button" style="padding:6px 11px;">${d}</button>
                `).join('')}
              </div>
            </div>
            <div style="flex:1;min-width:160px;">
              <span class="field-label">Weather</span>
              <div class="pill-row" style="padding-bottom:0;">
                ${WEATHER_OPTIONS.map((w) => `
                  <button class="chip ${weather === w.key ? 'active' : ''}" data-tweather="${w.key}" type="button" style="padding:6px 10px;">${w.label}</button>
                `).join('')}
              </div>
            </div>
          </div>

          <button class="btn-secondary btn-full" id="autoCapsuleBtn" type="button" style="margin-bottom:14px;">
            <svg viewBox="0 0 24 24"><use href="#icon-sparkle"/></svg>
            Auto-Fill Capsule
          </button>

          ${outfits.length ? `
            <div class="form-group">
              <span class="field-label">Add From Saved Looks</span>
              <div class="pill-row">
                ${outfits.map((look) => `
                  <button class="chip" data-add-look="${esc(look.id)}" type="button">+ ${esc(look.name)}</button>
                `).join('')}
              </div>
            </div>
          ` : ''}

          <div class="form-group">
            <div class="trip-pieces-head">
              <span class="field-label" style="margin-bottom:0;">Pieces (${selectedIds.size} selected)</span>
              <button class="trip-search-btn ${showSearch || searchQuery ? 'active' : ''}" id="tripSearchToggleBtn" type="button">
                <svg viewBox="0 0 24 24" width="13" height="13"><use href="#icon-search"/></svg>
                Search
              </button>
            </div>

            ${showSearch || searchQuery ? `
              <div class="search-box" style="margin-bottom:10px;">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><line x1="20" y1="20" x2="16.2" y2="16.2"/></svg>
                <input id="tripPieceSearchInput" type="search" placeholder="Search pieces, colors…" value="${esc(searchQuery)}">
              </div>
            ` : ''}

            ${availableGroups.length > 1 ? `
              <div class="pill-row" style="margin-bottom:10px;">
                <button class="chip ${catFilter === 'all' ? 'active' : ''}" data-trip-cat="all" type="button">All</button>
                ${availableGroups.map((g) => `
                  <button class="chip ${catFilter === g.key ? 'active' : ''}" data-trip-cat="${g.key}" type="button">${esc(g.label)}</button>
                `).join('')}
              </div>
            ` : ''}

            ${piecesHtml}
          </div>

          <button class="btn-primary btn-full" id="saveTripBtn" type="button">${isEdit ? 'Save Trip' : 'Create Packing List'}</button>
        `;

        bodyEl.querySelector('#tripNameInput')?.addEventListener('input', (e) => { name = e.target.value; });

        bodyEl.querySelector('#tripSearchToggleBtn')?.addEventListener('click', () => {
          showSearch = !showSearch;
          if (!showSearch) searchQuery = '';
          draw();
          if (showSearch) {
            setTimeout(() => bodyEl.querySelector('#tripPieceSearchInput')?.focus(), 40);
          }
        });

        const searchEl = bodyEl.querySelector('#tripPieceSearchInput');
        if (searchEl) {
          searchEl.addEventListener('input', () => {
            searchQuery = searchEl.value;
            const pos = searchEl.selectionStart;
            draw();
            const next = bodyEl.querySelector('#tripPieceSearchInput');
            if (next) {
              next.focus();
              try { next.setSelectionRange(pos, pos); } catch {}
            }
          });
        }

        bodyEl.querySelectorAll('[data-trip-cat]').forEach((b) => {
          b.addEventListener('click', () => {
            catFilter = b.dataset.tripCat;
            draw();
          });
        });

        bodyEl.querySelectorAll('[data-days]').forEach((b) => {
          b.addEventListener('click', () => { days = Number(b.dataset.days); draw(); });
        });
        bodyEl.querySelectorAll('[data-tweather]').forEach((b) => {
          b.addEventListener('click', () => { weather = b.dataset.tweather; draw(); });
        });

        bodyEl.querySelector('#autoCapsuleBtn')?.addEventListener('click', () => {
          selectedIds = new Set(buildCapsuleForTrip(items, { days, weather }));
          ctx.toast(`Picked ${selectedIds.size} capsule pieces`);
          draw();
        });

        bodyEl.querySelectorAll('[data-add-look]').forEach((b) => {
          b.addEventListener('click', () => {
            const look = outfits.find((o) => o.id === b.dataset.addLook);
            if (!look) return;
            for (const id of look.itemIds || []) selectedIds.add(id);
            ctx.toast(`Added pieces from "${look.name}"`);
            draw();
          });
        });

        bodyEl.querySelectorAll('[data-pick-trip-item]').forEach((b) => {
          b.addEventListener('click', () => {
            const id = b.dataset.pickTripItem;
            if (selectedIds.has(id)) selectedIds.delete(id);
            else selectedIds.add(id);
            draw();
          });
        });

        bodyEl.querySelector('#saveTripBtn')?.addEventListener('click', async () => {
          const itemIds = Array.from(selectedIds);
          if (!itemIds.length) {
            ctx.toast('Pick at least one piece or tap Auto-Fill Capsule.');
            return;
          }
          const saved = await ctx.saveTrip({
            ...(existingTrip || {}),
            name: name.trim() || `${days}-Day Trip`,
            days,
            weather,
            itemIds,
            checkedIds: (existingTrip?.checkedIds || []).filter((id) => itemIds.includes(id))
          });
          ctx.state.activeTripId = saved.id;
          ctx.state.looksSubTab = 'packing';
          ctx.burstSparkles();
          close();
        });
      };

      draw();
    }
  });
}
