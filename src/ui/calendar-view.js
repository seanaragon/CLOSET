// OOTD Calendar & Photo Diary View for Abuya's Closet
// Take/upload a daily outfit photo, attach a saved look or individual pieces, log mood & note.

import { getLocalDateKey } from '../db.js';
import { openItemDetailModal } from './closet-view.js';

const WEEKDAYS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
const MOODS = ['Happy', 'Cozy', 'Confident', 'Romantic', 'Chill', 'Busy'];

function esc(str = '') {
  return String(str).replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[c]));
}

function formatDateKey(y, m, d) {
  return `${y}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
}

function parseDateKey(key) {
  const [y, m, d] = String(key || '').split('-').map((n) => parseInt(n, 10));
  return new Date(y || 2026, (m || 1) - 1, d || 1);
}

function formatPrettyDate(key) {
  const d = parseDateKey(key);
  return d.toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' });
}

function compressDiaryPhoto(file, maxSize = 1080, quality = 0.84) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read photo.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Could not load photo.'));
      img.onload = () => {
        const iw = img.naturalWidth || img.width || 1;
        const ih = img.naturalHeight || img.height || 1;
        const scale = Math.min(1, maxSize / Math.max(iw, ih));
        const w = Math.max(1, Math.round(iw * scale));
        const h = Math.max(1, Math.round(ih * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        canvas.getContext('2d').drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

export function renderCalendarView(container, ctx) {
  const { state } = ctx;
  const todayKey = getLocalDateKey();
  const todayDate = new Date();
  if (state.calYear === undefined) state.calYear = todayDate.getFullYear();
  if (state.calMonth === undefined) state.calMonth = todayDate.getMonth();
  if (!state.calSelectedDate) state.calSelectedDate = todayKey;

  const year = state.calYear;
  const month = state.calMonth;
  const monthTitle = new Date(year, month, 1).toLocaleDateString('en-US', { month: 'long', year: 'numeric' });

  const entriesByDate = new Map((state.ootd || []).map((e) => [e.date, e]));
  const itemsById = new Map((state.items || []).map((i) => [i.id, i]));
  const outfitsById = new Map((state.outfits || []).map((o) => [o.id, o]));

  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const cells = [];
  for (let i = 0; i < firstDay; i++) {
    cells.push('<span class="cal-cell cal-empty" aria-hidden="true"></span>');
  }
  for (let d = 1; d <= daysInMonth; d++) {
    const key = formatDateKey(year, month, d);
    const entry = entriesByDate.get(key);
    const isToday = key === todayKey;
    const isSel = key === state.calSelectedDate;
    const hasPhoto = !!entry?.photo;
    const hasContent = !!(entry && (entry.outfitName || (entry.itemIds || []).length || entry.note || entry.mood));
    const isPending = entry?.status === 'pending';

    cells.push(`
      <button class="cal-cell ${isToday ? 'is-today' : ''} ${isSel ? 'is-selected' : ''} ${hasPhoto ? 'has-photo' : ''}" data-cal-day="${key}" type="button" aria-label="${formatPrettyDate(key)}">
        ${hasPhoto ? `<img class="cal-cell-thumb" src="${esc(entry.photo)}" alt="">` : ''}
        <span class="cal-cell-num">${d}</span>
        ${!hasPhoto && hasContent ? `<span class="cal-cell-dot ${isPending ? 'is-pending' : ''}"></span>` : ''}
      </button>
    `);
  }

  const selEntry = entriesByDate.get(state.calSelectedDate) || null;
  const selItems = selEntry ? (selEntry.itemIds || []).map((id) => itemsById.get(id)).filter(Boolean) : [];
  const linkedOutfit = selEntry?.outfitId ? outfitsById.get(selEntry.outfitId) : null;

  container.innerHTML = `
    <div class="cal-card">
      <div class="cal-header">
        <button class="cal-nav-btn" id="calPrevBtn" type="button" aria-label="Previous month">‹</button>
        <div class="cal-month-title">${esc(monthTitle)}</div>
        <div style="display:inline-flex;align-items:center;gap:6px;">
          <button class="cal-today-btn" id="calTodayBtn" type="button">Today</button>
          <button class="cal-nav-btn" id="calNextBtn" type="button" aria-label="Next month">›</button>
        </div>
      </div>

      <div class="cal-weekdays">
        ${WEEKDAYS.map((w) => `<span>${w}</span>`).join('')}
      </div>

      <div class="cal-grid">
        ${cells.join('')}
      </div>

      <div class="cal-legend">
        <span class="cal-legend-item"><span class="cal-legend-dot is-worn"></span>Worn</span>
        <span class="cal-legend-item"><span class="cal-legend-dot is-pending"></span>Pending</span>
      </div>
    </div>

    <div class="diary-card">
      <div class="diary-card-head">
        <div>
          <div class="diary-date">${esc(formatPrettyDate(state.calSelectedDate))}</div>
          <div style="display:flex;flex-wrap:wrap;gap:5px;align-items:center;">
            ${selEntry?.status === 'pending' ? `<span class="diary-pending-pill"><span class="pending-dot"></span>Pending</span>` : ''}
            ${selEntry?.mood ? `<span class="diary-mood-pill">${esc(selEntry.mood)}</span>` : ''}
          </div>
        </div>
        <button class="btn-primary btn-sm" id="diaryEditBtn" type="button">${selEntry ? 'Edit Diary' : 'Add Entry'}</button>
      </div>

      ${selEntry?.status === 'pending' ? `
        <button class="btn-secondary btn-full" id="diaryMarkWornBtn" type="button" style="margin-bottom:12px;">
          Mark as Worn
        </button>
      ` : ''}

      ${selEntry ? `
        ${selEntry.photo ? `
          <div class="diary-photo-hero">
            <img src="${esc(selEntry.photo)}" alt="OOTD photo for ${esc(state.calSelectedDate)}">
          </div>
        ` : ''}

        ${selEntry.outfitName || selItems.length ? `
          <div class="diary-section-row">
            <span class="field-label" style="margin:0;">${esc(selEntry.outfitName || 'Outfit')}</span>
            ${selItems.length ? `<button class="btn-ghost btn-sm" id="diaryViewOutfitBtn" type="button" style="padding:3px 8px;font-size:11.5px;color:var(--rose);">View Outfit</button>` : ''}
          </div>
          ${selItems.length ? `
            <div class="rec-pieces-strip" style="margin-bottom:10px;">
              ${selItems.map((it) => `
                <button class="rec-piece-tile" data-diary-item="${esc(it.id)}" type="button">
                  <img src="${esc(it.image)}" alt="${esc(it.name)}">
                  <div style="font-size:10px;color:var(--ink-3);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${esc(it.name)}</div>
                </button>
              `).join('')}
            </div>
          ` : ''}
        ` : ''}

        ${selEntry.note
          ? `<p class="diary-note-text">${esc(selEntry.note)}</p>`
          : (!selEntry.photo && !selItems.length ? `<p class="diary-empty-text">Tap Edit Diary to add a photo, outfit, or note.</p>` : '')
        }
      ` : `
        <div class="diary-empty">
          <p class="diary-empty-text">No diary entry yet for this day. Snap an OOTD photo and link your outfit.</p>
        </div>
      `}
    </div>
  `;

  container.querySelector('#calPrevBtn')?.addEventListener('click', () => {
    if (state.calMonth === 0) { state.calMonth = 11; state.calYear--; }
    else state.calMonth--;
    renderCalendarView(container, ctx);
  });
  container.querySelector('#calNextBtn')?.addEventListener('click', () => {
    if (state.calMonth === 11) { state.calMonth = 0; state.calYear++; }
    else state.calMonth++;
    renderCalendarView(container, ctx);
  });
  container.querySelector('#calTodayBtn')?.addEventListener('click', () => {
    const now = new Date();
    state.calYear = now.getFullYear();
    state.calMonth = now.getMonth();
    state.calSelectedDate = getLocalDateKey(now);
    renderCalendarView(container, ctx);
  });

  container.querySelectorAll('[data-cal-day]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.calSelectedDate = btn.dataset.calDay;
      renderCalendarView(container, ctx);
    });
  });

  container.querySelector('#diaryEditBtn')?.addEventListener('click', () => {
    openDiaryEntryModal(state.calSelectedDate, ctx);
  });

  container.querySelector('#diaryMarkWornBtn')?.addEventListener('click', async () => {
    await ctx.markDayWorn(state.calSelectedDate);
  });

  container.querySelector('#diaryViewOutfitBtn')?.addEventListener('click', () => {
    if (linkedOutfit) {
      ctx.openLookViewer(linkedOutfit);
    } else if (selItems.length) {
      ctx.openLookViewer(
        {
          name: selEntry.outfitName || formatPrettyDate(state.calSelectedDate),
          occasion: selEntry.mood || 'Diary Look',
          itemIds: selEntry.itemIds || [],
          createdAt: selEntry.loggedAt
        },
        { previewOnly: true }
      );
    }
  });

  container.querySelectorAll('[data-diary-item]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const it = itemsById.get(btn.dataset.diaryItem);
      if (it) openItemDetailModal(it, ctx);
    });
  });
}

export function openDiaryEntryModal(dateStr, ctx, prefill = null) {
  const existing = (ctx.state.ootd || []).find((e) => e.date === dateStr) || null;
  const items = ctx.state.items || [];
  const outfits = ctx.state.outfits || [];
  const itemsById = new Map(items.map((i) => [i.id, i]));

  let photo = prefill?.photo !== undefined ? prefill.photo : (existing?.photo || null);
  let status = prefill?.status || existing?.status || (dateStr > getLocalDateKey() ? 'pending' : 'worn');
  let outfitId = prefill?.outfitId !== undefined ? prefill.outfitId : (existing?.outfitId || null);
  let outfitName = prefill?.outfitName !== undefined ? prefill.outfitName : (existing?.outfitName || '');
  let selectedItemIds = new Set(prefill?.itemIds || existing?.itemIds || []);
  let mood = prefill?.mood !== undefined ? prefill.mood : (existing?.mood || '');
  let note = prefill?.note !== undefined ? prefill.note : (existing?.note || '');
  let confirmDel = false;
  let showPiecePicker = false;

  ctx.openModal({
    title: formatPrettyDate(dateStr),
    render(bodyEl, close) {
      const handleFile = async (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        try {
          photo = await compressDiaryPhoto(file);
          draw();
        } catch (err) {
          ctx.toast(err.message || 'Could not load photo.');
        }
      };

      const draw = () => {
        bodyEl.innerHTML = `
          <div class="seg-tabs" style="margin-bottom:12px;">
            <button class="seg-tab ${status === 'worn' ? 'active' : ''}" data-dstatus="worn" type="button">Worn</button>
            <button class="seg-tab ${status === 'pending' ? 'active' : ''}" data-dstatus="pending" type="button">Pending</button>
          </div>

          <div class="form-group">
            <span class="field-label">Outfit Photo</span>
            ${photo ? `
              <div class="diary-photo-preview">
                <img src="${esc(photo)}" alt="OOTD preview">
                <button class="diary-remove-photo" id="removeDiaryPhotoBtn" type="button" aria-label="Remove photo">✕</button>
              </div>
            ` : ''}
            <div class="diary-photo-actions">
              <label class="btn-secondary btn-sm" style="cursor:pointer;flex:1;">
                <svg viewBox="0 0 24 24"><use href="#icon-camera"/></svg>
                Take Photo
                <input type="file" id="diaryCamInput" accept="image/*" capture="environment" style="display:none;">
              </label>
              <label class="btn-secondary btn-sm" style="cursor:pointer;flex:1;">
                <svg viewBox="0 0 24 24"><use href="#icon-photo"/></svg>
                Choose Photo
                <input type="file" id="diaryLibInput" accept="image/*" style="display:none;">
              </label>
            </div>
          </div>

          <div class="form-group">
            <span class="field-label">Attach Outfit</span>
            ${outfits.length ? `
              <div class="diary-look-picker">
                ${outfits.map((look) => {
                  const firstImg = (look.itemIds || []).map((id) => itemsById.get(id)?.image).find(Boolean);
                  const active = outfitId === look.id;
                  return `
                    <button class="diary-look-chip ${active ? 'active' : ''}" data-link-look="${esc(look.id)}" type="button">
                      ${firstImg ? `<img src="${esc(firstImg)}" alt="">` : ''}
                      <span>${esc(look.name)}</span>
                    </button>
                  `;
                }).join('')}
              </div>
            ` : `<div style="font-size:12px;color:var(--ink-3);margin-bottom:6px;">No saved looks yet — pick individual pieces below.</div>`}

            <details class="details-drawer" style="margin-top:8px;margin-bottom:0;" ${showPiecePicker ? 'open' : ''}>
              <summary id="piecePickerSummary">
                <span>Pick individual pieces</span>
                <span class="details-summary-right" style="font-size:11.5px;color:var(--ink-3);">${selectedItemIds.size} selected</span>
              </summary>
              <div class="details-drawer-body">
                <div class="closet-grid">
                  ${items.map((it) => {
                    const picked = selectedItemIds.has(it.id);
                    return `
                      <button class="closet-mini-card ${picked ? 'diary-piece-picked' : ''}" data-toggle-piece="${esc(it.id)}" type="button">
                        <div class="garment-thumb"><img src="${esc(it.image)}" alt="${esc(it.name)}"></div>
                        <div class="garment-name">${esc(it.name)}</div>
                      </button>
                    `;
                  }).join('')}
                </div>
              </div>
            </details>
          </div>

          <div class="form-group">
            <span class="field-label">Mood</span>
            <div class="pill-wrap">
              ${MOODS.map((m) => `
                <button class="chip ${mood === m ? 'active' : ''}" data-mood="${m}" type="button">${m}</button>
              `).join('')}
            </div>
          </div>

          <div class="form-group">
            <label class="field-label" for="diaryNoteInput">Diary Note</label>
            <textarea class="textarea-input" id="diaryNoteInput" placeholder="Where did you go? How did the outfit feel?">${esc(note)}</textarea>
          </div>

          <button class="btn-primary btn-full" id="saveDiaryBtn" type="button">Save Entry</button>

          ${existing ? `
            <div style="text-align:center;margin-top:12px;">
              ${confirmDel
                ? `<div style="display:flex;gap:8px;justify-content:center;">
                    <button class="btn-danger" id="confirmDelDiaryBtn" type="button">Yes, delete entry</button>
                    <button class="btn-ghost" id="cancelDelDiaryBtn" type="button">Keep</button>
                  </div>`
                : `<button class="btn-ghost" id="delDiaryBtn" type="button" style="color:var(--ink-3);font-size:12px;">Delete entry</button>`
              }
            </div>
          ` : ''}
        `;

        bodyEl.querySelector('#diaryCamInput')?.addEventListener('change', handleFile);
        bodyEl.querySelector('#diaryLibInput')?.addEventListener('change', handleFile);
        bodyEl.querySelector('#removeDiaryPhotoBtn')?.addEventListener('click', () => {
          photo = null;
          draw();
        });

        bodyEl.querySelector('#piecePickerSummary')?.addEventListener('click', () => {
          showPiecePicker = !showPiecePicker;
        });

        bodyEl.querySelectorAll('[data-link-look]').forEach((btn) => {
          btn.addEventListener('click', () => {
            const look = outfits.find((o) => o.id === btn.dataset.linkLook);
            if (!look) return;
            if (outfitId === look.id) {
              outfitId = null;
              outfitName = '';
              selectedItemIds = new Set();
            } else {
              outfitId = look.id;
              outfitName = look.name;
              selectedItemIds = new Set(look.itemIds || []);
            }
            draw();
          });
        });

        bodyEl.querySelectorAll('[data-toggle-piece]').forEach((btn) => {
          btn.addEventListener('click', () => {
            const id = btn.dataset.togglePiece;
            if (selectedItemIds.has(id)) selectedItemIds.delete(id);
            else selectedItemIds.add(id);
            outfitId = null;
            if (!outfitName) outfitName = 'Custom Outfit';
            showPiecePicker = true;
            draw();
          });
        });

        bodyEl.querySelectorAll('[data-mood]').forEach((btn) => {
          btn.addEventListener('click', () => {
            mood = mood === btn.dataset.mood ? '' : btn.dataset.mood;
            draw();
          });
        });

        bodyEl.querySelector('#diaryNoteInput')?.addEventListener('input', (e) => {
          note = e.target.value;
        });

        bodyEl.querySelectorAll('[data-dstatus]').forEach((btn) => {
          btn.addEventListener('click', () => {
            status = btn.dataset.dstatus;
            draw();
          });
        });

        bodyEl.querySelector('#saveDiaryBtn')?.addEventListener('click', async () => {
          await ctx.saveDiary({
            date: dateStr,
            status,
            photo,
            outfitId,
            outfitName: outfitName || (selectedItemIds.size ? 'Daily Look' : ''),
            itemIds: Array.from(selectedItemIds),
            mood,
            note: note.trim()
          });
          ctx.burstSparkles();
          close();
        });

        bodyEl.querySelector('#delDiaryBtn')?.addEventListener('click', () => {
          confirmDel = true;
          draw();
        });
        bodyEl.querySelector('#cancelDelDiaryBtn')?.addEventListener('click', () => {
          confirmDel = false;
          draw();
        });
        bodyEl.querySelector('#confirmDelDiaryBtn')?.addEventListener('click', async () => {
          await ctx.removeDiary(dateStr);
          close();
        });
      };

      draw();
    }
  });
}
