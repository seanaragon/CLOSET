import { SAMPLE_ITEMS } from './samples.js';

const DB_NAME = 'abuyas-closet-db';
const DB_VERSION = 2;
const STORE_ITEMS = 'items';
const STORE_OUTFITS = 'outfits';
const STORE_OOTD = 'ootd';
const STORE_TRIPS = 'trips';

let dbPromise = null;

function openDB() {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_ITEMS)) {
        db.createObjectStore(STORE_ITEMS, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORE_OUTFITS)) {
        db.createObjectStore(STORE_OUTFITS, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORE_OOTD)) {
        db.createObjectStore(STORE_OOTD, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORE_TRIPS)) {
        db.createObjectStore(STORE_TRIPS, { keyPath: 'id' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
  return dbPromise;
}

function txDone(tx) {
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error);
  });
}

function reqPromise(req) {
  return new Promise((resolve, reject) => {
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export function makeId(prefix = 'id') {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

// Items
export async function getAllItems() {
  const db = await openDB();
  const tx = db.transaction(STORE_ITEMS, 'readonly');
  const rows = await reqPromise(tx.objectStore(STORE_ITEMS).getAll());
  return (rows || []).sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
}

export async function saveItem(item) {
  const db = await openDB();
  const record = {
    ...item,
    id: item.id || makeId('item'),
    createdAt: item.createdAt || Date.now(),
    updatedAt: Date.now(),
    wearCount: item.wearCount || 0,
    favorite: !!item.favorite,
    isSample: !!item.isSample
  };
  const tx = db.transaction(STORE_ITEMS, 'readwrite');
  tx.objectStore(STORE_ITEMS).put(record);
  await txDone(tx);
  return record;
}

export async function deleteItem(id) {
  const db = await openDB();
  const tx = db.transaction(STORE_ITEMS, 'readwrite');
  tx.objectStore(STORE_ITEMS).delete(id);
  await txDone(tx);
}

// Outfits
export async function getAllOutfits() {
  const db = await openDB();
  const tx = db.transaction(STORE_OUTFITS, 'readonly');
  const rows = await reqPromise(tx.objectStore(STORE_OUTFITS).getAll());
  return (rows || []).sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
}

export async function saveOutfit(outfit) {
  const db = await openDB();
  const record = {
    ...outfit,
    id: outfit.id || makeId('look'),
    createdAt: outfit.createdAt || Date.now()
  };
  const tx = db.transaction(STORE_OUTFITS, 'readwrite');
  tx.objectStore(STORE_OUTFITS).put(record);
  await txDone(tx);
  return record;
}

export async function deleteOutfit(id) {
  const db = await openDB();
  const tx = db.transaction(STORE_OUTFITS, 'readwrite');
  tx.objectStore(STORE_OUTFITS).delete(id);
  await txDone(tx);
}

// OOTD Log
export async function getAllOOTD() {
  const db = await openDB();
  const tx = db.transaction(STORE_OOTD, 'readonly');
  const rows = await reqPromise(tx.objectStore(STORE_OOTD).getAll());
  return (rows || []).sort((a, b) => (b.date || '').localeCompare(a.date || ''));
}

export async function logOOTD({ date, outfitId, outfitName, itemIds = [] }) {
  const entryDate = date || getLocalDateKey();
  const saved = await saveDiaryEntry({ date: entryDate, status: 'worn', outfitId, outfitName, itemIds });
  if (outfitId) {
    const db = await openDB();
    const tx = db.transaction(STORE_OUTFITS, 'readwrite');
    const store = tx.objectStore(STORE_OUTFITS);
    const look = await reqPromise(store.get(outfitId));
    if (look && look.pendingDate === entryDate) {
      look.pendingDate = null;
      store.put(look);
    }
    await txDone(tx);
  }
  return saved;
}

export async function saveDiaryEntry(entry = {}) {
  const db = await openDB();
  const entryDate = entry.date || getLocalDateKey();
  const id = `ootd_${entryDate}`;
  const tx = db.transaction([STORE_OOTD, STORE_ITEMS], 'readwrite');
  const ootdStore = tx.objectStore(STORE_OOTD);
  const existing = await reqPromise(ootdStore.get(id));

  const nextStatus = entry.status || existing?.status || 'worn';
  const wasPending = existing?.status === 'pending';
  const prevIds = wasPending ? new Set() : new Set(existing?.itemIds || []);
  const nextIds = Array.isArray(entry.itemIds) ? entry.itemIds : (existing?.itemIds || []);

  const record = {
    id,
    date: entryDate,
    status: nextStatus,
    outfitId: entry.outfitId !== undefined ? entry.outfitId : (existing?.outfitId || null),
    outfitName: entry.outfitName !== undefined ? entry.outfitName : (existing?.outfitName || ''),
    itemIds: nextIds,
    photo: entry.photo !== undefined ? entry.photo : (existing?.photo || null),
    mood: entry.mood !== undefined ? entry.mood : (existing?.mood || ''),
    note: entry.note !== undefined ? entry.note : (existing?.note || ''),
    loggedAt: Date.now()
  };

  ootdStore.put(record);

  // Only increment wearCount when status is worn (never for Pending planned outfits)
  if (nextStatus !== 'pending') {
    const itemStore = tx.objectStore(STORE_ITEMS);
    for (const itemId of nextIds) {
      if (prevIds.has(itemId)) continue;
      const item = await reqPromise(itemStore.get(itemId));
      if (item) {
        item.wearCount = (item.wearCount || 0) + 1;
        item.lastWorn = entryDate;
        itemStore.put(item);
      }
    }
  }
  await txDone(tx);
  return record;
}

export async function planLookForDate(look, dateStr) {
  if (!look || !dateStr) return null;
  const db = await openDB();
  const oldDate = look.pendingDate || null;

  // Clean up old pending calendar placeholder if moving dates
  if (oldDate && oldDate !== dateStr) {
    const txClean = db.transaction(STORE_OOTD, 'readwrite');
    const ootdStore = txClean.objectStore(STORE_OOTD);
    const oldEntry = await reqPromise(ootdStore.get(`ootd_${oldDate}`));
    if (oldEntry && oldEntry.status === 'pending' && oldEntry.outfitId === look.id && !oldEntry.photo && !oldEntry.note) {
      ootdStore.delete(`ootd_${oldDate}`);
    }
    await txDone(txClean);
  }

  const updatedLook = { ...look, pendingDate: dateStr };
  const txLook = db.transaction(STORE_OUTFITS, 'readwrite');
  txLook.objectStore(STORE_OUTFITS).put(updatedLook);
  await txDone(txLook);

  await saveDiaryEntry({
    date: dateStr,
    status: 'pending',
    outfitId: look.id,
    outfitName: look.name,
    itemIds: look.itemIds || []
  });

  return updatedLook;
}

export async function clearPendingLook(look) {
  if (!look) return null;
  const oldDate = look.pendingDate || null;
  const db = await openDB();

  const updatedLook = { ...look, pendingDate: null };
  const txLook = db.transaction(STORE_OUTFITS, 'readwrite');
  txLook.objectStore(STORE_OUTFITS).put(updatedLook);
  await txDone(txLook);

  if (oldDate) {
    const txClean = db.transaction(STORE_OOTD, 'readwrite');
    const ootdStore = txClean.objectStore(STORE_OOTD);
    const oldEntry = await reqPromise(ootdStore.get(`ootd_${oldDate}`));
    if (oldEntry && oldEntry.status === 'pending' && oldEntry.outfitId === look.id && !oldEntry.photo && !oldEntry.note) {
      ootdStore.delete(`ootd_${oldDate}`);
    }
    await txDone(txClean);
  }

  return updatedLook;
}

export async function markPendingAsWorn(dateStr) {
  if (!dateStr) return null;
  const db = await openDB();
  const txRead = db.transaction(STORE_OOTD, 'readonly');
  const existing = await reqPromise(txRead.objectStore(STORE_OOTD).get(`ootd_${dateStr}`));
  await txDone(txRead);
  if (!existing) return null;

  const updated = await saveDiaryEntry({ ...existing, date: dateStr, status: 'worn' });

  if (existing.outfitId) {
    const txLook = db.transaction(STORE_OUTFITS, 'readwrite');
    const store = txLook.objectStore(STORE_OUTFITS);
    const look = await reqPromise(store.get(existing.outfitId));
    if (look && look.pendingDate === dateStr) {
      look.pendingDate = null;
      store.put(look);
    }
    await txDone(txLook);
  }

  return updated;
}

export async function deleteDiaryEntry(dateStr) {
  const db = await openDB();
  const tx = db.transaction(STORE_OOTD, 'readwrite');
  tx.objectStore(STORE_OOTD).delete(`ootd_${dateStr}`);
  await txDone(tx);
}

export function getLocalDateKey(d = new Date()) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

// Sample Starter Wardrobe
export async function loadSampleItems() {
  const db = await openDB();
  const tx = db.transaction(STORE_ITEMS, 'readwrite');
  const store = tx.objectStore(STORE_ITEMS);
  for (const sample of SAMPLE_ITEMS) {
    store.put({
      ...sample,
      createdAt: Date.now() - Math.floor(Math.random() * 60000),
      updatedAt: Date.now(),
      isSample: true
    });
  }
  await txDone(tx);
  return getAllItems();
}

export async function clearSampleItems() {
  const items = await getAllItems();
  const db = await openDB();
  const tx = db.transaction(STORE_ITEMS, 'readwrite');
  const store = tx.objectStore(STORE_ITEMS);
  let removed = 0;
  for (const item of items) {
    if (item.isSample) {
      store.delete(item.id);
      removed++;
    }
  }
  await txDone(tx);
  return removed;
}

// Trips / Packing Lists
export async function getAllTrips() {
  const db = await openDB();
  const tx = db.transaction(STORE_TRIPS, 'readonly');
  const rows = await reqPromise(tx.objectStore(STORE_TRIPS).getAll());
  return (rows || []).sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
}

export async function saveTrip(trip) {
  const db = await openDB();
  const record = {
    ...trip,
    id: trip.id || makeId('trip'),
    name: (trip.name || 'My Trip').trim(),
    days: Number(trip.days) || 3,
    weather: trip.weather || 'breezy',
    itemIds: Array.isArray(trip.itemIds) ? trip.itemIds : [],
    checkedIds: Array.isArray(trip.checkedIds) ? trip.checkedIds : [],
    createdAt: trip.createdAt || Date.now(),
    updatedAt: Date.now()
  };
  const tx = db.transaction(STORE_TRIPS, 'readwrite');
  tx.objectStore(STORE_TRIPS).put(record);
  await txDone(tx);
  return record;
}

export async function deleteTrip(id) {
  const db = await openDB();
  const tx = db.transaction(STORE_TRIPS, 'readwrite');
  tx.objectStore(STORE_TRIPS).delete(id);
  await txDone(tx);
}

// Backup & Restore JSON
export async function exportBackup() {
  const [items, outfits, ootd, trips] = await Promise.all([
    getAllItems(),
    getAllOutfits(),
    getAllOOTD(),
    getAllTrips()
  ]);
  return {
    app: "Abuya's Closet",
    backupVersion: 2,
    exportedAt: new Date().toISOString(),
    items,
    outfits,
    ootd,
    trips
  };
}

export async function importBackup(data, mode = 'merge') {
  if (!data || typeof data !== 'object' || !Array.isArray(data.items)) {
    throw new Error('This file does not look like a valid Abuya\'s Closet backup.');
  }
  const db = await openDB();
  const tx = db.transaction([STORE_ITEMS, STORE_OUTFITS, STORE_OOTD, STORE_TRIPS], 'readwrite');
  const itemStore = tx.objectStore(STORE_ITEMS);
  const outfitStore = tx.objectStore(STORE_OUTFITS);
  const ootdStore = tx.objectStore(STORE_OOTD);
  const tripStore = tx.objectStore(STORE_TRIPS);

  if (mode === 'replace') {
    itemStore.clear();
    outfitStore.clear();
    ootdStore.clear();
    tripStore.clear();
  }

  for (const item of data.items) {
    if (item && item.id) itemStore.put(item);
  }
  if (Array.isArray(data.outfits)) {
    for (const look of data.outfits) {
      if (look && look.id) outfitStore.put(look);
    }
  }
  if (Array.isArray(data.ootd)) {
    for (const entry of data.ootd) {
      if (entry && entry.id) ootdStore.put(entry);
    }
  }
  if (Array.isArray(data.trips)) {
    for (const trip of data.trips) {
      if (trip && trip.id) tripStore.put(trip);
    }
  }
  await txDone(tx);
  return {
    items: data.items.length,
    outfits: Array.isArray(data.outfits) ? data.outfits.length : 0,
    ootd: Array.isArray(data.ootd) ? data.ootd.length : 0,
    trips: Array.isArray(data.trips) ? data.trips.length : 0
  };
}

// Local preferences (small settings stored outside IndexedDB)
const PREFS_KEY = 'abuyas_closet_prefs';
const DEFAULT_PREFS = {
  showDoorsOnLaunch: true,
  sparklesEnabled: true,
  backupReminderDays: 7
};

export function getPrefs() {
  try {
    return { ...DEFAULT_PREFS, ...JSON.parse(localStorage.getItem(PREFS_KEY) || '{}') };
  } catch {
    return { ...DEFAULT_PREFS };
  }
}

export function setPrefs(patch) {
  const next = { ...getPrefs(), ...patch };
  try {
    localStorage.setItem(PREFS_KEY, JSON.stringify(next));
  } catch {}
  return next;
}

// Per-device backup reminder tracking
const BACKUP_META_KEY = 'abuyas_closet_backup_meta';
const DAY_MS = 24 * 60 * 60 * 1000;

function writeBackupMeta(meta) {
  try {
    localStorage.setItem(BACKUP_META_KEY, JSON.stringify(meta));
  } catch {}
  return meta;
}

export function getBackupMeta() {
  try {
    const raw = JSON.parse(localStorage.getItem(BACKUP_META_KEY) || '{}');
    const meta = {
      firstSeenAt: Number(raw.firstSeenAt) || 0,
      lastBackupAt: Number(raw.lastBackupAt) || 0,
      lastSnoozedAt: Number(raw.lastSnoozedAt) || 0,
      lastChangeAt: Number(raw.lastChangeAt) || 0
    };
    if (!meta.firstSeenAt) {
      meta.firstSeenAt = Date.now();
      writeBackupMeta(meta);
    }
    return meta;
  } catch {
    const meta = { firstSeenAt: Date.now(), lastBackupAt: 0, lastSnoozedAt: 0, lastChangeAt: 0 };
    writeBackupMeta(meta);
    return meta;
  }
}

export function recordBackupDone() {
  const meta = getBackupMeta();
  meta.lastBackupAt = Date.now();
  meta.lastSnoozedAt = 0;
  return writeBackupMeta(meta);
}

export function recordBackupSnoozed() {
  const meta = getBackupMeta();
  meta.lastSnoozedAt = Date.now();
  return writeBackupMeta(meta);
}

export function recordDataChanged() {
  const meta = getBackupMeta();
  meta.lastChangeAt = Date.now();
  return writeBackupMeta(meta);
}

export function formatBackupAge(ts) {
  if (!ts) return 'Never backed up';
  const days = Math.floor((Date.now() - ts) / DAY_MS);
  if (days <= 0) return 'Today';
  if (days === 1) return 'Yesterday';
  return `${days} days ago`;
}

export function isBackupDue({ items = [], outfits = [], ootd = [], trips = [] } = {}) {
  const days = Number(getPrefs().backupReminderDays);
  if (!days || days <= 0) return false;
  const hasRealData = items.some((i) => !i.isSample) || outfits.length > 0 || ootd.length > 0 || trips.length > 0;
  if (!hasRealData) return false;

  const meta = getBackupMeta();
  const now = Date.now();
  if (meta.lastSnoozedAt && now - meta.lastSnoozedAt < DAY_MS) return false;
  if (meta.lastBackupAt && meta.lastChangeAt && meta.lastChangeAt <= meta.lastBackupAt) return false;

  const anchor = meta.lastBackupAt || meta.firstSeenAt || now;
  return now - anchor >= days * DAY_MS;
}
