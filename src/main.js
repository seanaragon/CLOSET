import {
  clearPendingLook,
  clearSampleItems,
  deleteDiaryEntry,
  deleteItem,
  deleteOutfit,
  deleteTrip,
  exportBackup,
  formatBackupAge,
  getAllItems,
  getAllOOTD,
  getAllOutfits,
  getAllTrips,
  getBackupMeta,
  getLocalDateKey,
  getPrefs,
  isBackupDue,
  loadSampleItems,
  logOOTD,
  markPendingAsWorn,
  planLookForDate,
  recordBackupDone,
  recordBackupSnoozed,
  recordDataChanged,
  saveDiaryEntry,
  saveItem,
  saveOutfit,
  saveTrip
} from './db.js';
import { applyTheme } from './theme.js';
import { openAddModal } from './ui/add-modal.js';
import { openDiaryEntryModal } from './ui/calendar-view.js';
import { renderClosetView } from './ui/closet-view.js';
import { openLookViewerModal, openSettingsModal, renderLookbookView } from './ui/lookbook-view.js';
import { renderOutfitView } from './ui/outfit-view.js';

const APP_VERSION = '1.14.2';
const INSTALL_DISMISSED_KEY = 'abuyas_closet_install_dismissed';
const PROJECTS_STORAGE_KEY = 'abuyas_closet_outfit_projects';
applyTheme();
const TAB_ORDER = ['closet', 'outfit', 'lookbook'];

