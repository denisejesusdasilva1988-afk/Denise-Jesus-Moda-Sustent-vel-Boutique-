import { Timestamp } from 'firebase/firestore';
import { Peca, VitrineSlide } from '../types';

const DB_NAME = 'denise_brecho_store_cache';
const STORE_NAME = 'kv';
const DB_VERSION = 1;

export const PECAS_CACHE_TTL_MS = 5 * 60 * 1000;
export const VITRINE_CACHE_TTL_MS = 30 * 60 * 1000;
export const LOGO_CACHE_TTL_MS = 30 * 60 * 1000;

export interface CacheEnvelope<T> {
  updatedAt: number;
  value: T;
}

export interface CachedPeca extends Omit<Peca, 'createdAt' | 'updatedAt'> {
  createdAtMs: number;
  updatedAtMs: number;
}

function openCacheDb(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === 'undefined') {
    return Promise.resolve(null);
  }
  return new Promise((resolve) => {
    let settled = false;
    const timer = window.setTimeout(() => {
      if (!settled) {
        settled = true;
        resolve(null);
      }
    }, 1500);
    const finish = (db: IDBDatabase | null) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      resolve(db);
    };
    try {
      const request = indexedDB.open(DB_NAME, DB_VERSION);
      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME);
        }
      };
      request.onsuccess = () => finish(request.result);
      request.onerror = () => finish(null);
      request.onblocked = () => finish(null);
    } catch {
      finish(null);
    }
  });
}

export async function readCacheEntry<T>(key: string): Promise<CacheEnvelope<T> | null> {
  const db = await openCacheDb();
  if (!db) return null;

  return new Promise((resolve) => {
    let settled = false;
    const timer = window.setTimeout(() => {
      if (!settled) {
        settled = true;
        resolve(null);
      }
    }, 1500);
    const finish = (val: CacheEnvelope<T> | null) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      resolve(val);
    };
    try {
      const tx = db.transaction(STORE_NAME, 'readonly');
      tx.onabort = () => finish(null);
      tx.onerror = () => finish(null);
      const store = tx.objectStore(STORE_NAME);
      const req = store.get(key);
      req.onsuccess = () => {
        const result = req.result as CacheEnvelope<T> | undefined;
        finish(result && typeof result.updatedAt === 'number' ? result : null);
      };
      req.onerror = () => finish(null);
    } catch {
      finish(null);
    }
  });
}

export async function writeCacheEntry<T>(key: string, value: T): Promise<void> {
  const db = await openCacheDb();
  if (!db) return;

  return new Promise((resolve) => {
    let settled = false;
    const timer = window.setTimeout(() => {
      if (!settled) {
        settled = true;
        resolve();
      }
    }, 1500);
    const finish = () => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      resolve();
    };
    try {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.onabort = finish;
      tx.onerror = finish;
      const store = tx.objectStore(STORE_NAME);
      const payload: CacheEnvelope<T> = {
        updatedAt: Date.now(),
        value,
      };
      const req = store.put(payload, key);
      req.onsuccess = finish;
      req.onerror = finish;
    } catch {
      finish();
    }
  });
}

export function serializePecas(items: Peca[]): CachedPeca[] {
  return items.map((item) => ({
    ...item,
    createdAtMs: item.createdAt?.toMillis?.() ?? Date.now(),
    updatedAtMs: item.updatedAt?.toMillis?.() ?? Date.now(),
  }));
}

export function deserializePecas(cached: CachedPeca[]): Peca[] {
  return cached.map((item) => {
    const { createdAtMs, updatedAtMs, ...rest } = item;
    return {
      ...rest,
      createdAt: Timestamp.fromMillis(createdAtMs || 0),
      updatedAt: Timestamp.fromMillis(updatedAtMs || 0),
    };
  });
}

export interface CachedVitrineSlides {
  slides: Record<string, Omit<VitrineSlide, 'updatedAt'> & { updatedAtMs?: number }>;
}

export function serializeVitrineSlides(
  slides: Record<string, VitrineSlide>,
): CachedVitrineSlides['slides'] {
  const out: CachedVitrineSlides['slides'] = {};
  Object.entries(slides).forEach(([id, slide]) => {
    out[id] = {
      ...slide,
      updatedAtMs: (slide.updatedAt as Timestamp | undefined)?.toMillis?.() ?? 0,
    };
  });
  return out;
}

export function deserializeVitrineSlides(
  cached: CachedVitrineSlides['slides'],
): Record<string, VitrineSlide> {
  const out: Record<string, VitrineSlide> = {};
  Object.entries(cached).forEach(([id, slide]) => {
    const { updatedAtMs, ...rest } = slide;
    out[id] = {
      ...rest,
      updatedAt: updatedAtMs ? Timestamp.fromMillis(updatedAtMs) : undefined,
    };
  });
  return out;
}
