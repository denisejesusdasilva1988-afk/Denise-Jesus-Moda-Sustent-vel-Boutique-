import { collection, doc, Timestamp } from 'firebase/firestore';
import { db } from '../firebase';

export type StorePlan = 'trial' | 'site' | 'pdv' | 'combo';
export type StoreStatus = 'trial' | 'active' | 'paused' | 'blocked';
export type StoreBusinessType = 'roupa-nova' | 'brecho';

export interface LojaMeta {
  id: string;
  brandName: string;
  ownerId: string;
  ownerEmail: string;
  businessType: StoreBusinessType;
  plan: StorePlan;
  status: StoreStatus;
  trialEndsAt?: Timestamp | null;
  paidUntil?: Timestamp | null;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export const FLAGSHIP_LOJA_SLUG = 'denise-jesus';
export const RESERVED_SLUGS = new Set([
  'denise-jesus',
  'admin',
  'api',
  'app',
  'login',
  'loja',
  'lojas',
  'sobre',
  'termos',
  'privacidade',
  'excluir-conta',
  'suporte',
  'cerebro',
]);

export function sanitizeLojaSlug(raw: string): string {
  return raw
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
}

export function isValidLojaSlug(slug: string): boolean {
  return (
    slug.length >= 3 &&
    slug.length <= 48 &&
    /^[a-z0-9][a-z0-9-]*[a-z0-9]$/.test(slug) &&
    !RESERVED_SLUGS.has(slug)
  );
}

export function getActiveLojaIdFromUrl(): string | null {
  if (typeof window === 'undefined') return null;
  const raw = new URLSearchParams(window.location.search).get('loja');
  if (!raw) return null;
  const cleaned = sanitizeLojaSlug(raw);
  if (!cleaned || cleaned === FLAGSHIP_LOJA_SLUG) return null;
  return /^[a-z0-9][a-z0-9-]*[a-z0-9]$/.test(cleaned) ? cleaned : null;
}

export function getLojaBasePrefix(lojaId: string | null): string {
  return lojaId ? `lojas/${lojaId}/` : '';
}

export function getPecasCollection(lojaId: string | null) {
  return lojaId ? collection(db, 'lojas', lojaId, 'pecas') : collection(db, 'pecas');
}

export function getPecaDoc(lojaId: string | null, pecaId: string) {
  return lojaId ? doc(db, 'lojas', lojaId, 'pecas', pecaId) : doc(db, 'pecas', pecaId);
}

export function getPecaMidiasCollection(lojaId: string | null, pecaId: string) {
  return lojaId
    ? collection(db, 'lojas', lojaId, 'pecas', pecaId, 'midias')
    : collection(db, 'pecas', pecaId, 'midias');
}

export function getPecaMidiaDoc(lojaId: string | null, pecaId: string, mediaId: string) {
  return lojaId
    ? doc(db, 'lojas', lojaId, 'pecas', pecaId, 'midias', mediaId)
    : doc(db, 'pecas', pecaId, 'midias', mediaId);
}

export function getConfigDoc(lojaId: string | null, configId: 'loja' | 'pdv' | 'frete') {
  return lojaId ? doc(db, 'lojas', lojaId, 'config', configId) : doc(db, 'config', configId);
}

export function getVitrineCollection(lojaId: string | null) {
  return lojaId ? collection(db, 'lojas', lojaId, 'vitrine') : collection(db, 'vitrine');
}

export function getVitrineDoc(lojaId: string | null, slideId: string) {
  return lojaId ? doc(db, 'lojas', lojaId, 'vitrine', slideId) : doc(db, 'vitrine', slideId);
}

export function getAgendaSlotsCollection(lojaId: string | null) {
  return lojaId ? collection(db, 'lojas', lojaId, 'agenda_slots') : collection(db, 'agenda_slots');
}

export function getAgendaSlotDoc(lojaId: string | null, slotKey: string) {
  return lojaId
    ? doc(db, 'lojas', lojaId, 'agenda_slots', slotKey)
    : doc(db, 'agenda_slots', slotKey);
}

export function getAgendamentosCollection(lojaId: string | null) {
  return lojaId ? collection(db, 'lojas', lojaId, 'agendamentos') : collection(db, 'agendamentos');
}

export function getAgendamentoDoc(lojaId: string | null, agendamentoId: string) {
  return lojaId
    ? doc(db, 'lojas', lojaId, 'agendamentos', agendamentoId)
    : doc(db, 'agendamentos', agendamentoId);
}

export function getComunicadosCollection(lojaId: string | null) {
  return lojaId ? collection(db, 'lojas', lojaId, 'comunicados') : collection(db, 'comunicados');
}

export function getComunicadoDoc(lojaId: string | null, comunicadoId: string) {
  return lojaId
    ? doc(db, 'lojas', lojaId, 'comunicados', comunicadoId)
    : doc(db, 'comunicados', comunicadoId);
}

export function isAppEntryModeFromUrl(): boolean {
  if (typeof window === 'undefined') return false;
  const params = new URLSearchParams(window.location.search);
  if (params.get('app') === '1' || params.get('modo') === 'app') return true;
  const hasStorefrontTarget =
    Boolean(params.get('loja')) ||
    Boolean(params.get('peca')) ||
    Boolean(params.get('pagina')) ||
    params.get('vitrine') === '1';
  if (hasStorefrontTarget) return false;
  const isStandalone =
    (typeof window.matchMedia === 'function' &&
      window.matchMedia('(display-mode: standalone)').matches) ||
    Boolean((window.navigator as Navigator & { standalone?: boolean }).standalone);
  return isStandalone;
}

export function isCreateStoreModeFromUrl(): boolean {
  if (typeof window === 'undefined') return false;
  const params = new URLSearchParams(window.location.search);
  return params.get('criar-loja') === '1' || params.get('criar') === '1';
}

export function buildLojaShareUrl(lojaId: string | null): string {
  if (typeof window === 'undefined') return '';
  const url = new URL(window.location.href);
  url.search = '';
  url.hash = '';
  const targetSlug = lojaId && lojaId !== FLAGSHIP_LOJA_SLUG ? lojaId : FLAGSHIP_LOJA_SLUG;
  url.searchParams.set('loja', targetSlug);
  return url.toString();
}

export function buildAppEntryUrl(): string {
  if (typeof window === 'undefined') return '';
  const url = new URL(window.location.href);
  url.search = '';
  url.hash = '';
  url.searchParams.set('app', '1');
  return url.toString();
}

export function buildCreateStoreUrl(): string {
  if (typeof window === 'undefined') return '';
  const url = new URL(window.location.href);
  url.search = '';
  url.hash = '';
  url.searchParams.set('criar-loja', '1');
  return url.toString();
}

export function getLojaAccessState(meta: LojaMeta | null): {
  isActive: boolean;
  reason: 'active' | 'trial' | 'trial_expired' | 'subscription_expired' | 'paused' | 'blocked';
  daysLeft: number;
} {
  if (!meta) {
    return { isActive: true, reason: 'active', daysLeft: 999 };
  }
  const now = Date.now();
  if (meta.status === 'blocked') {
    return { isActive: false, reason: 'blocked', daysLeft: 0 };
  }
  if (meta.status === 'paused') {
    return { isActive: false, reason: 'paused', daysLeft: 0 };
  }
  if (meta.status === 'active') {
    const paidMs = meta.paidUntil?.toMillis?.() ?? 0;
    if (paidMs > now) {
      return {
        isActive: true,
        reason: 'active',
        daysLeft: Math.max(1, Math.ceil((paidMs - now) / 86400000)),
      };
    }
    return { isActive: false, reason: 'subscription_expired', daysLeft: 0 };
  }
  const trialMs = meta.trialEndsAt?.toMillis?.() ?? 0;
  if (trialMs > now) {
    return {
      isActive: true,
      reason: 'trial',
      daysLeft: Math.max(1, Math.ceil((trialMs - now) / 86400000)),
    };
  }
  return { isActive: false, reason: 'trial_expired', daysLeft: 0 };
}
