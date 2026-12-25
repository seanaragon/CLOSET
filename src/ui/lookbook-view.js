// Lookbook Gallery (with OOTD Log), Full Outfit Lookbook Viewer & Settings Sheet (Theme Customizer, Gemini Key, Backup, Update Check)

import { deleteDiaryEntry, formatBackupAge, getBackupMeta, getLocalDateKey, getPrefs, importBackup, saveDiaryEntry, setPrefs } from '../db.js';
import { getGeminiKey, getGeminiModels, setGeminiKey, setGeminiModels, testGeminiKey } from '../gemini.js';
import { exportOutfitCard } from '../share-card.js';
import { getTheme, saveTheme, THEME_PRESETS } from '../theme.js';
import { openDiaryEntryModal, renderCalendarView } from './calendar-view.js';
import { openItemDetailModal } from './closet-view.js';
import { renderPackingView } from './packing-view.js';

function esc(str = '') {
  return String(str).replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[c]));
}

function formatShortDate(key) {
  const [y, m, d] = String(key || '').split('-').map((n) => parseInt(n, 10));
  if (!y || !m || !d) return key || '';
  return new Date(y, m - 1, d).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

function getOffsetDateKey(daysAhead = 1) {
  const d = new Date();
  d.setDate(d.getDate() + daysAhead);
  return getLocalDateKey(d);
}

function getNextWeekdayKey(targetDow) {
  const d = new Date();
  const diff = (targetDow - d.getDay() + 7) % 7 || 7;
  d.setDate(d.getDate() + diff);
  return getLocalDateKey(d);
}

export function openPlanLookModal(look, ctx) {
  let dateVal = look.pendingDate || getOffsetDateKey(1);
  const tomorrowKey = getOffsetDateKey(1);
  const satKey = getNextWeekdayKey(6);
  const monKey = getNextWeekdayKey(1);

  ctx.openModal({
    title: 'Plan Outfit',
    render(bodyEl, close) {
      const draw = () => {
        bodyEl.innerHTML = `
          <p style="margin:0 0 12px;font-size:12.5px;color:var(--ink-2);">
            Mark <strong>${esc(look.name)}</strong> as <strong>Pending</strong> for a specific day. It will appear on your Calendar with a blue dot.
          </p>

          <div class="form-group">
            <span class="field-label">Quick Pick</span>
            <div class="pill-wrap">
              <button class="chip ${dateVal === tomorrowKey ? 'active' : ''}" data-plan-preset="${tomorrowKey}" type="button">Tomorrow</button>
              <button class="chip ${dateVal === satKey ? 'active' : ''}" data-plan-preset="${satKey}" type="button">This Weekend</button>
              <button class="chip ${dateVal === monKey ? 'active' : ''}" data-plan-preset="${monKey}" type="button">Next Monday</button>
            </div>
          </div>

          <div class="form-group">
            <label class="field-label" for="planDateInput">Date</label>
            <input class="text-input" id="planDateInput" type="date" value="${esc(dateVal)}">
          </div>

          <button class="btn-primary btn-full" id="confirmPlanBtn" type="button" style="background:linear-gradient(135deg,#6FA7E6 0%,#4E8FD8 100%);">
            ${look.pendingDate ? 'Update Pending Date' : 'Mark Pending'}
          </button>

          ${look.pendingDate ? `
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:8px;">
              <button class="btn-secondary btn-sm" id="planMarkWornBtn" type="button">Mark as Worn</button>
              <button class="btn-ghost btn-sm" id="planClearBtn" type="button" style="color:var(--ink-3);">Remove Pending</button>
            </div>
          ` : ''}
        `;

        bodyEl.querySelectorAll('[data-plan-preset]').forEach((b) => {
          b.addEventListener('click', () => {
            dateVal = b.dataset.planPreset;
            draw();
          });
        });
        bodyEl.querySelector('#planDateInput')?.addEventListener('change', (e) => {
          dateVal = e.target.value;
          draw();
        });
        bodyEl.querySelector('#confirmPlanBtn')?.addEventListener('click', async () => {
          if (!dateVal) {
            ctx.toast('Please pick a date.');
            return;
          }
          await ctx.planLook(look, dateVal);
          ctx.burstSparkles();
          close();
        });
        bodyEl.querySelector('#planMarkWornBtn')?.addEventListener('click', async () => {
          await ctx.markDayWorn(look.pendingDate);
          close();
        });
        bodyEl.querySelector('#planClearBtn')?.addEventListener('click', async () => {
          await ctx.unplanLook(look);
          close();
        });
      };
      draw();
    }
  });
}

export function renderLookbookView(container, ctx) {
  const { state } = ctx;
  if (!state.looksSubTab) state.looksSubTab = 'looks';

  const itemsById = new Map((state.items || []).map((i) => [i.id, i]));
  const outfits = state.outfits || [];
  const ootd = state.ootd || [];
  const lastWornByLookId = new Map();
  for (const e of ootd) {
    if (e.status === 'pending' || !e.outfitId || !e.date) continue;
    const prev = lastWornByLookId.get(e.outfitId);
    if (!prev || String(e.date).localeCompare(String(prev)) > 0) {
      lastWornByLookId.set(e.outfitId, e.date);
    }
  }

  const filterOcc = state.lookFilter || 'all';
  const baseFiltered = filterOcc === 'all'
    ? outfits
    : filterOcc === 'pending'
      ? outfits.filter((o) => !!o.pendingDate)
      : outfits.filter((o) => o.occasion === filterOcc);

  const lookRank = (l) => (l.pendingDate ? 0 : lastWornByLookId.has(l.id) ? 1 : 2);
  const filtered = [...baseFiltered].sort((a, b) => {
    const ra = lookRank(a);
    const rb = lookRank(b);
    if (ra !== rb) return ra - rb;
    if (ra === 0) return String(a.pendingDate).localeCompare(String(b.pendingDate));
    if (ra === 1) return String(lastWornByLookId.get(b.id)).localeCompare(String(lastWornByLookId.get(a.id)));
    return (b.createdAt || 0) - (a.createdAt || 0);
  });

  const diaryStripEntries = [...ootd].sort((a, b) => {
    const pa = a.status === 'pending' ? 0 : 1;
    const pb = b.status === 'pending' ? 0 : 1;
    if (pa !== pb) return pa - pb;
    if (pa === 0) return String(a.date || '').localeCompare(String(b.date || ''));
    return String(b.date || '').localeCompare(String(a.date || ''));
  });

  container.innerHTML = `
    <div class="seg-tabs seg-tabs-3" style="margin-bottom:12px;">
      <button class="seg-tab ${state.looksSubTab === 'looks' ? 'active' : ''}" data-looks-sub="looks" type="button">Looks</button>
      <button class="seg-tab ${state.looksSubTab === 'calendar' ? 'active' : ''}" data-looks-sub="calendar" type="button">Calendar</button>
      <button class="seg-tab ${state.looksSubTab === 'packing' ? 'active' : ''}" data-looks-sub="packing" type="button">Packing</button>
    </div>
    <div id="looksSubContainer"></div>
  `;

  container.querySelectorAll('[data-looks-sub]').forEach((b) => {
    b.addEventListener('click', () => {
      state.looksSubTab = b.dataset.looksSub;
      renderLookbookView(container, ctx);
    });
  });

  const subEl = container.querySelector('#looksSubContainer');
  if (state.looksSubTab === 'calendar') {
    renderCalendarView(subEl, ctx);
    return;
  }
  if (state.looksSubTab === 'packing') {
    renderPackingView(subEl, ctx);
    return;
  }

  subEl.innerHTML = `
    <div style="display:flex;align-items:baseline;justify-content:space-between;margin-bottom:4px;">
      <h2 class="section-heading">My Lookbook</h2>
      <span style="font-size:11.5px;color:var(--ink-3);">${outfits.length} saved</span>
    </div>

    ${ootd.length ? `
      <div class="field-label" style="margin-top:6px;">Recent Diary</div>
      <div class="ootd-strip">
        ${diaryStripEntries.slice(0, 7).map((entry) => `
          <button class="ootd-chip" data-jump-date="${esc(entry.date)}" type="button" style="text-align:left;">
            <strong style="display:flex;align-items:center;gap:5px;">
              <span class="pending-dot ${entry.status === 'pending' ? '' : 'is-worn-dot'}"></span>
              ${esc(entry.date)}
            </strong>
            <span>${esc(entry.outfitName || entry.mood || (entry.status === 'pending' ? 'Pending' : 'Entry'))}</span>
          </button>
        `).join('')}
      </div>
    ` : ''}

    <div class="pill-row" style="margin-bottom:10px;">
      ${['all', 'pending', 'cafe', 'date', 'casual', 'dressy', 'office', 'cozy'].map((o) => `
        <button class="chip ${filterOcc === o ? 'active' : ''}" data-lfilter="${o}" type="button" style="text-transform:capitalize;">
          ${o === 'all' ? 'All Looks' : o === 'pending' ? `Pending` : o}
        </button>
      `).join('')}
    </div>

    ${filtered.length
      ? `<div class="lookbook-grid">
          ${filtered.map((look) => {
            const lookItems = (look.itemIds || []).map((id) => itemsById.get(id)).filter(Boolean);
            return `
              <div class="look-card">
                <div class="look-card-head">
                  <button class="look-del-btn" data-del-look="${esc(look.id)}" type="button" title="Delete look" aria-label="Delete ${esc(look.name)}">✕</button>
                  <button class="look-head-info" data-view-look="${esc(look.id)}" type="button" aria-label="View ${esc(look.name)}">
                    <h3 class="look-name">${esc(look.name)}</h3>
                    <div class="look-occasion" style="text-transform:capitalize;">${esc(look.occasion || 'saved')} · ${lookItems.length} pieces</div>
                  </button>
                  ${look.pendingDate
                    ? `<span class="pending-badge" style="margin:0;flex-shrink:0;"><span class="pending-dot"></span>${esc(formatShortDate(look.pendingDate))}</span>`
                    : lastWornByLookId.has(look.id)
                      ? `<span class="worn-badge" style="margin:0;flex-shrink:0;"><span class="pending-dot is-worn-dot"></span>${esc(formatShortDate(lastWornByLookId.get(look.id)))}</span>`
                      : ''}
                </div>
                <button class="look-collage" data-view-look="${esc(look.id)}" type="button" aria-label="View ${esc(look.name)}">
                  ${lookItems.slice(0, 5).map((it) => `<img src="${esc(it.image)}" alt="${esc(it.name)}">`).join('')}
                </button>
                <div class="look-actions">
                  <button class="btn-primary btn-sm" data-wore="${esc(look.id)}" type="button" style="flex:1;white-space:nowrap;padding:8px 12px;font-size:12px;">Wore Today</button>
                  <button class="btn-secondary btn-sm look-plan-pill ${look.pendingDate ? 'is-active' : ''}" data-plan-look="${esc(look.id)}" type="button" style="white-space:nowrap;padding:8px 11px;font-size:12px;">
                    <svg viewBox="0 0 24 24"><use href="#icon-calendar"/></svg>
                    ${look.pendingDate ? 'Pending' : 'Plan'}
                  </button>
                  <button class="share-icon-btn" data-share-look="${esc(look.id)}" type="button" title="Share Outfit Card" aria-label="Share Outfit Card">
                    <svg viewBox="0 0 24 24"><use href="#icon-share"/></svg>
                  </button>
                  <button class="btn-secondary btn-sm" data-open-look="${esc(look.id)}" type="button" style="white-space:nowrap;padding:8px 12px;font-size:12px;">Edit</button>
                </div>
              </div>
            `;
          }).join('')}
        </div>`
      : `<div class="scallop-card empty-closet">
          <div class="empty-icon-bubble">
            <svg viewBox="0 0 24 24"><use href="#icon-heart"/></svg>
          </div>
          <h3 class="section-heading">${filterOcc === 'pending' ? 'No Pending Looks' : 'No Saved Looks Yet'}</h3>
          <p class="section-sub">${filterOcc === 'pending' ? 'Tap the calendar icon on any saved look to plan it for an upcoming day.' : 'Compose an outfit in the Outfits tab or use Help Me Generate.'}</p>
        </div>`
    }
  `;

  subEl.querySelectorAll('[data-jump-date]').forEach((b) => {
    b.addEventListener('click', () => {
      const dateStr = b.dataset.jumpDate;
      const [y, m] = dateStr.split('-').map((n) => parseInt(n, 10));
      state.calYear = y;
      state.calMonth = m - 1;
      state.calSelectedDate = dateStr;
      state.looksSubTab = 'calendar';
      renderLookbookView(container, ctx);
    });
  });

  subEl.querySelectorAll('[data-lfilter]').forEach((b) => {
    b.addEventListener('click', () => {
      state.lookFilter = b.dataset.lfilter;
      renderLookbookView(container, ctx);
    });
  });

  subEl.querySelectorAll('[data-view-look]').forEach((b) => {
    b.addEventListener('click', () => {
      const look = outfits.find((o) => o.id === b.dataset.viewLook);
      if (look) openLookViewerModal(look, ctx);
    });
  });

  subEl.querySelectorAll('[data-wore]').forEach((b) => {
    b.addEventListener('click', async () => {
      const look = outfits.find((o) => o.id === b.dataset.wore);
      if (!look) return;
      await ctx.logLookToday(look);
      ctx.burstSparkles();
    });
  });

  subEl.querySelectorAll('[data-plan-look]').forEach((b) => {
    b.addEventListener('click', () => {
      const look = outfits.find((o) => o.id === b.dataset.planLook);
      if (look) openPlanLookModal(look, ctx);
    });
  });

  subEl.querySelectorAll('[data-share-look]').forEach((b) => {
    b.addEventListener('click', async () => {
      const look = outfits.find((o) => o.id === b.dataset.shareLook);
      if (!look) return;
      const lookItems = (look.itemIds || []).map((id) => itemsById.get(id)).filter(Boolean);
      try {
        const mode = await exportOutfitCard({ name: look.name, occasion: look.occasion, items: lookItems });
        if (mode === 'downloaded') ctx.toast('Outfit card saved');
        else if (mode === 'shared') ctx.toast('Shared outfit card');
      } catch (err) {
        ctx.toast(err.message || 'Could not export outfit card.');
      }
    });
  });

  subEl.querySelectorAll('[data-open-look]').forEach((b) => {
    b.addEventListener('click', () => {
      const look = outfits.find((o) => o.id === b.dataset.openLook);
      if (!look) return;
      ctx.loadItemsIntoBuilder(look.itemIds || [], look.canvasLayout || null);
    });
  });

  subEl.querySelectorAll('[data-del-look]').forEach((b) => {
    b.addEventListener('click', async () => {
      const look = outfits.find((o) => o.id === b.dataset.delLook);
      if (!look) return;
      if (b.dataset.confirm === '1') {
        await ctx.removeLook(look.id);
      } else {
        b.dataset.confirm = '1';
        b.textContent = 'Delete?';
        b.style.color = '#B84266';
        setTimeout(() => {
          if (b.isConnected) {
            b.dataset.confirm = '';
            b.textContent = '✕';
            b.style.color = 'var(--ink-3)';
          }
        }, 3000);
      }
    });
  });
}

// ==========================================================================
// Full Editorial Outfit Viewer (Head-to-Toe or Exact Canvas Collage)
// ==========================================================================
export function openLookViewerModal(look, ctx, { previewOnly = false, onRequestSave = null } = {}) {
  const byId = new Map((ctx.state.items || []).map((i) => [i.id, i]));
  const lookItems = (look.itemIds || []).map((id) => byId.get(id)).filter(Boolean);

  const jackets = lookItems.filter((i) => i.category === 'jackets');
  const dresses = lookItems.filter((i) => i.category === 'dresses');
  const tops = lookItems.filter((i) => i.category === 'tops');
  const bottoms = lookItems.filter((i) => ['pants', 'shorts', 'skirts'].includes(i.category));
  const shoes = lookItems.filter((i) => i.category === 'shoes');
  const accessories = lookItems.filter((i) => i.category === 'accessories');

  const dateLabel = look.createdAt
    ? new Date(look.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
    : 'Preview';

  const hasCanvas = Array.isArray(look.canvasLayout) && look.canvasLayout.length > 0;

  let stageHtml = '';
  if (hasCanvas) {
    stageHtml = `
      <div class="viewer-canvas-mirror">
        ${look.canvasLayout.map((p) => {
          const it = byId.get(p.itemId);
          if (!it) return '';
          return `
            <button class="viewer-canvas-item" data-viewer-item="${esc(it.id)}" type="button"
              style="transform:translate(${Math.round(p.x * 0.88)}px, ${Math.round(p.y * 0.86)}px) rotate(${p.rot || 0}deg) scale(${p.scale || 1}); z-index:${p.z || 1};">
              <img src="${esc(it.image)}" alt="${esc(it.name)}">
            </button>
          `;
        }).join('')}
      </div>
    `;
  } else {
    const topTier = [
      ...jackets.map((it) => `<button class="viewer-piece-btn viewer-piece-outer" data-viewer-item="${esc(it.id)}" type="button"><img src="${esc(it.image)}" alt="${esc(it.name)}"></button>`),
      ...(dresses.length
        ? dresses.map((it) => `<button class="viewer-piece-btn viewer-piece-dress" data-viewer-item="${esc(it.id)}" type="button"><img src="${esc(it.image)}" alt="${esc(it.name)}"></button>`)
        : tops.map((it) => `<button class="viewer-piece-btn viewer-piece-top" data-viewer-item="${esc(it.id)}" type="button"><img src="${esc(it.image)}" alt="${esc(it.name)}"></button>`))
    ].join('');

    const midTier = !dresses.length && bottoms.length
      ? bottoms.map((it) => `<button class="viewer-piece-btn viewer-piece-bottom" data-viewer-item="${esc(it.id)}" type="button"><img src="${esc(it.image)}" alt="${esc(it.name)}"></button>`).join('')
      : '';

    const bottomTier = [
      ...shoes.map((it) => `<button class="viewer-piece-btn viewer-piece-shoe" data-viewer-item="${esc(it.id)}" type="button"><img src="${esc(it.image)}" alt="${esc(it.name)}"></button>`),
      ...accessories.map((it) => `<button class="viewer-piece-btn viewer-piece-acc" data-viewer-item="${esc(it.id)}" type="button"><img src="${esc(it.image)}" alt="${esc(it.name)}"></button>`)
    ].join('');

    stageHtml = `
      ${topTier ? `<div class="viewer-tier">${topTier}</div>` : ''}
      ${midTier ? `<div class="viewer-tier">${midTier}</div>` : ''}
      ${bottomTier ? `<div class="viewer-tier">${bottomTier}</div>` : ''}
    `;
  }

  let confirmDel = false;

  ctx.openModal({
    title: look.name || 'Outfit View',
    render(bodyEl, close) {
      const draw = () => {
        bodyEl.innerHTML = `
          <div class="outfit-viewer-stage">
            ${lookItems.length ? stageHtml : `<div style="color:var(--ink-3);font-size:13px;">No pieces selected yet.</div>`}
          </div>

          <div class="detail-meta-row" style="margin-top:0;">
            ${look.occasion ? `<span class="tag-pill">${esc(look.occasion)}</span>` : ''}
            <span class="tag-pill">${lookItems.length} piece${lookItems.length === 1 ? '' : 's'}</span>
            <span class="tag-pill">${esc(dateLabel)}</span>
            ${look.pendingDate ? `<span class="tag-pill is-pending-pill"><span class="pending-dot"></span>Pending · ${esc(formatShortDate(look.pendingDate))}</span>` : ''}
          </div>

          ${lookItems.length ? `
            <div class="field-label">Pieces in this look</div>
            <div class="rec-pieces-strip" style="margin-bottom:14px;">
              ${lookItems.map((it) => `
                <button class="rec-piece-tile" data-viewer-item="${esc(it.id)}" type="button">
                  <img src="${esc(it.image)}" alt="${esc(it.name)}">
                  <div style="font-size:10px;color:var(--ink-3);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${esc(it.name)}</div>
                </button>
              `).join('')}
            </div>
          ` : ''}

          ${previewOnly
            ? `<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
                <button class="btn-secondary" id="viewerShareBtn" type="button">
                  <svg viewBox="0 0 24 24"><use href="#icon-share"/></svg>
                  Share Card
                </button>
                <button class="btn-primary" id="viewerSaveBtn" type="button">Save Look</button>
              </div>`
            : `<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:8px;">
                <button class="btn-primary" id="viewerWoreBtn" type="button">Wore Today</button>
                <button class="btn-secondary ${look.pendingDate ? 'is-pending-pill' : ''}" id="viewerPlanBtn" type="button">
                  <svg viewBox="0 0 24 24"><use href="#icon-calendar"/></svg>
                  ${look.pendingDate ? `Pending · ${esc(formatShortDate(look.pendingDate))}` : 'Pending'}
                </button>
              </div>
              <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:8px;">
                <button class="btn-secondary" id="viewerDiaryBtn" type="button">
                  <svg viewBox="0 0 24 24"><use href="#icon-camera"/></svg>
                  Log in Diary
                </button>
                <button class="btn-secondary" id="viewerShareBtn" type="button">
                  <svg viewBox="0 0 24 24"><use href="#icon-share"/></svg>
                  Share Card
                </button>
              </div>
              <button class="btn-secondary btn-full" id="viewerEditBtn" type="button">Edit in Outfits</button>
              <div style="text-align:center;margin-top:12px;">
                ${confirmDel
                  ? `<div style="display:flex;gap:8px;justify-content:center;">
                      <button class="btn-danger" id="viewerConfirmDelBtn" type="button">Yes, delete look</button>
                      <button class="btn-ghost" id="viewerCancelDelBtn" type="button">Keep</button>
                    </div>`
                  : `<button class="btn-ghost" id="viewerDelBtn" type="button" style="color:var(--ink-3);font-size:12px;">Delete look</button>`
                }
              </div>`
          }
        `;

        bodyEl.querySelectorAll('[data-viewer-item]').forEach((b) => {
          b.addEventListener('click', () => {
            const it = byId.get(b.dataset.viewerItem);
            if (!it) return;
            close();
            openItemDetailModal(it, ctx);
          });
        });

        bodyEl.querySelector('#viewerShareBtn')?.addEventListener('click', async () => {
          try {
            const mode = await exportOutfitCard({ name: look.name, occasion: look.occasion, items: lookItems });
            if (mode === 'downloaded') ctx.toast('Outfit card saved');
            else if (mode === 'shared') ctx.toast('Shared outfit card');
          } catch (err) {
            ctx.toast(err.message || 'Could not export outfit card.');
          }
        });

        bodyEl.querySelector('#viewerSaveBtn')?.addEventListener('click', () => {
          close();
          if (onRequestSave) onRequestSave();
        });

        bodyEl.querySelector('#viewerWoreBtn')?.addEventListener('click', async () => {
          await ctx.logLookToday(look);
          ctx.burstSparkles();
          close();
        });

        bodyEl.querySelector('#viewerPlanBtn')?.addEventListener('click', () => {
          close();
          openPlanLookModal(look, ctx);
        });

        bodyEl.querySelector('#viewerDiaryBtn')?.addEventListener('click', () => {
          close();
          openDiaryEntryModal(getLocalDateKey(), ctx, {
            outfitId: look.id,
            outfitName: look.name,
            itemIds: look.itemIds || []
          });
        });

        bodyEl.querySelector('#viewerEditBtn')?.addEventListener('click', () => {
          close();
          ctx.loadItemsIntoBuilder(look.itemIds || [], look.canvasLayout || null);
        });

        bodyEl.querySelector('#viewerDelBtn')?.addEventListener('click', () => {
          confirmDel = true;
          draw();
        });
        bodyEl.querySelector('#viewerCancelDelBtn')?.addEventListener('click', () => {
          confirmDel = false;
          draw();
        });
        bodyEl.querySelector('#viewerConfirmDelBtn')?.addEventListener('click', async () => {
          await ctx.removeLook(look.id);
          close();
        });
      };

      draw();
    }
  });
}

// ==========================================================================
// Settings Sheet (with Appearance & Theme Customizer)
// ==========================================================================
export function openSettingsModal(ctx) {
  ctx.openModal({
    title: 'Settings',
    render(bodyEl, close) {
      let keyVal = getGeminiKey();
      const models = getGeminiModels();
      let imageModel = models.imageModel;
      let textModel = models.textModel;
      let prefs = getPrefs();
      let theme = getTheme();
      let testStatus = '';
      let testError = false;

      const draw = () => {
        const hasSamples = (ctx.state.items || []).some((i) => i.isSample);
        const currentAccent = theme.customAccent
          || THEME_PRESETS.find((p) => p.id === theme.presetId)?.accent
          || '#B08264';

        bodyEl.innerHTML = `
          <div class="settings-card">
            <h3>Appearance &amp; Theme</h3>
            <p class="settings-note">Personalize your closet palette, doors, and accents — changes apply instantly.</p>
            <div class="theme-presets-grid">
              ${THEME_PRESETS.map((p) => {
                const isActive = theme.presetId === p.id && !theme.customAccent;
                return `
                  <button class="theme-swatch-card ${isActive ? 'active' : ''}" data-preset="${p.id}" type="button">
                    <span class="theme-swatch-orb" style="background:${p.swatchBg};">
                      <span class="theme-swatch-accent" style="background:${p.accent};"></span>
                    </span>
                    <span>${esc(p.name)}</span>
                  </button>
                `;
              }).join('')}
            </div>

            <div class="theme-custom-row">
              <div class="weather-seg" role="group" aria-label="Theme mode">
                <button class="chip ${theme.mode === 'light' ? 'active' : ''}" data-tmode="light" type="button" style="padding:5px 10px;font-size:11px;">Light</button>
                <button class="chip ${theme.mode === 'dark' ? 'active' : ''}" data-tmode="dark" type="button" style="padding:5px 10px;font-size:11px;">Dark</button>
              </div>
              <label class="color-picker-pill" title="Pick custom accent color">
                <input type="color" id="customAccentInput" value="${esc(currentAccent)}">
                <span>Accent</span>
              </label>
              <button class="btn-ghost btn-sm" id="resetThemeBtn" type="button" style="padding:4px 8px;font-size:11.5px;">Reset</button>
            </div>
          </div>

          <div class="settings-card">
            <h3>Gemini API Key (Optional)</h3>
            <p class="settings-note">
              Saved <strong>only on this device</strong> — never uploaded to GitHub. Leave blank to keep using the free Copy-Prompt workflow with your regular Gemini app.
            </p>
            <form class="form-group" onsubmit="return false;">
              <label class="field-label" for="geminiKeyInput">Google AI Studio Key</label>
              <input class="text-input" id="geminiKeyInput" type="password" autocomplete="off" placeholder="AIza..." value="${esc(keyVal)}">
            </form>
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:10px;">
              <div>
                <label class="field-label" for="imgModelInput">Image Model</label>
                <input class="text-input" id="imgModelInput" type="text" value="${esc(imageModel)}" style="font-size:11.5px;padding:8px 10px;">
              </div>
              <div>
                <label class="field-label" for="txtModelInput">Stylist Model</label>
                <input class="text-input" id="txtModelInput" type="text" value="${esc(textModel)}" style="font-size:11.5px;padding:8px 10px;">
              </div>
            </div>
            ${testStatus ? `<div class="status-note ${testError ? 'is-error' : ''}">${esc(testStatus)}</div>` : ''}
            <div class="settings-btn-row">
              <button class="btn-primary btn-sm" id="saveGeminiBtn" type="button">Save Key</button>
              <button class="btn-secondary btn-sm" id="testGeminiBtn" type="button">Test Key</button>
              ${keyVal ? `<button class="btn-ghost btn-sm" id="clearGeminiBtn" type="button">Remove</button>` : ''}
            </div>
          </div>

          <div class="settings-card">
            <h3>Closet Experience</h3>
            <div class="toggle-row">
              <div>
                <div style="font-weight:700;font-size:13px;">Closet Doors on Launch</div>
                <div style="font-size:11.5px;color:var(--ink-3);">Open the double doors every time</div>
              </div>
              <button class="switch ${prefs.showDoorsOnLaunch ? 'active' : ''}" id="toggleDoors" type="button" aria-label="Toggle closet doors"></button>
            </div>
            <div class="toggle-row">
              <div>
                <div style="font-weight:700;font-size:13px;">Sparkle Celebrations</div>
                <div style="font-size:11.5px;color:var(--ink-3);">Subtle sparkles when opening &amp; saving</div>
              </div>
              <button class="switch ${prefs.sparklesEnabled ? 'active' : ''}" id="toggleSparkles" type="button" aria-label="Toggle sparkles"></button>
            </div>
            <div class="settings-btn-row" style="margin-top:10px;">
              <button class="btn-secondary btn-sm" id="loadSamplesBtn" type="button">Load Sample Wardrobe</button>
              ${hasSamples ? `<button class="btn-danger btn-sm" id="clearSamplesBtn" type="button">Clear Samples</button>` : ''}
            </div>
          </div>

          <div class="settings-card">
            <h3>Backup &amp; Restore</h3>
            <p class="settings-note">All clothes &amp; outfits live privately on this phone. Save a backup file anytime to protect your collection or move to a new iPhone.</p>
            <div style="font-size:12px;font-weight:600;color:var(--ink-2);margin-bottom:8px;">
              Last backup: <span style="color:var(--ink);">${esc(formatBackupAge(getBackupMeta().lastBackupAt))}</span>
            </div>
            <div class="field-label" style="margin-top:4px;">Remind me to back up</div>
            <div class="backup-freq-row">
              ${[
                { days: 3, label: '3 days' },
                { days: 7, label: '7 days' },
                { days: 14, label: '14 days' },
                { days: 0, label: 'Off' }
              ].map((opt) => `
                <button class="chip ${(prefs.backupReminderDays ?? 7) === opt.days ? 'active' : ''}" data-backup-days="${opt.days}" type="button" style="padding:5px 11px;font-size:11.5px;">${opt.label}</button>
              `).join('')}
            </div>
            <div class="settings-btn-row">
              <button class="btn-secondary btn-sm" id="exportBackupBtn" type="button">Export Backup (.json)</button>
              <label class="btn-secondary btn-sm" style="cursor:pointer;">
                Import Backup
                <input type="file" id="importBackupInput" accept="application/json,.json" style="display:none;">
              </label>
            </div>
          </div>

          <div class="settings-card">
            <h3>App Version &amp; Updates</h3>
            <p class="settings-note">Running <strong>v${esc(ctx.appVersion)}</strong> · Abuya's Closet.<br>Whenever a new version is pushed to GitHub, a pop-up invites you to update safely.</p>
            <div class="settings-btn-row">
              <button class="btn-primary btn-sm" id="checkUpdateBtn" type="button">Check for Updates</button>
              <button class="btn-secondary btn-sm" id="openInstallGuideBtn" type="button">Install App Guide</button>
            </div>
          </div>
        `;

        // Theme controls
        bodyEl.querySelectorAll('[data-preset]').forEach((btn) => {
          btn.addEventListener('click', () => {
            const p = THEME_PRESETS.find((x) => x.id === btn.dataset.preset);
            if (!p) return;
            theme = saveTheme({ presetId: p.id, customAccent: null, mode: p.mode });
            ctx.toast(`Theme: ${p.name}`);
            draw();
          });
        });

        bodyEl.querySelectorAll('[data-tmode]').forEach((btn) => {
          btn.addEventListener('click', () => {
            const mode = btn.dataset.tmode;
            theme = saveTheme({ presetId: 'custom', mode });
            draw();
          });
        });

        bodyEl.querySelector('#customAccentInput')?.addEventListener('input', (e) => {
          theme = saveTheme({ customAccent: e.target.value });
        });

        bodyEl.querySelector('#resetThemeBtn')?.addEventListener('click', () => {
          theme = saveTheme({ presetId: 'teddy', customAccent: null, mode: 'light' });
          ctx.toast('Theme reset to Teddy Latte');
          draw();
        });

        // Gemini controls
        bodyEl.querySelector('#geminiKeyInput').addEventListener('input', (e) => { keyVal = e.target.value; });
        bodyEl.querySelector('#imgModelInput').addEventListener('input', (e) => { imageModel = e.target.value; });
        bodyEl.querySelector('#txtModelInput').addEventListener('input', (e) => { textModel = e.target.value; });

        bodyEl.querySelector('#saveGeminiBtn').addEventListener('click', () => {
          setGeminiKey(keyVal);
          setGeminiModels({ imageModel, textModel });
          testError = false;
          testStatus = keyVal.trim() ? 'Key saved privately on this device.' : 'Key cleared.';
          ctx.toast(testStatus);
          draw();
        });

        bodyEl.querySelector('#clearGeminiBtn')?.addEventListener('click', () => {
          keyVal = '';
          setGeminiKey('');
          testError = false;
          testStatus = 'Gemini key removed from this device.';
          draw();
        });

        bodyEl.querySelector('#testGeminiBtn').addEventListener('click', async () => {
          testError = false;
          testStatus = 'Testing connection to Gemini…';
          draw();
          try {
            setGeminiModels({ imageModel, textModel });
            await testGeminiKey(keyVal);
            testStatus = 'Connected! Your Gemini key is ready.';
          } catch (err) {
            testError = true;
            testStatus = err.message || 'Connection test failed.';
          }
          draw();
        });

        bodyEl.querySelector('#toggleDoors').addEventListener('click', () => {
          prefs = setPrefs({ showDoorsOnLaunch: !prefs.showDoorsOnLaunch });
          draw();
        });
        bodyEl.querySelector('#toggleSparkles').addEventListener('click', () => {
          prefs = setPrefs({ sparklesEnabled: !prefs.sparklesEnabled });
          draw();
        });

        bodyEl.querySelector('#loadSamplesBtn').addEventListener('click', async () => {
          await ctx.loadSamples();
          draw();
        });
        bodyEl.querySelector('#clearSamplesBtn')?.addEventListener('click', async () => {
          await ctx.clearSamples();
          draw();
        });

        bodyEl.querySelectorAll('[data-backup-days]').forEach((btn) => {
          btn.addEventListener('click', () => {
            const days = Number(btn.dataset.backupDays);
            prefs = setPrefs({ backupReminderDays: days });
            ctx.toast(days > 0 ? `Backup reminder: every ${days} days` : 'Backup reminders turned off');
            draw();
          });
        });

        bodyEl.querySelector('#exportBackupBtn').addEventListener('click', async () => {
          try {
            await ctx.downloadBackup();
            draw();
          } catch (err) {
            ctx.toast(err.message || 'Could not export backup.');
          }
        });

        bodyEl.querySelector('#importBackupInput').addEventListener('change', async (e) => {
          const file = e.target.files?.[0];
          if (!file) return;
          try {
            const text = await file.text();
            const parsed = JSON.parse(text);
            const res = await importBackup(parsed, 'merge');
            await ctx.refreshData();
            ctx.toast(`Restored ${res.items} pieces & ${res.outfits} looks`);
            close();
          } catch (err) {
            ctx.toast(err.message || 'Invalid backup file.');
          }
        });

        bodyEl.querySelector('#checkUpdateBtn').addEventListener('click', async () => {
          const found = await window.__closetUpdate.check(true);
          if (found) {
            close();
          } else {
            ctx.toast(`You’re on the latest version (v${ctx.appVersion})`);
          }
        });

        bodyEl.querySelector('#openInstallGuideBtn')?.addEventListener('click', () => {
          close();
          ctx.openInstallGuide();
        });
      };

      draw();
    }
  });
}
