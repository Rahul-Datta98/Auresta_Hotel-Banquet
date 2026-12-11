import { AurestaState } from '../types/hotel';

const DB_NAME = 'AurestaOS_LocalServerlessDB';
const DB_VERSION = 1;
const STORE_STATE = 'property_state';
const STORE_CHECKPOINTS = 'daily_checkpoints';
const ACTIVE_KEY = 'active_hotel_database';
const MAX_CHECKPOINTS = 14;

export interface LocalDbCheckpoint {
  id: string;
  label: string;
  businessDate: string;
  savedAt: string;
  hotelName: string;
  recordCount: number;
  sizeBytes: number;
  snapshot: AurestaState;
}

export interface LocalDbStats {
  engine: 'IndexedDB + Local Mirror' | 'LocalStorage Fallback';
  dbName: string;
  ready: boolean;
  persistentGranted: boolean;
  estimatedUsageBytes: number;
  estimatedQuotaBytes: number;
  totalRecords: number;
  lastSavedAt: string | null;
  checkpointCount: number;
}

export function countHotelRecords(state: AurestaState): number {
  return (
    (state.rooms?.length ?? 0) +
    (state.menuItems?.length ?? 0) +
    (state.tables?.length ?? 0) +
    (state.kots?.length ?? 0) +
    (state.settledOrders?.length ?? 0) +
    (state.banquetEvents?.length ?? 0) +
    (state.guestProfiles?.length ?? 0) +
    (state.corporateAccounts?.length ?? 0) +
    (state.inventory?.length ?? 0) +
    (state.vendors?.length ?? 0) +
    (state.purchaseOrders?.length ?? 0) +
    (state.ledgerEntries?.length ?? 0) +
    (state.issuedInvoices?.length ?? 0) +
    (state.nightAudits?.length ?? 0) +
    (state.cashierShifts?.length ?? 0) +
    (state.staffMembers?.length ?? 0) +
    (state.maintenanceTickets?.length ?? 0) +
    (state.lostAndFound?.length ?? 0) +
    (state.conciergeRequests?.length ?? 0)
  );
}

function openAurestaDb(): Promise<IDBDatabase | null> {
  if (typeof window === 'undefined' || !('indexedDB' in window)) {
    return Promise.resolve(null);
  }
  return new Promise((resolve) => {
    try {
      const req = window.indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE_STATE)) {
          db.createObjectStore(STORE_STATE);
        }
        if (!db.objectStoreNames.contains(STORE_CHECKPOINTS)) {
          db.createObjectStore(STORE_CHECKPOINTS, { keyPath: 'id' });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export async function loadStateFromIndexedDb(): Promise<Partial<AurestaState> | null> {
  const db = await openAurestaDb();
  if (!db) return null;

  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_STATE, 'readonly');
      const store = tx.objectStore(STORE_STATE);
      const req = store.get(ACTIVE_KEY);
      req.onsuccess = () => {
        const val = req.result as { state?: Partial<AurestaState> } | Partial<AurestaState> | undefined;
        db.close();
        if (!val || typeof val !== 'object') {
          resolve(null);
          return;
        }
        if ('state' in val && val.state && typeof val.state === 'object') {
          resolve(val.state);
          return;
        }
        resolve(val as Partial<AurestaState>);
      };
      req.onerror = () => {
        db.close();
        resolve(null);
      };
    } catch {
      db.close();
      resolve(null);
    }
  });
}

export async function saveStateToIndexedDb(
  state: AurestaState
): Promise<{ ok: boolean; savedAt: string; sizeBytes: number }> {
  const savedAt = new Date().toISOString();
  const payload = {
    version: 1,
    savedAt,
    propertyId: state.propertyConfig.propertyId,
    state,
  };
  const serializedLen = JSON.stringify(payload).length;

  const db = await openAurestaDb();
  if (!db) {
    return { ok: false, savedAt, sizeBytes: serializedLen };
  }

  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_STATE, 'readwrite');
      tx.objectStore(STORE_STATE).put(payload, ACTIVE_KEY);
      tx.oncomplete = () => {
        db.close();
        resolve({ ok: true, savedAt, sizeBytes: serializedLen });
      };
      tx.onerror = () => {
        db.close();
        resolve({ ok: false, savedAt, sizeBytes: serializedLen });
      };
    } catch {
      db.close();
      resolve({ ok: false, savedAt, sizeBytes: serializedLen });
    }
  });
}

export async function saveLocalDbCheckpoint(
  state: AurestaState,
  label: string
): Promise<LocalDbCheckpoint | null> {
  const db = await openAurestaDb();
  if (!db) return null;

  const savedAt = new Date().toISOString();
  const id = `chk-${Date.now()}`;
  const sizeBytes = JSON.stringify(state).length;
  const checkpoint: LocalDbCheckpoint = {
    id,
    label,
    businessDate: state.businessDate,
    savedAt,
    hotelName: state.propertyConfig.hotelName,
    recordCount: countHotelRecords(state),
    sizeBytes,
    snapshot: state,
  };

  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_CHECKPOINTS, 'readwrite');
      const store = tx.objectStore(STORE_CHECKPOINTS);
      store.put(checkpoint);

      const getAllReq = store.getAll();
      getAllReq.onsuccess = () => {
        const all = (getAllReq.result as LocalDbCheckpoint[]).sort((a, b) =>
          b.savedAt.localeCompare(a.savedAt)
        );
        if (all.length > MAX_CHECKPOINTS) {
          all.slice(MAX_CHECKPOINTS).forEach((old) => store.delete(old.id));
        }
      };

      tx.oncomplete = () => {
        db.close();
        resolve(checkpoint);
      };
      tx.onerror = () => {
        db.close();
        resolve(null);
      };
    } catch {
      db.close();
      resolve(null);
    }
  });
}

