// Interactive Closet View: Hanging Rod (with swaying velvet hangers), Pull-Out Ribbon Drawers, Shoe Shelves & Velvet Vanity Box

const HANGING_CATS = ['tops', 'jackets', 'dresses'];
const DRAWER_CATS = [
  { key: 'pants', label: 'Pants', icon: 'icon-zone-drawers' },
  { key: 'shorts', label: 'Shorts', icon: 'icon-zone-drawers' },
  { key: 'skirts', label: 'Skirts', icon: 'icon-zone-drawers' }
];

function esc(str = '') {
  return String(str).replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[c]));
}

export function renderClosetView(container, ctx) {
  const { state } = ctx;
  const items = state.items || [];
  const zone = state.closetZone || 'hanging';
  const subFilter = state.hangingFilter || 'all';
  const search = (state.closetSearch || '').trim().toLowerCase();
  const favOnly = !!state.favOnly;

  const filterFn = (i) => {
    if (favOnly && !i.favorite) return false;
    if (search) {
      const hay = `${i.name} ${i.category} ${(i.colors || []).join(' ')} ${(i.vibes || []).join(' ')} ${i.notes || ''}`.toLowerCase();
      if (!hay.includes(search)) return false;
    }
    return true;
  };

  const filtered = items.filter(filterFn);
  const hangingItems = filtered.filter((i) => HANGING_CATS.includes(i.category) && (subFilter === 'all' || i.category === subFilter));
  const shoeItems = filtered.filter((i) => i.category === 'shoes');
  const accItems = filtered.filter((i) => i.category === 'accessories');

  const countZone = (cats) => items.filter((i) => cats.includes(i.category)).length;

  let bodyHtml = '';

  if (items.length === 0) {
    bodyHtml = `
      <div class="scallop-card empty-closet">
        <div class="empty-icon-bubble">
          <svg viewBox="0 0 24 24"><use href="#icon-zone-hanging"/></svg>
        </div>
        <h2 class="section-heading">Your Closet Awaits</h2>
        <p class="section-sub">Create clean flat-lays in Gemini and save your favorite pieces, or explore a curated sample wardrobe.</p>
        <div class="empty-actions">
          <button class="btn-primary btn-full" id="emptyAddBtn" type="button">Add Your First Piece</button>
          <button class="btn-secondary btn-full" id="emptySampleBtn" type="button">Try Sample Wardrobe</button>
        </div>
      </div>
    `;
  } else if (zone === 'hanging') {
    const hView = state.hangingView || 'rack';
    const railCards = hangingItems.length
      ? hangingItems.map((item, idx) => `
          <div class="hanger-slot" style="--idx:${idx}">
            <svg class="hanger-svg" viewBox="0 0 120 38"><use href="#icon-hanger"/></svg>
            <button class="garment-card" data-item-id="${esc(item.id)}" type="button">
              ${item.favorite ? '<svg class="garment-fav-dot" viewBox="0 0 24 24" aria-label="Favorite"><use href="#icon-heart-fill"/></svg>' : ''}
              <div class="garment-thumb"><img src="${esc(item.image)}" alt="${esc(item.name)}" loading="lazy"></div>
              <div class="garment-name">${esc(item.name)}</div>
              <div class="garment-meta">${esc(item.category)}</div>
            </button>
          </div>
        `).join('')
      : `<div style="width:100%;padding:32px 12px;text-align:center;color:var(--ink-tertiary);font-size:13px;">No pieces match this filter yet.</div>`;

    const gridCards = hangingItems.length
      ? hangingItems.map((item) => `
          <button class="closet-mini-card" data-item-id="${esc(item.id)}" type="button">
            ${item.favorite ? '<svg class="garment-fav-dot" viewBox="0 0 24 24" aria-label="Favorite"><use href="#icon-heart-fill"/></svg>' : ''}
            <div class="garment-thumb"><img src="${esc(item.image)}" alt="${esc(item.name)}" loading="lazy"></div>
            <div class="garment-name">${esc(item.name)}</div>
          </button>
        `).join('')
      : `<div style="grid-column:1/-1;padding:28px 12px;text-align:center;color:var(--ink-tertiary);font-size:13px;">No pieces match this filter yet.</div>`;

    bodyHtml = `
      <div class="wardrobe-bay">
        <div class="bay-top-row">
          <div class="bay-filters">
            ${['all', 'tops', 'jackets', 'dresses'].map((k) => `
              <button class="bay-filter-btn ${subFilter === k ? 'active' : ''}" data-hang-filter="${k}" type="button">
                ${k === 'all' ? 'All' : k.charAt(0).toUpperCase() + k.slice(1)}
              </button>
            `).join('')}
          </div>
          <button class="view-mode-btn" id="hangViewToggleBtn" type="button">
            ${hView === 'rack' ? 'Grid' : 'Rack'}
          </button>
        </div>

        ${hView === 'rack'
          ? `<div class="hanging-rod-wrap">
              <div class="hanging-rod"></div>
              <div class="hanger-rail" id="hangerRail">${railCards}</div>
            </div>
            <div class="bay-hint">Swipe to browse hangers</div>`
          : `<div class="closet-grid">${gridCards}</div>`
        }
      </div>
    `;
  } else if (zone === 'drawers') {
    const openSet = state.openDrawers || new Set(['pants']);
    bodyHtml = `
      <div class="drawers-stack">
        ${DRAWER_CATS.map((d) => {
          const dItems = filtered.filter((i) => i.category === d.key);
          const isOpen = openSet.has(d.key);
          return `
            <div class="drawer-unit ${isOpen ? 'is-open' : ''}" data-drawer="${d.key}">
              <button class="drawer-face" data-toggle-drawer="${d.key}" type="button">
                <span class="drawer-face-left">
                  <span class="drawer-icon"><svg viewBox="0 0 24 24"><use href="#${d.icon}"/></svg></span>
                  <span class="drawer-label">${d.label}</span>
                  <span class="drawer-badge">${dItems.length}</span>
                </span>
                <span class="drawer-handle-wrap">
                  <span class="drawer-bar" aria-hidden="true"></span>
                  <svg class="drawer-chevron" viewBox="0 0 24 24"><use href="#icon-chevron"/></svg>
                </span>
              </button>
              <div class="drawer-interior-wrap">
                <div class="drawer-interior">
                  <div class="drawer-velvet">
                    ${dItems.length
                      ? `<div class="closet-grid">
                          ${dItems.map((item) => `
                            <button class="closet-mini-card" data-item-id="${esc(item.id)}" type="button">
                              ${item.favorite ? '<svg class="garment-fav-dot" viewBox="0 0 24 24" aria-label="Favorite"><use href="#icon-heart-fill"/></svg>' : ''}
                              <div class="garment-thumb"><img src="${esc(item.image)}" alt="${esc(item.name)}" loading="lazy"></div>
                              <div class="garment-name">${esc(item.name)}</div>
                            </button>
                          `).join('')}
                        </div>`
                      : `<div style="text-align:center;padding:16px 8px;color:var(--ink-tertiary);font-size:12px;">Empty drawer — tap + to add ${d.key}.</div>`
                    }
                  </div>
                </div>
              </div>
            </div>
          `;
        }).join('')}
      </div>
    `;
  } else if (zone === 'shoes') {
    const rows = [];
    for (let i = 0; i < shoeItems.length; i += 2) {
      rows.push(shoeItems.slice(i, i + 2));
    }
    bodyHtml = `
      <div class="wardrobe-bay">
        ${rows.length
          ? `<div class="shoe-rack">
              ${rows.map((pair) => `
                <div class="shoe-shelf-row">
                  <div class="shoe-shelf-items">
                    ${pair.map((item) => `
                      <button class="shoe-card" data-item-id="${esc(item.id)}" type="button">
                        ${item.favorite ? '<svg class="garment-fav-dot" viewBox="0 0 24 24" aria-label="Favorite"><use href="#icon-heart-fill"/></svg>' : ''}
                        <div class="garment-thumb"><img src="${esc(item.image)}" alt="${esc(item.name)}" loading="lazy"></div>
                        <div class="garment-name">${esc(item.name)}</div>
                        <div class="garment-meta">${esc((item.colors || []).join(' · '))}</div>
                      </button>
                    `).join('')}
                  </div>
                  <div class="shelf-ledge"></div>
                </div>
              `).join('')}
            </div>`
          : `<div style="text-align:center;padding:28px 10px;color:var(--ink-tertiary);font-size:12.5px;">No shoes added yet.</div>`
        }
      </div>
    `;
  } else if (zone === 'vanity') {
    bodyHtml = `
      <div class="vanity-box">
        <div style="text-align:center;margin-bottom:12px;">
          <div class="section-heading" style="font-size:22px;">Vanity Organizer</div>
          <div class="section-sub" style="margin-bottom:0;">Bags, bows, jewelry &amp; finishing touches</div>
        </div>
        ${accItems.length
          ? `<div class="vanity-grid">
              ${accItems.map((item) => `
                <button class="vanity-slot" data-item-id="${esc(item.id)}" type="button">
                  ${item.favorite ? '<svg class="garment-fav-dot" viewBox="0 0 24 24" aria-label="Favorite"><use href="#icon-heart-fill"/></svg>' : ''}
                  <div class="garment-thumb"><img src="${esc(item.image)}" alt="${esc(item.name)}" loading="lazy"></div>
                  <div class="garment-name">${esc(item.name)}</div>
                  <div class="garment-meta">${esc((item.colors || []).join(' · '))}</div>
                </button>
              `).join('')}
            </div>`
          : `<div style="text-align:center;padding:24px 10px;color:var(--ink-tertiary);font-size:12.5px;">Add bags, jewelry, or accessories to organize them here.</div>`
        }
      </div>
    `;
  }

  container.innerHTML = `
    <div class="zone-tabs" role="tablist">
      <button class="zone-tab ${zone === 'hanging' ? 'active' : ''}" data-zone="hanging" type="button">
        <svg viewBox="0 0 24 24"><use href="#icon-zone-hanging"/></svg>
        <span>Hanging</span>
      </button>
      <button class="zone-tab ${zone === 'drawers' ? 'active' : ''}" data-zone="drawers" type="button">
        <svg viewBox="0 0 24 24"><use href="#icon-zone-drawers"/></svg>
        <span>Drawers</span>
      </button>
      <button class="zone-tab ${zone === 'shoes' ? 'active' : ''}" data-zone="shoes" type="button">
        <svg viewBox="0 0 24 24"><use href="#icon-zone-shoes"/></svg>
        <span>Shoes</span>
      </button>
      <button class="zone-tab ${zone === 'vanity' ? 'active' : ''}" data-zone="vanity" type="button">
        <svg viewBox="0 0 24 24"><use href="#icon-zone-vanity"/></svg>
        <span>Vanity</span>
      </button>
    </div>

    ${items.length && (state.showSearch || state.closetSearch || favOnly) ? `
      <div class="closet-toolbar">
        <div class="search-box">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><line x1="20" y1="20" x2="16.2" y2="16.2"/></svg>
          <input id="closetSearchInput" type="search" placeholder="Search tops, blush, bow…" value="${esc(state.closetSearch || '')}">
        </div>
        <button class="fav-toggle ${favOnly ? 'active' : ''}" id="favOnlyBtn" type="button" title="Favorites only" aria-label="Favorites only">
          <svg viewBox="0 0 24 24"><use href="#${favOnly ? 'icon-heart-fill' : 'icon-heart'}"/></svg>
        </button>
      </div>
    ` : ''}

    ${bodyHtml}
  `;

  // Wire empty state buttons
  container.querySelector('#emptyAddBtn')?.addEventListener('click', () => ctx.openAddModal());
  container.querySelector('#emptySampleBtn')?.addEventListener('click', () => ctx.loadSamples());

  // Zone tabs
  container.querySelectorAll('[data-zone]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.closetZone = btn.dataset.zone;
      renderClosetView(container, ctx);
    });
  });

  // Hanging sub-filter & Rack/Grid view toggle
  container.querySelectorAll('[data-hang-filter]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.hangingFilter = btn.dataset.hangFilter;
      renderClosetView(container, ctx);
    });
  });
  container.querySelector('#hangViewToggleBtn')?.addEventListener('click', () => {
    state.hangingView = state.hangingView === 'grid' ? 'rack' : 'grid';
    renderClosetView(container, ctx);
  });

  // Spring-pendulum physics + center-spotlight for the hanging rack
  const rail = container.querySelector('#hangerRail');
  const rod = container.querySelector('.hanging-rod');
  if (rail) {
    const slots = Array.from(rail.querySelectorAll('.hanger-slot'));
    let lastScrollLeft = rail.scrollLeft;
    let angle = 0;
    let angVel = 0;
    let rafId = null;

    const updateSpotlight = () => {
      const railRect = rail.getBoundingClientRect();
      const centerX = railRect.left + railRect.width / 2;
      const maxScroll = Math.max(1, rail.scrollWidth - rail.clientWidth);
      const progress = Math.max(0, Math.min(1, rail.scrollLeft / maxScroll));
      if (rod) {
        rod.style.setProperty('--rod-glint', `${(12 + progress * 76).toFixed(1)}%`);
      }

      let closestSlot = null;
      let closestDist = Infinity;

      slots.forEach((slot) => {
        const rect = slot.getBoundingClientRect();
        const slotCenter = rect.left + rect.width / 2;
        const dist = Math.abs(slotCenter - centerX);
        const norm = Math.min(1, dist / Math.max(1, railRect.width * 0.56));
        const scale = 1.03 - norm * 0.1;
        const lift = -4 + norm * 8;
        const opacity = 1 - norm * 0.24;
        slot.style.setProperty('--hanger-scale', scale.toFixed(3));
        slot.style.setProperty('--hanger-lift', `${lift.toFixed(1)}px`);
        slot.style.setProperty('--hanger-opacity', opacity.toFixed(2));
        if (dist < closestDist) {
          closestDist = dist;
          closestSlot = slot;
        }
      });

      slots.forEach((slot) => slot.classList.toggle('is-focused', slot === closestSlot));
    };

    const tickPhysics = () => {
      angVel += (-0.17 * angle) - (0.15 * angVel);
      angle += angVel;
      angle = Math.max(-11, Math.min(11, angle));

      slots.forEach((slot, idx) => {
        const wave = Math.sin(idx * 0.55) * 0.14;
        const tilt = angle * (1 - wave);
        slot.style.setProperty('--hanger-tilt', `${tilt.toFixed(2)}deg`);
      });

      updateSpotlight();

      if (Math.abs(angle) > 0.06 || Math.abs(angVel) > 0.06) {
        rafId = requestAnimationFrame(tickPhysics);
      } else {
        angle = 0;
        angVel = 0;
        rafId = null;
        slots.forEach((slot) => slot.style.setProperty('--hanger-tilt', '0deg'));
        rail.classList.remove('is-physics');
      }
    };

    rail.addEventListener('scroll', () => {
      const delta = rail.scrollLeft - lastScrollLeft;
      lastScrollLeft = rail.scrollLeft;
      angVel += Math.max(-3.6, Math.min(3.6, -delta * 0.12));
      rail.classList.add('is-physics');
      updateSpotlight();
      if (!rafId) rafId = requestAnimationFrame(tickPhysics);
    }, { passive: true });

    requestAnimationFrame(updateSpotlight);
  }

  // Pull-out drawer toggle
  container.querySelectorAll('[data-toggle-drawer]').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (!state.openDrawers) state.openDrawers = new Set(['pants', 'skirts']);
      const key = btn.dataset.toggleDrawer;
      const unit = container.querySelector(`.drawer-unit[data-drawer="${key}"]`);
      if (state.openDrawers.has(key)) {
        state.openDrawers.delete(key);
        unit?.classList.remove('is-open');
      } else {
        state.openDrawers.add(key);
        unit?.classList.add('is-open');
      }
    });
  });

  // Search & favorite filter
  const searchInput = container.querySelector('#closetSearchInput');
  if (searchInput) {
    searchInput.addEventListener('input', () => {
      state.closetSearch = searchInput.value;
      ctx.updateHeaderMeta?.();
      const pos = searchInput.selectionStart;
      renderClosetView(container, ctx);
      const next = container.querySelector('#closetSearchInput');
      if (next) {
        next.focus();
        next.setSelectionRange(pos, pos);
      }
    });
  }
  container.querySelector('#favOnlyBtn')?.addEventListener('click', () => {
    state.favOnly = !state.favOnly;
    ctx.updateHeaderMeta?.();
    renderClosetView(container, ctx);
  });

  // Open item detail compact
  container.querySelectorAll('[data-item-id]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const item = items.find((i) => i.id === btn.dataset.itemId);
      if (item) openItemDetailModal(item, ctx);
    });
  });
}

