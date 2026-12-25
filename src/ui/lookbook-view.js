// Lookbook Gallery (with OOTD Log) & Settings Sheet (Gemini API Key, Backup/Restore, GitHub Update Check)

import { getGeminiKey, getGeminiModels, setGeminiKey, setGeminiModels, testGeminiKey } from '../gemini.js';
import { exportBackup, getPrefs, importBackup, setPrefs } from '../db.js';
import { exportOutfitCard } from '../share-card.js';

function esc(str = '') {
  return String(str).replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[c]));
}

export function renderLookbookView(container, ctx) {
  const { state } = ctx;
  const itemsById = new Map((state.items || []).map((i) => [i.id, i]));
  const outfits = state.outfits || [];
  const ootd = state.ootd || [];
  const filterOcc = state.lookFilter || 'all';
  const filtered = filterOcc === 'all' ? outfits : outfits.filter((o) => o.occasion === filterOcc);

  container.innerHTML = `
    <div style="display:flex;align-items:baseline;justify-content:space-between;margin-bottom:4px;">
      <h2 class="section-heading">My Lookbook</h2>
      <span style="font-size:11.5px;color:var(--berry-muted);">${outfits.length} saved</span>
    </div>

    ${ootd.length ? `
      <div class="field-label" style="margin-top:6px;">Recent OOTD Log</div>
      <div class="ootd-strip">
        ${ootd.slice(0, 7).map((entry) => `
          <div class="ootd-chip">
            <strong>${esc(entry.date)}</strong>
            <span>${esc(entry.outfitName)}</span>
          </div>
        `).join('')}
      </div>
    ` : ''}

    <div class="pill-row" style="margin-bottom:10px;">
      ${['all', 'cafe', 'date', 'casual', 'dressy', 'office', 'cozy'].map((o) => `
        <button class="chip ${filterOcc === o ? 'active' : ''}" data-lfilter="${o}" type="button" style="text-transform:capitalize;">
          ${o === 'all' ? 'All Looks' : o}
        </button>
      `).join('')}
    </div>

    ${filtered.length
      ? `<div class="lookbook-grid">
          ${filtered.map((look) => {
            const lookItems = (look.itemIds || []).map((id) => itemsById.get(id)).filter(Boolean);
            return `
              <div class="look-card">
                <div class="look-collage">
                  ${lookItems.slice(0, 4).map((it) => `<img src="${esc(it.image)}" alt="${esc(it.name)}">`).join('')}
                </div>
                <h3 class="look-name">${esc(look.name)}</h3>
                <div class="look-occasion" style="text-transform:capitalize;">${esc(look.occasion || 'saved')} · ${lookItems.length} pieces</div>
                <div class="look-actions">
                  <button class="btn-primary btn-sm" data-wore="${esc(look.id)}" type="button" style="flex:1;padding:6px 10px;font-size:11px;">Wore Today</button>
                  <button class="share-icon-btn" data-share-look="${esc(look.id)}" type="button" title="Share Outfit Card" aria-label="Share Outfit Card">
                    <svg viewBox="0 0 24 24"><use href="#icon-share"/></svg>
                  </button>
                  <button class="btn-secondary btn-sm" data-open-look="${esc(look.id)}" type="button" style="padding:6px 9px;font-size:11px;">Edit</button>
                  <button class="btn-ghost btn-sm" data-del-look="${esc(look.id)}" type="button" style="padding:4px 6px;font-size:11px;color:var(--ink-3);" title="Delete look">✕</button>
                </div>
              </div>
            `;
          }).join('')}
        </div>`
      : `<div class="scallop-card empty-closet">
          <div class="empty-icon-bubble">
            <svg viewBox="0 0 24 24"><use href="#icon-heart"/></svg>
          </div>
          <h3 class="section-heading">No Saved Looks Yet</h3>
          <p class="section-sub">Compose an outfit in the Outfits tab or save a suggestion from your Stylist.</p>
        </div>`
    }
  `;

  container.querySelectorAll('[data-lfilter]').forEach((b) => {
    b.addEventListener('click', () => {
      state.lookFilter = b.dataset.lfilter;
      renderLookbookView(container, ctx);
    });
  });

  container.querySelectorAll('[data-wore]').forEach((b) => {
    b.addEventListener('click', async () => {
      const look = outfits.find((o) => o.id === b.dataset.wore);
      if (!look) return;
      await ctx.logLookToday(look);
      ctx.burstSparkles();
    });
  });

  container.querySelectorAll('[data-share-look]').forEach((b) => {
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

  container.querySelectorAll('[data-open-look]').forEach((b) => {
    b.addEventListener('click', () => {
      const look = outfits.find((o) => o.id === b.dataset.openLook);
      if (!look) return;
      ctx.loadItemsIntoBuilder(look.itemIds || [], look.canvasLayout || null);
    });
  });

  container.querySelectorAll('[data-del-look]').forEach((b) => {
    b.addEventListener('click', async () => {
      const look = outfits.find((o) => o.id === b.dataset.delLook);
      if (!look) return;
      if (b.dataset.confirm === '1') {
        await ctx.removeLook(look.id);
      } else {
        b.dataset.confirm = '1';
        b.textContent = 'Delete?';
        b.style.color = '#A43A59';
        setTimeout(() => {
          if (b.isConnected) {
            b.dataset.confirm = '';
            b.textContent = '✕';
            b.style.color = 'var(--berry-muted)';
          }
        }, 3000);
      }
    });
  });
}

export function openSettingsModal(ctx) {
  ctx.openModal({
    title: 'Boutique Settings',
    render(bodyEl, close) {
      let keyVal = getGeminiKey();
      const models = getGeminiModels();
      let imageModel = models.imageModel;
      let textModel = models.textModel;
      let prefs = getPrefs();
      let testStatus = '';
      let testError = false;

      const draw = () => {
        const hasSamples = (ctx.state.items || []).some((i) => i.isSample);
        bodyEl.innerHTML = `
          <div class="settings-card">
            <h3>Gemini API Key (Optional)</h3>
            <p class="settings-note">
              Saved <strong>only on this device</strong> — never uploaded to GitHub. Leave blank to keep using the free Copy-Prompt workflow with your regular Gemini app!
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
                <div style="font-weight:700;font-size:13px;">Armoire Doors on Launch</div>
                <div style="font-size:11.5px;color:var(--berry-muted);">Swing open the Rococo doors every time</div>
              </div>
              <button class="switch ${prefs.showDoorsOnLaunch ? 'active' : ''}" id="toggleDoors" type="button" aria-label="Toggle armoire doors"></button>
            </div>
            <div class="toggle-row">
              <div>
                <div style="font-weight:700;font-size:13px;">Sparkle Celebrations</div>
                <div style="font-size:11.5px;color:var(--berry-muted);">Golden sparkles when opening &amp; saving</div>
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
            <p class="settings-note">Running <strong>v${esc(ctx.appVersion)}</strong> · Strawberry Rococo Edition.<br>Whenever a new version is pushed to GitHub, a pop-up invites you to update safely.</p>
            <div class="settings-btn-row">
              <button class="btn-primary btn-sm" id="checkUpdateBtn" type="button">Check for Updates</button>
            </div>
          </div>
        `;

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
            testStatus = 'Connected! Your Gemini key is ready to sparkle ✨';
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

        bodyEl.querySelector('#exportBackupBtn').addEventListener('click', async () => {
          try {
            const payload = await exportBackup();
            const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `jagiyas-closet-backup-${new Date().toISOString().slice(0, 10)}.json`;
            a.click();
            setTimeout(() => URL.revokeObjectURL(url), 1000);
            ctx.toast('Backup downloaded! 💕');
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
            ctx.toast(`Restored ${res.items} pieces & ${res.outfits} looks ✨`);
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
            ctx.toast(`You’re on the latest version (v${ctx.appVersion}) 💕`);
          }
        });
      };

      draw();
    }
  });
}
