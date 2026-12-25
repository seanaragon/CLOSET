import { SAMPLE_ITEMS } from './samples.js';

const DB_NAME = 'jagiyas-closet-db';
const DB_VERSION = 1;
const STORE_ITEMS = 'items';
const STORE_OUTFITS = 'outfits';
const STORE_OOTD = 'ootd';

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
    inLaundry: !!item.inLaundry,
    isSample: !!item.isSample
  };
  const tx = db.transaction(STORE_ITEMS, 'readwrite');
  tx.objectStore(STORE_ITEMS).put(record);
  await txDone(tx);
  return record;
}

export async function clearAllLaundry() {
  const items = await getAllItems();
  const db = await openDB();
  const tx = db.transaction(STORE_ITEMS, 'readwrite');
  const store = tx.objectStore(STORE_ITEMS);
  let count = 0;
  for (const item of items) {
    if (item.inLaundry) {
      item.inLaundry = false;
      item.updatedAt = Date.now();
      store.put(item);
      count++;
    }
  }
  await txDone(tx);
  return count;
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
  const db = await openDB();
  const entryDate = date || new Date().toISOString().slice(0, 10);
  const record = {
    id: `ootd_${entryDate}`,
    date: entryDate,
    outfitId: outfitId || null,
    outfitName: outfitName || 'Daily Look',
    itemIds,
    loggedAt: Date.now()
  };
  const tx = db.transaction([STORE_OOTD, STORE_ITEMS], 'readwrite');
  tx.objectStore(STORE_OOTD).put(record);
  const itemStore = tx.objectStore(STORE_ITEMS);
  for (const itemId of itemIds) {
    const existing = await reqPromise(itemStore.get(itemId));
    if (existing) {
      existing.wearCount = (existing.wearCount || 0) + 1;
      existing.lastWorn = entryDate;
      itemStore.put(existing);
    }
  }
  await txDone(tx);
  return record;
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

// Backup & Restore JSON
export async function exportBackup() {
  const [items, outfits, ootd] = await Promise.all([
    getAllItems(),
    getAllOutfits(),
    getAllOOTD()
  ]);
  return {
    app: "Jagiya's Closet",
    backupVersion: 1,
    exportedAt: new Date().toISOString(),
    items,
    outfits,
    ootd
  };
}

export async function importBackup(data, mode = 'merge') {
  if (!data || typeof data !== 'object' || !Array.isArray(data.items)) {
    throw new Error('This file does not look like a valid Jagiya\'s Closet backup.');
  }
  const db = await openDB();
  const tx = db.transaction([STORE_ITEMS, STORE_OUTFITS, STORE_OOTD], 'readwrite');
  const itemStore = tx.objectStore(STORE_ITEMS);
  const outfitStore = tx.objectStore(STORE_OUTFITS);
  const ootdStore = tx.objectStore(STORE_OOTD);

  if (mode === 'replace') {
    itemStore.clear();
    outfitStore.clear();
    ootdStore.clear();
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
  await txDone(tx);
  return {
    items: data.items.length,
    outfits: Array.isArray(data.outfits) ? data.outfits.length : 0,
    ootd: Array.isArray(data.ootd) ? data.ootd.length : 0
  };
}

// Local preferences (small settings stored outside IndexedDB)
const PREFS_KEY = 'jagiyas_closet_prefs';
const DEFAULT_PREFS = {
  showDoorsOnLaunch: true,
  sparklesEnabled: true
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
