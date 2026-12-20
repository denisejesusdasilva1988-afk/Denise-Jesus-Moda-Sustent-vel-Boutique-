import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { db } from '../firebase';
import { MediaItem, Peca, SCHEMA_LIMITS } from '../types';
import { shrinkImageDataUrl } from './media';
import { readCacheEntry, writeCacheEntry } from './storeCache';
import {
  getLojaBasePrefix,
  getPecaMidiaDoc,
  getPecaMidiasCollection,
} from './tenantPaths';

let activeMediaLojaId: string | null = null;

export function setMediaStoreLojaId(lojaId: string | null): void {
  activeMediaLojaId = lojaId;
}

const getMediaCacheKey = (pecaId: string) =>
  `${activeMediaLojaId ? `loja_${activeMediaLojaId}_` : ''}${pecaId}`;

export interface StoredExtraMediaDoc {
  docId: string;
  order: number;
  item: MediaItem;
}

interface CachedExtraMediaPayload {
  updatedAtMs: number;
  items: MediaItem[];
}

const memoryExtraCache = new Map<string, CachedExtraMediaPayload>();

const sliceUtf8Bytes = (value: string, maxBytes: number): string => {
  if (!value) return '';
  if (typeof TextEncoder === 'undefined') return value.slice(0, maxBytes);
  const encoder = new TextEncoder();
  if (encoder.encode(value).length <= maxBytes) return value;
  let out = '';
  let usedBytes = 0;
  for (const ch of value) {
    const chBytes = encoder.encode(ch).length;
    if (usedBytes + chBytes > maxBytes) break;
    out += ch;
    usedBytes += chBytes;
  }
  return out.trim();
};

const isPermissionDeniedError = (err: unknown): boolean => {
  if (!err) return false;
  const code =
    typeof err === 'object' && err !== null && 'code' in err
      ? String((err as { code?: unknown }).code || '').toLowerCase()
      : '';
  const msg = err instanceof Error ? err.message.toLowerCase() : String(err).toLowerCase();
  return (
    code === 'permission-denied' ||
    msg.includes('permission-denied') ||
    msg.includes('missing or insufficient permissions')
  );
};

const waitMs = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

const cleanMediaItem = (m: MediaItem): MediaItem => {
  const out: MediaItem = {
    type: m.type === 'video' ? 'video' : 'image',
    src: m.src.trim(),
  };
  if (m.partId && /^[a-zA-Z0-9_-]{1,128}$/.test(m.partId.trim())) {
    out.partId = m.partId.trim();
  }
  if (m.label && m.label.trim().length > 0) {
    const safeLabel = sliceUtf8Bytes(m.label.trim(), SCHEMA_LIMITS.MEDIA_LABEL_MAX);
    if (safeLabel.length > 0) {
      out.label = safeLabel;
    }
  }
  return out;
};

export function getPecaTotalMediaCount(item: Peca): number {
  const inlineLen = Array.isArray(item.media) ? item.media.length : 0;
  const extraLen =
    typeof item.extraMediaCount === 'number' && item.extraMediaCount > 0
      ? item.extraMediaCount
      : 0;
  return inlineLen + extraLen;
}

export function getCachedFullMedia(item: Peca): MediaItem[] | null {
  const inlineMedia = Array.isArray(item.media) ? item.media : [];
  if (!item.extraMediaCount || item.extraMediaCount <= 0) {
    return inlineMedia;
  }
  const cached = memoryExtraCache.get(getMediaCacheKey(item.id));
  const currentUpdatedMs = item.updatedAt?.toMillis?.() ?? 0;
  if (cached && cached.updatedAtMs >= currentUpdatedMs && cached.items.length > 0) {
    return [...inlineMedia, ...cached.items];
  }
  return null;
}