export async function listLocalDbCheckpoints(): Promise<LocalDbCheckpoint[]> {
  const db = await openAurestaDb();
  if (!db) return [];

  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_CHECKPOINTS, 'readonly');
      const req = tx.objectStore(STORE_CHECKPOINTS).getAll();
      req.onsuccess = () => {
        const list = (req.result as LocalDbCheckpoint[]) || [];
        list.sort((a, b) => b.savedAt.localeCompare(a.savedAt));
        db.close();
        resolve(list);
      };
      req.onerror = () => {
        db.close();
        resolve([]);
      };
    } catch {
      db.close();
      resolve([]);
    }
  });
}

export async function deleteLocalDbCheckpoint(id: string): Promise<boolean> {
  const db = await openAurestaDb();
  if (!db) return false;

  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_CHECKPOINTS, 'readwrite');
      tx.objectStore(STORE_CHECKPOINTS).delete(id);
      tx.oncomplete = () => {
        db.close();
        resolve(true);
      };
      tx.onerror = () => {
        db.close();
        resolve(false);
      };
    } catch {
      db.close();
      resolve(false);
    }
  });
}

export async function requestWindowsPersistentStorage(): Promise<boolean> {
  if (typeof navigator === 'undefined' || !navigator.storage?.persist) {
    return false;
  }
  try {
    const already = await navigator.storage.persisted?.();
    if (already) return true;
    return await navigator.storage.persist();
  } catch {
    return false;
  }
}

export async function getLocalDbDiagnostics(state: AurestaState): Promise<LocalDbStats> {
  let persistentGranted = false;
  let estimatedUsageBytes = JSON.stringify(state).length;
  let estimatedQuotaBytes = 256 * 1024 * 1024;
  let checkpointCount = 0;
  let ready = false;

  try {
    if (typeof navigator !== 'undefined' && navigator.storage) {
      persistentGranted = Boolean(await navigator.storage.persisted?.());
      const estimate = await navigator.storage.estimate?.();
      if (estimate?.usage) estimatedUsageBytes = estimate.usage;
      if (estimate?.quota) estimatedQuotaBytes = estimate.quota;
    }
    const db = await openAurestaDb();
    if (db) {
      ready = true;
      db.close();
      const cps = await listLocalDbCheckpoints();
      checkpointCount = cps.length;
    }
  } catch {
    // fallback safely
  }

  return {
    engine: ready ? 'IndexedDB + Local Mirror' : 'LocalStorage Fallback',
    dbName: DB_NAME,
    ready,
    persistentGranted,
    estimatedUsageBytes,
    estimatedQuotaBytes,
    totalRecords: countHotelRecords(state),
    lastSavedAt: state.lastSyncedAt || null,
    checkpointCount,
  };
}

export function formatBytesCompact(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 KB';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
}

/**
 * Generates a ready-to-run Windows Desktop Launcher (.bat) so any Windows 10/11 hotel
 * reception PC can open AurestaOS in standalone frameless desktop mode with a dedicated
 * isolated local profile & IndexedDB database — zero server fees, zero Node.js required.
 */
export function buildWindowsDesktopLauncherBat(appUrl: string, hotelName: string): string {
  const safeName = hotelName.replace(/[^a-zA-Z0-9 _-]/g, '').trim() || 'AurestaOS';
  const cleanUrl = appUrl.replace(/\/+$/, '') + '/?mode=os';
  return [
    '@echo off',
    `title ${safeName} - Serverless Hotel ERP (Windows Desktop Edition)`,
    'setlocal',
    `set "ERP_URL=${cleanUrl}"`,
    'set "DATA_DIR=%LOCALAPPDATA%\\AurestaOS_HotelDB"',
    'if not exist "%DATA_DIR%" mkdir "%DATA_DIR%"',
    '',
    'echo ====================================================================',
    `echo   Launching ${safeName} Desktop ERP (Local Serverless Database)`,
    'echo   Local DB Profile: %DATA_DIR%',
    'echo ====================================================================',
    '',
    'set "EDGE=%ProgramFiles(x86)%\\Microsoft\\Edge\\Application\\msedge.exe"',
    'if not exist "%EDGE%" set "EDGE=%ProgramFiles%\\Microsoft\\Edge\\Application\\msedge.exe"',
    'set "CHROME=%ProgramFiles%\\Google\\Chrome\\Application\\chrome.exe"',
    'if not exist "%CHROME%" set "CHROME=%ProgramFiles(x86)%\\Google\\Chrome\\Application\\chrome.exe"',
    '',
    'if exist "%EDGE%" (',
    '  start "" "%EDGE%" --app="%ERP_URL%" --user-data-dir="%DATA_DIR%" --start-maximized',
    '  exit /b 0',
    ')',
    'if exist "%CHROME%" (',
    '  start "" "%CHROME%" --app="%ERP_URL%" --user-data-dir="%DATA_DIR%" --start-maximized',
    '  exit /b 0',
    ')',
    'start "" "%ERP_URL%"',
    'exit /b 0',
    '',
  ].join('\r\n');
}