function makeEmptyProject(index = 1, name = null) {
  return {
    id: `proj_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
    name: name || `Outfit ${index}`,
    builderMode: 'rack',
    rackSelection: { outerwear: null, top: null, bottom: null, shoes: null, accessory: null },
    rackLocks: {},
    canvasPieces: [],
    selectedCanvasUid: null,
    initialized: false
  };
}

function loadSavedProjects() {
  try {
    const raw = JSON.parse(localStorage.getItem(PROJECTS_STORAGE_KEY) || 'null');
    if (Array.isArray(raw?.projects) && raw.projects.length) {
      return {
        projects: raw.projects,
        activeId: raw.projects.some((p) => p.id === raw.activeId) ? raw.activeId : raw.projects[0].id
      };
    }
  } catch {}
  const first = makeEmptyProject(1, 'Outfit 1');
  return { projects: [first], activeId: first.id };
}

const initialProjects = loadSavedProjects();

const state = {
  tab: 'closet',
  items: [],
  outfits: [],
  ootd: [],
  trips: [],
  activeTripId: null,
  closetZone: 'hanging',
  hangingFilter: 'all',
  hangingView: 'rack',
  showSearch: false,
  closetSearch: '',
  favOnly: false,
  openDrawers: new Set(['pants']),
  outfitProjects: initialProjects.projects,
  activeProjectId: initialProjects.activeId,
  lookFilter: 'all',
  looksSubTab: 'looks',
  calYear: new Date().getFullYear(),
  calMonth: new Date().getMonth(),
  calSelectedDate: getLocalDateKey()
};

function saveProjectsState() {
  try {
    localStorage.setItem(PROJECTS_STORAGE_KEY, JSON.stringify({
      projects: state.outfitProjects,
      activeId: state.activeProjectId
    }));
  } catch {}
}

function getActiveProject() {
  let p = state.outfitProjects.find((x) => x.id === state.activeProjectId);
  if (!p) {
    if (!state.outfitProjects.length) {
      state.outfitProjects.push(makeEmptyProject(1, 'Outfit 1'));
    }
    p = state.outfitProjects[0];
    state.activeProjectId = p.id;
  }
  return p;
}

const pagesPager = document.getElementById('pagesPager');
const pageCloset = document.getElementById('page-closet');
const pageOutfit = document.getElementById('page-outfit');
const pageLookbook = document.getElementById('page-lookbook');
const dockSlider = document.getElementById('dockSlider');
const searchToggleBtn = document.getElementById('searchToggleBtn');

const modalRoot = document.getElementById('modalRoot');
const armoireOverlay = document.getElementById('armoireOverlay');
const sparkleLayer = document.getElementById('sparkleLayer');
const toastWrap = document.getElementById('toastWrap');
const itemCountLabel = document.getElementById('itemCountLabel');

const updateOverlay = document.getElementById('updateOverlay');
const updateVersionPill = document.getElementById('updateVersionPill');
const updateTitle = document.getElementById('updateTitle');
const updateSubtitle = document.getElementById('updateSubtitle');
const updateNotes = document.getElementById('updateNotes');

function toast(msg) {
  const el = document.createElement('div');
  el.className = 'toast';
  el.textContent = msg;
  toastWrap.appendChild(el);
  setTimeout(() => {
    el.style.transition = 'opacity 0.22s ease, transform 0.22s ease';
    el.style.opacity = '0';
    el.style.transform = 'translateY(8px)';
    setTimeout(() => el.remove(), 240);
  }, 2200);
}

function burstSparkles(originX, originY) {
  if (!getPrefs().sparklesEnabled) return;
  const rect = sparkleLayer.getBoundingClientRect();
  const cx = originX ?? rect.width / 2;
  const cy = originY ?? rect.height / 2;
  const count = 12;
  for (let i = 0; i < count; i++) {
    const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.35;
    const dist = 42 + Math.random() * 82;
    const node = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    node.setAttribute('viewBox', '0 0 24 24');
    node.setAttribute('class', 'sparkle-particle');
    node.style.left = `${cx}px`;
    node.style.top = `${cy}px`;
    node.style.setProperty('--tx', `${Math.cos(angle) * dist}px`);
    node.style.setProperty('--ty', `${Math.sin(angle) * dist}px`);
    node.style.color = i % 2 === 0 ? '#C4A276' : '#DC6D93';
    node.innerHTML = '<use href="#icon-sparkle"/>';
    sparkleLayer.appendChild(node);
    setTimeout(() => node.remove(), 800);
  }
}

function openModal({ title, render }) {
  modalRoot.hidden = false;
  modalRoot.innerHTML = `
    <div class="modal-sheet" role="dialog" aria-modal="true">
      <div class="modal-handle"></div>
      <div class="modal-head">
        <h2 class="modal-title"></h2>
        <button class="modal-close" type="button" aria-label="Close">✕</button>
      </div>
      <div class="modal-body"></div>
    </div>
  `;
  modalRoot.querySelector('.modal-title').textContent = title || '';
  const bodyEl = modalRoot.querySelector('.modal-body');

  const close = () => {
    modalRoot.hidden = true;
    modalRoot.innerHTML = '';
  };

  modalRoot.querySelector('.modal-close').addEventListener('click', close);
  modalRoot.addEventListener('click', (e) => {
    if (e.target === modalRoot) close();
  });

  render(bodyEl, close);
  return close;
}

function updateHeaderMeta() {
  const n = state.items.length;
  const pageLabels = {
    closet: n ? `${n} piece${n === 1 ? '' : 's'}` : 'Wardrobe',
    outfit: `${state.outfitProjects.length} project${state.outfitProjects.length === 1 ? '' : 's'}`,
    lookbook: `${state.outfits.length} saved look${state.outfits.length === 1 ? '' : 's'}`
  };
  itemCountLabel.textContent = pageLabels[state.tab] || 'Wardrobe';
  searchToggleBtn.classList.toggle('active', state.tab === 'closet' && (state.showSearch || !!state.closetSearch || state.favOnly));
}

function updateDockIndicator(progress) {
  if (dockSlider) {
    const clamped = Math.max(0, Math.min(TAB_ORDER.length - 1, progress));
    dockSlider.style.transform = `translateX(${clamped * 100}%)`;
  }
  const activeIdx = Math.round(Math.max(0, Math.min(TAB_ORDER.length - 1, progress)));
  const activeTab = TAB_ORDER[activeIdx];
  document.querySelectorAll('.dock-btn[data-tab]').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.tab === activeTab);
  });
  if (state.tab !== activeTab) {
    state.tab = activeTab;
    updateHeaderMeta();
  }
}

function setActiveTab(tab, smooth = true) {
  const idx = TAB_ORDER.indexOf(tab);
  if (idx < 0) return;
  state.tab = tab;
  updateHeaderMeta();
  document.querySelectorAll('.dock-btn[data-tab]').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.tab === tab);
  });
  if (dockSlider) {
    dockSlider.style.transform = `translateX(${idx * 100}%)`;
  }
  const targetLeft = idx * pagesPager.clientWidth;
  pagesPager.scrollTo({ left: targetLeft, behavior: smooth ? 'smooth' : 'instant' });
}

function renderAllPages() {
  updateHeaderMeta();
  renderClosetView(pageCloset, ctx);
  renderOutfitView(pageOutfit, ctx);
  renderLookbookView(pageLookbook, ctx);
}

async function refreshData() {
  const [items, outfits, ootd, trips] = await Promise.all([
    getAllItems(),
    getAllOutfits(),
    getAllOOTD(),
    getAllTrips()
  ]);
  state.items = items;
  state.outfits = outfits;
  state.ootd = ootd;
  state.trips = trips;
  renderAllPages();
}

const ctx = {
  state,
  appVersion: APP_VERSION,
  toast,
  burstSparkles,
  openModal,
  refreshData,
  updateHeaderMeta,
  openAddModal: (item = null) => openAddModal(ctx, item),
  openSettings: () => openSettingsModal(ctx),
  openLookViewer: (look, opts = {}) => openLookViewerModal(look, ctx, opts),
  openDiary: (dateStr, prefill = null) => openDiaryEntryModal(dateStr, ctx, prefill),
  openInstallGuide: () => openInstallGuide(),
  downloadBackup: () => downloadBackup(),
  openBackupReminder: () => openBackupReminder(),
  saveOutfitProjects: () => { saveProjectsState(); updateHeaderMeta(); },
  makeEmptyProject,
  getActiveProject,
  async saveClosetItem(item) {
    await saveItem(item);
    recordDataChanged();
    await refreshData();
    toast(item.id ? 'Updated in closet' : 'Added to closet');
  },
  async removeClosetItem(id) {
    await deleteItem(id);
    recordDataChanged();
    await refreshData();
    toast('Removed from closet');
  },
  async loadSamples() {
    await loadSampleItems();
    await refreshData();
    burstSparkles();
    toast('Sample wardrobe loaded');
  },
  async clearSamples() {
    const n = await clearSampleItems();
    await refreshData();
    toast(`Cleared ${n} sample piece${n === 1 ? '' : 's'}`);
  },
  async saveLook(look) {
    const saved = await saveOutfit(look);
    recordDataChanged();
    state.lookFilter = 'all';
    await refreshData();
    toast('Saved to Looks');
    return saved;
  },
  async removeLook(id) {
    const existing = state.outfits.find((o) => o.id === id);
    if (existing?.pendingDate) {
      await clearPendingLook(existing);
    }
    await deleteOutfit(id);
    recordDataChanged();
    await refreshData();
    toast('Removed look');
  },
  async planLook(look, dateStr) {
    await planLookForDate(look, dateStr);
    recordDataChanged();
    await refreshData();
    const pretty = new Date(`${dateStr}T12:00:00`).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    toast(`Planned for ${pretty}`);
  },
  async unplanLook(look) {
    await clearPendingLook(look);
    recordDataChanged();
    await refreshData();
    toast('Removed Pending status');
  },
  async markDayWorn(dateStr) {
    await markPendingAsWorn(dateStr);
    recordDataChanged();
    await refreshData();
    burstSparkles();
    toast('Marked as worn!');
  },
  async logLookToday(look) {
    await logOOTD({ date: getLocalDateKey(), outfitId: look.id, outfitName: look.name, itemIds: look.itemIds || [] });
    recordDataChanged();
    await refreshData();
    toast(`Logged "${look.name}" for today`);
  },
  async saveDiary(entry) {
    const saved = await saveDiaryEntry(entry);
    recordDataChanged();
    state.calSelectedDate = saved.date;
    await refreshData();
    toast('Diary entry saved');
    return saved;
  },
  async removeDiary(dateStr) {
    await deleteDiaryEntry(dateStr);
    recordDataChanged();
    await refreshData();
    toast('Diary entry removed');
  },
  async saveTrip(trip) {
    const saved = await saveTrip(trip);
    recordDataChanged();
    state.activeTripId = saved.id;
    await refreshData();
    return saved;
  },
  async removeTrip(id) {
    await deleteTrip(id);
    recordDataChanged();
    if (state.activeTripId === id) state.activeTripId = null;
    await refreshData();
    toast('Trip deleted');
  },
  addPieceToOutfit(itemId) {
    const it = state.items.find((i) => i.id === itemId);
    if (!it) return;
    const proj = getActiveProject();
    proj.initialized = true;
    if (!proj.rackSelection) proj.rackSelection = { outerwear: null, top: null, bottom: null, shoes: null, accessory: null };
    if (it.category === 'jackets') proj.rackSelection.outerwear = it.id;
    else if (it.category === 'dresses') {
      proj.rackSelection.top = it.id;
      proj.rackSelection.bottom = null;
    } else if (it.category === 'tops') proj.rackSelection.top = it.id;
    else if (['pants', 'shorts', 'skirts'].includes(it.category)) proj.rackSelection.bottom = it.id;
    else if (it.category === 'shoes') proj.rackSelection.shoes = it.id;
    else if (it.category === 'accessories') proj.rackSelection.accessory = it.id;
    proj.builderMode = 'rack';
    saveProjectsState();
    renderOutfitView(pageOutfit, ctx);
    setActiveTab('outfit');
    toast(`Added to ${proj.name}`);
  },
  loadItemsIntoBuilder(itemIds, canvasLayout = null, { createNew = false, name = null } = {}) {
    const byId = new Map(state.items.map((i) => [i.id, i]));
    let proj;
    if (createNew) {
      proj = makeEmptyProject(state.outfitProjects.length + 1, name || `Outfit ${state.outfitProjects.length + 1}`);
      state.outfitProjects.push(proj);
      state.activeProjectId = proj.id;
    } else {
      proj = getActiveProject();
      if (name) proj.name = name;
    }
    proj.initialized = true;
    proj.rackSelection = { outerwear: null, top: null, bottom: null, shoes: null, accessory: null };
    proj.rackLocks = {};
    for (const id of itemIds) {
      const it = byId.get(id);
      if (!it) continue;
      if (it.category === 'jackets') proj.rackSelection.outerwear = it.id;
      else if (it.category === 'dresses') {
        proj.rackSelection.top = it.id;
        proj.rackSelection.bottom = null;
      } else if (it.category === 'tops') proj.rackSelection.top = it.id;
      else if (['pants', 'shorts', 'skirts'].includes(it.category)) proj.rackSelection.bottom = it.id;
      else if (it.category === 'shoes') proj.rackSelection.shoes = it.id;
      else if (it.category === 'accessories') proj.rackSelection.accessory = it.id;
    }
    if (canvasLayout && canvasLayout.length) {
      proj.canvasPieces = canvasLayout.map((p) => ({ ...p }));
      proj.selectedCanvasUid = proj.canvasPieces[0]?.uid || null;
      proj.builderMode = 'canvas';
    } else {
      proj.canvasPieces = [];
      proj.selectedCanvasUid = null;
      proj.builderMode = 'rack';
    }
    saveProjectsState();
    renderOutfitView(pageOutfit, ctx);
    setActiveTab('outfit');
  }
};

// ==========================================================================
// Live Horizontal Swipe Pager Sync
// ==========================================================================
let pagerRaf = null;
pagesPager.addEventListener('scroll', () => {
  if (pagerRaf) return;
  pagerRaf = requestAnimationFrame(() => {
    pagerRaf = null;
    const width = pagesPager.clientWidth || 1;
    updateDockIndicator(pagesPager.scrollLeft / width);
  });
}, { passive: true });

window.addEventListener('resize', () => {
  const idx = Math.max(0, TAB_ORDER.indexOf(state.tab));
  pagesPager.scrollTo({ left: idx * pagesPager.clientWidth, behavior: 'instant' });
});

// Header Search toggle jumps to Closet and reveals search bar cleanly
searchToggleBtn.addEventListener('click', () => {
  if (state.tab !== 'closet') {
    state.showSearch = true;
    setActiveTab('closet');
  } else {
    state.showSearch = !state.showSearch;
    if (!state.showSearch && !state.closetSearch && !state.favOnly) {
      renderClosetView(pageCloset, ctx);
    } else {
      renderClosetView(pageCloset, ctx);
    }
  }
  updateHeaderMeta();
  if (state.showSearch) {
    setTimeout(() => pageCloset.querySelector('#closetSearchInput')?.focus(), 120);
  }
});

// ==========================================================================
// Entrance Doors (Tap OR Swipe Up)
// ==========================================================================
function openArmoireDoors() {
  if (armoireOverlay.classList.contains('is-opening') || armoireOverlay.classList.contains('is-hidden')) return;
  burstSparkles();
  armoireOverlay.classList.add('is-opening');
  setTimeout(() => armoireOverlay.classList.add('is-hidden'), 950);
  setTimeout(() => maybePromptBackup(), 1100);
}

function closeArmoireDoors() {
  armoireOverlay.classList.remove('is-hidden');
  void armoireOverlay.offsetWidth;
  armoireOverlay.classList.remove('is-opening');
}

let doorTouchStartY = null;
armoireOverlay.addEventListener('touchstart', (e) => {
  doorTouchStartY = e.touches?.[0]?.clientY ?? null;
}, { passive: true });
armoireOverlay.addEventListener('touchend', (e) => {
  if (doorTouchStartY === null) return;
  const endY = e.changedTouches?.[0]?.clientY ?? doorTouchStartY;
  if (doorTouchStartY - endY > 48) openArmoireDoors();
  doorTouchStartY = null;
}, { passive: true });

// ==========================================================================
// Pre-Open "Add to Home Screen" Install Tutorial (iPhone Safari)
// ==========================================================================
const installOverlay = document.getElementById('installOverlay');
const installStepsList = document.getElementById('installStepsList');
const installContinueBtn = document.getElementById('installContinueBtn');
const installDismissBtn = document.getElementById('installDismissBtn');
const doorInstallBtn = document.getElementById('doorInstallBtn');

function isStandaloneApp() {
  return (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches)
    || window.navigator.standalone === true;
}

function renderInstallSteps() {
  const steps = [
    {
      html: 'Open this link in <strong>Safari</strong>',
      hint: 'If opened in Messenger or Instagram, tap ⋯ → Open in Safari'
    },
    {
      html: 'Tap the <strong>Share</strong> button <span class="install-inline-icon"><svg viewBox="0 0 24 24"><use href="#icon-share"/></svg></span> at the bottom',
      hint: 'Square with an upward arrow'
    },
    {
      html: 'Scroll down &amp; tap <strong>Add to Home Screen</strong>, then <strong>Add</strong>',
      hint: 'The strawberry app icon will appear on your Home Screen'
    }
  ];

  installStepsList.innerHTML = steps.map((s, idx) => `
    <li class="install-step">
      <span class="install-step-num">${idx + 1}</span>
      <span class="install-step-text">${s.html}<span class="install-step-hint">${s.hint}</span></span>
    </li>
  `).join('');
}

function openInstallGuide() {
  renderInstallSteps();
  installOverlay.hidden = false;
}

function closeInstallGuide(permanent = false) {
  if (permanent) {
    try { localStorage.setItem(INSTALL_DISMISSED_KEY, '1'); } catch {}
  }
  installOverlay.hidden = true;
}

installContinueBtn.addEventListener('click', () => closeInstallGuide(false));
installDismissBtn.addEventListener('click', () => closeInstallGuide(true));
doorInstallBtn?.addEventListener('click', (e) => {
  e.stopPropagation();
  openInstallGuide();
});

document.getElementById('openArmoireBtn').addEventListener('click', (e) => {
  e.stopPropagation();
  openArmoireDoors();
});
armoireOverlay.addEventListener('click', (e) => {
  if (e.target.closest('#doorInstallBtn')) return;
  if (e.target.closest('#openArmoireBtn') || e.target.closest('#armoirePlaque') || e.target.closest('.armoire-door')) {
    openArmoireDoors();
  }
});
document.getElementById('closeDoorsBtn').addEventListener('click', closeArmoireDoors);
document.getElementById('openAddBtn').addEventListener('click', () => openAddModal(ctx));
document.getElementById('settingsBtn').addEventListener('click', () => openSettingsModal(ctx));

document.querySelectorAll('.dock-btn[data-tab]').forEach((btn) => {
  btn.addEventListener('click', () => setActiveTab(btn.dataset.tab, true));
});

// ==========================================================================
// GitHub Auto-Update Pop-Up
// ==========================================================================
function compareVersions(a, b) {
  const pa = String(a || '0').split('.').map((n) => parseInt(n, 10) || 0);
  const pb = String(b || '0').split('.').map((n) => parseInt(n, 10) || 0);
  for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
    const diff = (pa[i] || 0) - (pb[i] || 0);
    if (diff !== 0) return diff;
  }
  return 0;
}

const updateApi = {
  reg: null,
  waiting: null,
  remoteInfo: null,
  reloading: false,

  showPopup(info = {}) {
    updateVersionPill.textContent = `v${info.version || APP_VERSION}`;
    updateTitle.textContent = info.title ? `${info.title} Update` : 'Update Available';
    updateSubtitle.textContent = 'Fresh improvements are ready. Your wardrobe stays completely safe.';
    const notes = Array.isArray(info.notes) && info.notes.length
      ? info.notes
      : ['Performance and visual polish.'];
    updateNotes.innerHTML = notes.map((n) => `<li>${n}</li>`).join('');
    updateOverlay.hidden = false;
  },

  hidePopup() { updateOverlay.hidden = true; },

  async check(manual = false) {
    let found = false;
    try {
      const res = await fetch(`./version.json?t=${Date.now()}`, { cache: 'no-store' });
      if (res.ok) {
        const info = await res.json();
        if (info?.version && compareVersions(info.version, APP_VERSION) > 0) {
          this.remoteInfo = info;
          found = true;
        }
      }
    } catch {}

    if (this.reg) {
      try {
        await this.reg.update();
        if (this.reg.waiting && navigator.serviceWorker.controller) {
          this.waiting = this.reg.waiting;
          found = true;
        }
      } catch {}
    }

    if (found) {
      this.showPopup(this.remoteInfo || { version: 'New', notes: ['A newer version of Abuya\'s Closet is ready.'] });
      return true;
    }
    return manual ? false : false;
  },

  apply() {
    if (this.waiting) {
      try { this.waiting.postMessage({ type: 'SKIP_WAITING' }); } catch {}
      setTimeout(() => {
        if (!this.reloading) {
          this.reloading = true;
          location.reload();
        }
      }, 2200);
    } else if (this.reg) {
      this.reg.update().catch(() => {}).finally(() => location.reload());
    } else {
      location.reload();
    }
  },

  preview() {
    this.showPopup({
      version: '1.4.0',
      title: 'Preview',
      notes: ['Example update card preview']
    });
  }
};

window.__closetUpdate = updateApi;

document.getElementById('updateApplyBtn').addEventListener('click', () => updateApi.apply());
document.getElementById('updateLaterBtn').addEventListener('click', () => updateApi.hidePopup());

if ('serviceWorker' in navigator) {
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (updateApi.reloading) return;
    updateApi.reloading = true;
    location.reload();
  });

  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' }).then((reg) => {
      updateApi.reg = reg;
      if (reg.waiting && navigator.serviceWorker.controller) {
        updateApi.waiting = reg.waiting;
        updateApi.check(false);
      }
      reg.addEventListener('updatefound', () => {
        const nw = reg.installing;
        if (!nw) return;
        nw.addEventListener('statechange', () => {
          if (nw.state === 'installed' && navigator.serviceWorker.controller) {
            updateApi.waiting = nw;
            updateApi.check(false);
          }
        });
      });
    }).catch(() => {});

    setTimeout(() => updateApi.check(false), 1800);
  });

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') updateApi.check(false);
  });
}

// ==========================================================================
// Periodic Per-Device Backup Reminder
// ==========================================================================
const backupOverlay = document.getElementById('backupOverlay');
const backupStatusPill = document.getElementById('backupStatusPill');
const backupStatsPill = document.getElementById('backupStatsPill');
const backupNowBtn = document.getElementById('backupNowBtn');
const backupLaterBtn = document.getElementById('backupLaterBtn');

async function downloadBackup() {
  const payload = await exportBackup();
  const json = JSON.stringify(payload, null, 2);
  const filename = `abuyas-closet-backup-${getLocalDateKey()}.json`;
  const blob = new Blob([json], { type: 'application/json' });

  try {
    if (typeof File !== 'undefined' && navigator.share && navigator.canShare) {
      const file = new File([blob], filename, { type: 'application/json' });
      if (navigator.canShare({ files: [file] })) {
        await navigator.share({ files: [file], title: "Abuya's Closet Backup" });
        recordBackupDone();
        toast('Backup saved! Your closet is safe.');
        return true;
      }
    }
  } catch (err) {
    if (err && err.name === 'AbortError') return false;
  }

  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  recordBackupDone();
  toast('Backup saved! Your closet is safe.');
  return true;
}

function openBackupReminder() {
  const meta = getBackupMeta();
  backupStatusPill.textContent = `Last backup: ${formatBackupAge(meta.lastBackupAt)}`;
  backupStatsPill.textContent = `${state.items.length} piece${state.items.length === 1 ? '' : 's'} · ${state.outfits.length} look${state.outfits.length === 1 ? '' : 's'} · ${state.ootd.length} diary`;
  backupOverlay.hidden = false;
}

function closeBackupReminder() {
  backupOverlay.hidden = true;
}

function maybePromptBackup() {
  if (!installOverlay.hidden || !updateOverlay.hidden || !modalRoot.hidden) return false;
  if (!isBackupDue(state)) return false;
  openBackupReminder();
  return true;
}

backupNowBtn.addEventListener('click', async () => {
  backupNowBtn.disabled = true;
  try {
    const ok = await downloadBackup();
    if (ok) {
      burstSparkles();
      closeBackupReminder();
    }
  } catch (err) {
    toast(err?.message || 'Could not export backup.');
  } finally {
    backupNowBtn.disabled = false;
  }
});

backupLaterBtn.addEventListener('click', () => {
  recordBackupSnoozed();
  closeBackupReminder();
  toast("We'll remind you tomorrow");
});

window.__closetBackup = { check: maybePromptBackup, show: openBackupReminder };

// ==========================================================================
// Bootstrap
// ==========================================================================
getBackupMeta();
if (!getPrefs().showDoorsOnLaunch) {
  armoireOverlay.classList.add('is-hidden');
}
try {
  if (!isStandaloneApp() && localStorage.getItem(INSTALL_DISMISSED_KEY) !== '1') {
    openInstallGuide();
  }
} catch {}
refreshData().then(() => {
  if (!getPrefs().showDoorsOnLaunch) {
    setTimeout(() => maybePromptBackup(), 1500);
  }
});