export async function splitMediaForStorage(mediaList: MediaItem[]): Promise<{
  inlineMedia: MediaItem[];
  extraMedia: MediaItem[];
}> {
  const cleaned = mediaList
    .filter((m) => typeof m.src === 'string' && m.src.trim().length > 0)
    .slice(0, SCHEMA_LIMITS.MEDIA_MAX_ITEMS)
    .map(cleanMediaItem);

  if (cleaned.length === 0) {
    return { inlineMedia: [], extraMedia: [] };
  }

  const hasInlineVideo = cleaned.some(
    (m) => m.type === 'video' && m.src.startsWith('data:video/'),
  );
  const totalBytes = new Blob([JSON.stringify(cleaned)]).size;

  // Keep small image-only pieces inline (0 extra reads/writes)
  if (
    cleaned.length <= SCHEMA_LIMITS.MEDIA_INLINE_MAX_ITEMS &&
    !hasInlineVideo &&
    totalBytes <= 280000
  ) {
    return { inlineMedia: cleaned, extraMedia: [] };
  }

  // Otherwise keep the best cover image (or first item) inline so the catalog grid is instant,
  // and store every remaining photo/video in its own /pecas/{pecaId}/midias/{mediaId} document.
  const firstImageIdx = cleaned.findIndex((m) => m.type === 'image');
  const coverIdx = firstImageIdx !== -1 ? firstImageIdx : 0;
  let coverItem = cleaned[coverIdx];

  if (
    coverItem.type === 'image' &&
    coverItem.src.startsWith('data:image/') &&
    coverItem.src.length > 140000
  ) {
    coverItem = {
      ...coverItem,
      src: await shrinkImageDataUrl(coverItem.src, 860, 110000),
    };
  }

  const remaining = cleaned.filter((_, idx) => idx !== coverIdx);
  return {
    inlineMedia: [coverItem],
    extraMedia: remaining,
  };
}

export async function fetchPecaExtraMediaDocs(pecaId: string): Promise<StoredExtraMediaDoc[]> {
  const q = query(
    getPecaMidiasCollection(activeMediaLojaId, pecaId),
    where('order', '>=', 0),
    where('order', '<=', SCHEMA_LIMITS.MEDIA_SUBCOLLECTION_MAX),
    limit(SCHEMA_LIMITS.MEDIA_SUBCOLLECTION_MAX + 1),
  );
  const snapshot = await getDocs(q);
  const docs: StoredExtraMediaDoc[] = snapshot.docs.map((d) => {
    const data = d.data() as {
      type?: 'image' | 'video';
      src?: string;
      order?: number;
      partId?: string;
      label?: string;
    };
    const item: MediaItem = {
      type: data.type === 'video' ? 'video' : 'image',
      src: typeof data.src === 'string' ? data.src : '',
      ...(data.partId ? { partId: data.partId } : {}),
      ...(data.label ? { label: data.label } : {}),
    };
    return {
      docId: d.id,
      order: typeof data.order === 'number' ? data.order : 0,
      item,
    };
  });
  docs.sort((a, b) => a.order - b.order);
  return docs;
}

export async function fetchFullPecaMedia(
  item: Peca,
  forceRefresh = false,
): Promise<MediaItem[]> {
  const inlineMedia = Array.isArray(item.media) ? item.media : [];
  if (!item.extraMediaCount || item.extraMediaCount <= 0) {
    return inlineMedia;
  }

  const currentUpdatedMs = item.updatedAt?.toMillis?.() ?? 0;

  const cacheKey = getMediaCacheKey(item.id);
  if (!forceRefresh) {
    const mem = memoryExtraCache.get(cacheKey);
    if (mem && mem.updatedAtMs >= currentUpdatedMs && mem.items.length > 0) {
      return [...inlineMedia, ...mem.items];
    }

    const idb = await readCacheEntry<CachedExtraMediaPayload>(`midias_${cacheKey}`);
    if (idb?.value && idb.value.updatedAtMs >= currentUpdatedMs && idb.value.items.length > 0) {
      memoryExtraCache.set(cacheKey, idb.value);
      return [...inlineMedia, ...idb.value.items];
    }
  }

  const docs = await fetchPecaExtraMediaDocs(item.id);
  const extraItems = docs.map((d) => d.item).filter((m) => m.src.length > 0);
  const cachePayload: CachedExtraMediaPayload = {
    updatedAtMs: currentUpdatedMs || Date.now(),
    items: extraItems,
  };
  memoryExtraCache.set(cacheKey, cachePayload);
  void writeCacheEntry(`midias_${cacheKey}`, cachePayload);

  return [...inlineMedia, ...extraItems];
}