export function openItemDetailModal(item, ctx) {
  let confirmDelete = false;

  ctx.openModal({
    title: item.name,
    render(bodyEl, close) {
      const draw = () => {
        bodyEl.innerHTML = `
          <div class="boutique-showcase" id="boutiqueShowcase" role="button" tabindex="0" aria-label="Twirl preview">
            <span class="showcase-halo" aria-hidden="true"></span>
            <svg class="sc-spark sc-spark-1" viewBox="0 0 24 24" aria-hidden="true"><use href="#icon-sparkle"/></svg>
            <svg class="sc-spark sc-spark-2" viewBox="0 0 24 24" aria-hidden="true"><use href="#icon-sparkle"/></svg>
            <svg class="sc-spark sc-spark-3" viewBox="0 0 24 24" aria-hidden="true"><use href="#icon-sparkle"/></svg>
            <img class="showcase-garment" src="${esc(item.image)}" alt="${esc(item.name)}">
            <span class="showcase-pedestal" aria-hidden="true"></span>
          </div>
          <div class="detail-meta-row">
            <span class="tag-pill">${esc(item.category)}</span>
            ${(item.colors || []).map((c) => `<span class="tag-pill">${esc(c)}</span>`).join('')}
            ${(item.seasons || []).map((s) => `<span class="tag-pill">${esc(s)}</span>`).join('')}
            ${(item.vibes || []).map((v) => `<span class="tag-pill">${esc(v)}</span>`).join('')}
            ${item.isSample ? '<span class="tag-pill" style="background:var(--rose-soft);color:var(--rose);">sample</span>' : ''}
          </div>
          ${item.notes ? `<p style="margin:0 0 10px;font-size:13px;color:var(--ink-2);font-style:italic;">“${esc(item.notes)}”</p>` : ''}
          <p style="margin:0;font-size:11.5px;color:var(--ink-3);">
            Worn ${item.wearCount || 0} time${(item.wearCount || 0) === 1 ? '' : 's'}${item.lastWorn ? ` · Last worn ${esc(item.lastWorn)}` : ''}
          </p>

          <button class="btn-primary btn-full" id="detailOutfitBtn" style="margin-top:14px;" type="button">
            <svg viewBox="0 0 24 24"><use href="#icon-zone-hanging"/></svg>
            Add to Outfit
          </button>
          <div class="detail-actions">
            <button class="btn-secondary" id="detailFavBtn" type="button">
              <svg id="detailFavIcon" viewBox="0 0 24 24"><use href="#${item.favorite ? 'icon-heart-fill' : 'icon-heart'}"/></svg>
              ${item.favorite ? 'Favorited' : 'Favorite'}
            </button>
            <button class="btn-secondary" id="detailEditBtn" type="button">Edit Details</button>
          </div>
          <div style="margin-top:12px;text-align:center;">
            ${confirmDelete
              ? `<div style="display:flex;gap:8px;justify-content:center;">
                  <button class="btn-danger" id="detailConfirmDelBtn" type="button">Yes, remove piece</button>
                  <button class="btn-ghost" id="detailCancelDelBtn" type="button">Keep</button>
                </div>`
              : `<button class="btn-ghost" id="detailDelBtn" type="button" style="color:var(--ink-3);font-size:12px;">Remove from closet</button>`
            }
          </div>
        `;

        const showcaseEl = bodyEl.querySelector('#boutiqueShowcase');
        showcaseEl?.addEventListener('click', () => {
          showcaseEl.classList.remove('is-twirling');
          void showcaseEl.offsetWidth;
          showcaseEl.classList.add('is-twirling');
          ctx.burstSparkles();
          setTimeout(() => showcaseEl.classList.remove('is-twirling'), 580);
        });

        bodyEl.querySelector('#detailOutfitBtn').addEventListener('click', () => {
          close();
          ctx.addPieceToOutfit(item.id);
        });
        bodyEl.querySelector('#detailFavBtn').addEventListener('click', async () => {
          item.favorite = !item.favorite;
          await ctx.saveClosetItem(item);
          if (item.favorite) ctx.burstSparkles();
          draw();
          if (item.favorite) {
            bodyEl.querySelector('#detailFavIcon')?.classList.add('heart-pop');
          }
        });
        bodyEl.querySelector('#detailEditBtn').addEventListener('click', () => {
          close();
          ctx.openAddModal(item);
        });
        bodyEl.querySelector('#detailDelBtn')?.addEventListener('click', () => {
          confirmDelete = true;
          draw();
        });
        bodyEl.querySelector('#detailCancelDelBtn')?.addEventListener('click', () => {
          confirmDelete = false;
          draw();
        });
        bodyEl.querySelector('#detailConfirmDelBtn')?.addEventListener('click', async () => {
          await ctx.removeClosetItem(item.id);
          close();
        });
      };
      draw();
    }
  });
}