export function setExtraMediaCache(
  pecaId: string,
  extraItems: MediaItem[],
  updatedAtMs: number,
): void {
  const cacheKey = getMediaCacheKey(pecaId);
  const payload: CachedExtraMediaPayload = {
    updatedAtMs,
    items: extraItems,
  };
  memoryExtraCache.set(cacheKey, payload);
  void writeCacheEntry(`midias_${cacheKey}`, payload);
}

export function clearExtraMediaCache(pecaId: string): void {
  memoryExtraCache.delete(getMediaCacheKey(pecaId));
}

export async function syncPecaExtraMedia(
  pecaId: string,
  ownerId: string,
  extraMedia: MediaItem[],
  existingDocsHint?: StoredExtraMediaDoc[],
  onProgress?: (current: number, total: number) => void,
  onOperationChange?: (op: 'create' | 'update' | 'delete', path: string) => void,
): Promise<number> {
  const existingDocs = existingDocsHint ?? (await fetchPecaExtraMediaDocs(pecaId));
  const remainingPool = [...existingDocs];
  const matchedDocIds = new Set<string>();
  const ops: Array<() => Promise<void>> = [];

  extraMedia.forEach((rawItem, rawOrder) => {
    const order = Math.trunc(rawOrder);
    const item = cleanMediaItem(rawItem);
    const matchIdx = remainingPool.findIndex(
      (docEntry) => docEntry.item.type === item.type && docEntry.item.src === item.src,
    );

    if (matchIdx !== -1) {
      const matched = remainingPool.splice(matchIdx, 1)[0];
      matchedDocIds.add(matched.docId);

      const prevPart = matched.item.partId || '';
      const nextPart = item.partId || '';
      const prevLabel = matched.item.label || '';
      const nextLabel = item.label || '';

      if (matched.order !== order || prevPart !== nextPart || prevLabel !== nextLabel) {
        const docPath = `${getLojaBasePrefix(activeMediaLojaId)}pecas/${pecaId}/midias/${matched.docId}`;
        ops.push(async () => {
          onOperationChange?.('update', docPath);
          await updateDoc(getPecaMidiaDoc(activeMediaLojaId, pecaId, matched.docId), {
            order,
            partId: nextPart,
            label: nextLabel,
          });
        });
      }
      return;
    }

    const newDocId = `m_${Date.now().toString(36)}_${order}_${Math.random().toString(36).slice(2, 6)}`;
    const docPath = `${getLojaBasePrefix(activeMediaLojaId)}pecas/${pecaId}/midias/${newDocId}`;
    ops.push(async () => {
      onOperationChange?.('create', docPath);
      const payload = {
        type: item.type,
        src: item.src,
        order,
        ...(item.partId ? { partId: item.partId } : {}),
        ...(item.label ? { label: item.label } : {}),
        ownerId,
        createdAt: serverTimestamp(),
      };
      try {
        await setDoc(getPecaMidiaDoc(activeMediaLojaId, pecaId, newDocId), payload);
      } catch (err) {
        if (isPermissionDeniedError(err)) {
          await waitMs(450);
          await setDoc(getPecaMidiaDoc(activeMediaLojaId, pecaId, newDocId), payload);
          return;
        }
        throw err;
      }
    });
  });

  // Remove docs that were deleted from the gallery
  existingDocs.forEach((docEntry) => {
    if (!matchedDocIds.has(docEntry.docId)) {
      const docPath = `${getLojaBasePrefix(activeMediaLojaId)}pecas/${pecaId}/midias/${docEntry.docId}`;
      ops.push(async () => {
        onOperationChange?.('delete', docPath);
        await deleteDoc(getPecaMidiaDoc(activeMediaLojaId, pecaId, docEntry.docId));
      });
    }
  });

  const totalOps = ops.length;
  for (let i = 0; i < totalOps; i++) {
    onProgress?.(i + 1, totalOps);
    await ops[i]();
  }

  return Math.trunc(extraMedia.length);
}

export async function deleteAllPecaExtraMedia(pecaId: string): Promise<void> {
  try {
    const existingDocs = await fetchPecaExtraMediaDocs(pecaId);
    for (const docEntry of existingDocs) {
      await deleteDoc(getPecaMidiaDoc(activeMediaLojaId, pecaId, docEntry.docId));
    }
  } finally {
    clearExtraMediaCache(pecaId);
  }
}
