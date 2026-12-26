import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  User,
} from 'firebase/auth';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  ArrowDownUp,
  BellRing,
  Calendar,
  Copy,
  CreditCard,
  ImagePlus,
  Images,
  Link2,
  Lock,
  LogOut,
  Megaphone,
  MessageCircle,
  Package,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Share2,
  ShieldCheck,
  Sparkles,
  Store,
  Truck,
  X,
} from 'lucide-react';
import { AdminStockSummary } from './components/AdminStockSummary';
import { AgendaAdminModal } from './components/AgendaAdminModal';
import { AppEntryScreen } from './components/AppEntryScreen';
import { BagDrawer, ResolvedBagItem } from './components/BagDrawer';
import { CommunityPushSection } from './components/CommunityPushSection';
import { ConfirmModal } from './components/ConfirmModal';
import { CreateStoreModal } from './components/CreateStoreModal';
import { FeaturedCategories } from './components/FeaturedCategories';
import { Hero } from './components/Hero';
import { InfoPagesModal, InfoPageTab } from './components/InfoPagesModal';
import { InfoSection } from './components/InfoSection';
import { LoginModal } from './components/LoginModal';
import { Navbar } from './components/Navbar';
import { FreteConfigModal } from './components/FreteConfigModal';
import { PdvIntegrationModal } from './components/PdvIntegrationModal';
import {
  DEFAULT_FLAGSHIP_FRETE_CONFIG,
  DEFAULT_PARTNER_FRETE_CONFIG,
  FreteConfig,
} from './utils/shipping';
import { PecaFormModal } from './components/PecaFormModal';
import { PlansCheckoutModal } from './components/PlansCheckoutModal';
import { ProductCard } from './components/ProductCard';
import { ProductDetailModal } from './components/ProductDetailModal';
import { PricingMethodBanner } from './components/PricingMethodBanner';
import { PromoBanner } from './components/PromoBanner';
import { PushComunicadoModal } from './components/PushComunicadoModal';
import { ShareStoreModal } from './components/ShareStoreModal';
import {
  StorefrontEditorModal,
  StorefrontEditorTab,
} from './components/StorefrontEditorModal';
import {
  buildSlotKey,
  StoreScheduleSection,
} from './components/StoreScheduleSection';
import { SuperAdminStoresModal } from './components/SuperAdminStoresModal';
import { VitrineManagerModal } from './components/VitrineManagerModal';
import {
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  isFirestorePermissionError,
  isFirestoreQuotaError,
  OperationType,
} from './firebase';
import {
  Agendamento,
  AgendamentoStatus,
  AgendaSlot,
  BagSelection,
  Comunicado,
  ComunicadoTag,
  DEFAULT_PDV_CONFIG,
  DEFAULT_STOREFRONT_CONFIG,
  DEFAULT_VITRINE_SLIDES,
  FilterOption,
  isAdminEmailAddress,
  MediaItem,
  PdvConfig,
  Peca,
  PecaCategory,
  PecaMeasurements,
  PecaPart,
  PromoBannerTarget,
  SCHEMA_LIMITS,
  SizeStockItem,
  STORE_INFO,
  StorefrontCategoryCardConfig,
  StorefrontConfig,
  VITRINE_SLOT_IDS,
  VitrineSlide,
  VitrineSlotId,
} from './types';
import {
  buildWhatsAppLink,
  combineBagPackageDimensions,
  compressImageToDataUrl,
  formatSaveErrorMessage,
  getPecaAvailability,
  getPecaPackageDimensions,
  getPecaWeightKg,
  normalizeMeasurements,
  normalizeStockBySize,
  shrinkImageDataUrl,
  sumPartsPrice,
} from './utils/media';
import { hashCpf, isValidCpf, maskCpfDisplay, maskEmail } from './utils/cpf';
import {
  applyStorefrontTheme,
  resolveStorefrontTheme,
  resolveStoreWhatsApp,
} from './utils/theme';
import {
  fetchPdvOutboundSales,
  matchPdvRecordToPeca,
  PdvWebhookEvent,
  sendPdvWebhook,
} from './utils/pdvSync';
import {
  clearExtraMediaCache,
  deleteAllPecaExtraMedia,
  setExtraMediaCache,
  setMediaStoreLojaId,
  splitMediaForStorage,
  syncPecaExtraMedia,
} from './utils/pecaMediaStore';
import {
  buildLojaShareUrl,
  getActiveLojaIdFromUrl,
  getAgendaSlotDoc,
  getAgendaSlotsCollection,
  getAgendamentoDoc,
  getAgendamentosCollection,
  getComunicadoDoc,
  getComunicadosCollection,
  getConfigDoc,
  getLojaAccessState,
  getLojaBasePrefix,
  getPecaDoc,
  getPecasCollection,
  getVitrineCollection,
  getVitrineDoc,
  isAppEntryModeFromUrl,
  isCreateStoreModeFromUrl,
  LojaMeta,
} from './utils/tenantPaths';
import {
  getLastSeenComunicadoId,
  getNotificationPermission,
  isPushOptedIn,
  registerBrechoServiceWorker,
  requestPushPermissionAndSubscribe,
  setLastSeenComunicadoId,
  triggerStoreNotification,
} from './utils/pushNotifications';
import {
  CachedPeca,
  CachedVitrineSlides,
  deserializePecas,
  deserializeVitrineSlides,
  LOGO_CACHE_TTL_MS,
  PECAS_CACHE_TTL_MS,
  readCacheEntry,
  serializePecas,
  serializeVitrineSlides,
  VITRINE_CACHE_TTL_MS,
  writeCacheEntry,
} from './utils/storeCache';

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

const VALID_BANNER_TARGETS: PromoBannerTarget[] = [
  'disponiveis',
  'kit-4-brinde',
  'lotes',
  'fardos',
  'achadinhos',
  'whatsapp',
];

function mergeCategoryCard(
  raw: unknown,
  fallback: StorefrontCategoryCardConfig,
): StorefrontCategoryCardConfig {
  const obj = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};
  return {
    title: typeof obj.title === 'string' ? obj.title : fallback.title,
    subtitle: typeof obj.subtitle === 'string' ? obj.subtitle : fallback.subtitle,
    visible: typeof obj.visible === 'boolean' ? obj.visible : fallback.visible,
  };
}

function mergeStorefrontWithDefaults(raw: unknown): StorefrontConfig {
  const obj = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};
  const d = DEFAULT_STOREFRONT_CONFIG;
  const rawBanner =
    obj.promoBanner && typeof obj.promoBanner === 'object'
      ? (obj.promoBanner as Record<string, unknown>)
      : {};
  const rawInfo =
    obj.infoSection && typeof obj.infoSection === 'object'
      ? (obj.infoSection as Record<string, unknown>)
      : {};

  const rawTargetStr = typeof rawBanner.target === 'string' ? rawBanner.target : '';
  const mappedTarget = (rawTargetStr === 'todos' ? 'disponiveis' : rawTargetStr) as PromoBannerTarget;
  const resolvedTarget: PromoBannerTarget = VALID_BANNER_TARGETS.includes(mappedTarget)
    ? mappedTarget
    : d.promoBanner.target;

  const rawFixed =
    obj.fixedStore && typeof obj.fixedStore === 'object'
      ? (obj.fixedStore as Record<string, unknown>)
      : {};
  const rawCommunity =
    obj.community && typeof obj.community === 'object'
      ? (obj.community as Record<string, unknown>)
      : {};
  const rawTheme =
    obj.theme && typeof obj.theme === 'object'
      ? (obj.theme as Record<string, unknown>)
      : undefined;
  const rawContact =
    obj.contact && typeof obj.contact === 'object'
      ? (obj.contact as Record<string, unknown>)
      : undefined;

  const normalizeSlots = (rawSlots: unknown): string[] => {
    if (!Array.isArray(rawSlots)) return [...d.fixedStore.slots];
    const valid = rawSlots
      .filter((s): s is string => typeof s === 'string')
      .map((s) => s.trim())
      .filter((s) => /^[0-9]{2}:[0-9]{2}$/.test(s));
    const unique = Array.from(new Set(valid)).slice(0, SCHEMA_LIMITS.AGENDA_SLOTS_MAX);
    return unique.length > 0 ? unique : [...d.fixedStore.slots];
  };

  return {
    brandName:
      typeof obj.brandName === 'string' && obj.brandName.trim() ? obj.brandName : d.brandName,
    heroEyebrow: typeof obj.heroEyebrow === 'string' ? obj.heroEyebrow : d.heroEyebrow,
    heroLocation: typeof obj.heroLocation === 'string' ? obj.heroLocation : d.heroLocation,
    heroTitle:
      typeof obj.heroTitle === 'string' && obj.heroTitle.trim() ? obj.heroTitle : d.heroTitle,
    heroSubtitle: typeof obj.heroSubtitle === 'string' ? obj.heroSubtitle : d.heroSubtitle,
    promoHighlightLeft:
      typeof obj.promoHighlightLeft === 'string'
        ? obj.promoHighlightLeft
        : d.promoHighlightLeft,
    promoHighlightRight:
      typeof obj.promoHighlightRight === 'string'
        ? obj.promoHighlightRight
        : d.promoHighlightRight,
    achadinhosEyebrow:
      typeof obj.achadinhosEyebrow === 'string' ? obj.achadinhosEyebrow : d.achadinhosEyebrow,
    achadinhosTitle:
      typeof obj.achadinhosTitle === 'string' ? obj.achadinhosTitle : d.achadinhosTitle,
    vitrineEyebrow:
      typeof obj.vitrineEyebrow === 'string' ? obj.vitrineEyebrow : d.vitrineEyebrow,
    vitrineTitle:
      typeof obj.vitrineTitle === 'string' ? obj.vitrineTitle : d.vitrineTitle,
    promoBanner: {
      enabled:
        typeof rawBanner.enabled === 'boolean' ? rawBanner.enabled : d.promoBanner.enabled,
      badge: typeof rawBanner.badge === 'string' ? rawBanner.badge : d.promoBanner.badge,
      title: typeof rawBanner.title === 'string' ? rawBanner.title : d.promoBanner.title,
      subtitle:
        typeof rawBanner.subtitle === 'string' ? rawBanner.subtitle : d.promoBanner.subtitle,
      buttonText:
        typeof rawBanner.buttonText === 'string'
          ? rawBanner.buttonText
          : d.promoBanner.buttonText,
      target: resolvedTarget,
      imageUrl:
        typeof rawBanner.imageUrl === 'string' ? rawBanner.imageUrl : d.promoBanner.imageUrl,
    },
    catModaSustentavel: mergeCategoryCard(obj.catModaSustentavel, d.catModaSustentavel),
    catBoutique: mergeCategoryCard(obj.catBoutique, d.catBoutique),
    catMadureira: mergeCategoryCard(obj.catMadureira, d.catMadureira),
    catKit4: mergeCategoryCard(obj.catKit4, d.catKit4),
    catLotes: mergeCategoryCard(obj.catLotes, d.catLotes),
    catFardos: mergeCategoryCard(obj.catFardos, d.catFardos),
    infoSection: {
      eyebrow: typeof rawInfo.eyebrow === 'string' ? rawInfo.eyebrow : d.infoSection.eyebrow,
      title: typeof rawInfo.title === 'string' ? rawInfo.title : d.infoSection.title,
      card1Title:
        typeof rawInfo.card1Title === 'string' ? rawInfo.card1Title : d.infoSection.card1Title,
      card1Text:
        typeof rawInfo.card1Text === 'string' ? rawInfo.card1Text : d.infoSection.card1Text,
      card2Title:
        typeof rawInfo.card2Title === 'string' ? rawInfo.card2Title : d.infoSection.card2Title,
      card2Text:
        typeof rawInfo.card2Text === 'string' ? rawInfo.card2Text : d.infoSection.card2Text,
      card3Title:
        typeof rawInfo.card3Title === 'string' ? rawInfo.card3Title : d.infoSection.card3Title,
      card3Text:
        typeof rawInfo.card3Text === 'string' ? rawInfo.card3Text : d.infoSection.card3Text,
      card4Title:
        typeof rawInfo.card4Title === 'string' ? rawInfo.card4Title : d.infoSection.card4Title,
      card4Text:
        typeof rawInfo.card4Text === 'string' ? rawInfo.card4Text : d.infoSection.card4Text,
    },
    fixedStore: {
      enabled: typeof rawFixed.enabled === 'boolean' ? rawFixed.enabled : d.fixedStore.enabled,
      eyebrow: typeof rawFixed.eyebrow === 'string' ? rawFixed.eyebrow : d.fixedStore.eyebrow,
      title: typeof rawFixed.title === 'string' ? rawFixed.title : d.fixedStore.title,
      addressLabel:
        typeof rawFixed.addressLabel === 'string'
          ? rawFixed.addressLabel
          : d.fixedStore.addressLabel,
      addressText:
        typeof rawFixed.addressText === 'string'
          ? rawFixed.addressText
          : d.fixedStore.addressText,
      hoursSummary:
        typeof rawFixed.hoursSummary === 'string'
          ? rawFixed.hoursSummary
          : d.fixedStore.hoursSummary,
      commitmentHeadline:
        typeof rawFixed.commitmentHeadline === 'string'
          ? rawFixed.commitmentHeadline
          : d.fixedStore.commitmentHeadline,
      commitmentPolicy:
        typeof rawFixed.commitmentPolicy === 'string'
          ? rawFixed.commitmentPolicy
          : d.fixedStore.commitmentPolicy,
      slots: normalizeSlots(rawFixed.slots),
    },
    community: {
      enabled:
        typeof rawCommunity.enabled === 'boolean' ? rawCommunity.enabled : d.community.enabled,
      eyebrow:
        typeof rawCommunity.eyebrow === 'string' ? rawCommunity.eyebrow : d.community.eyebrow,
      title: typeof rawCommunity.title === 'string' ? rawCommunity.title : d.community.title,
      whatsappGroupUrl:
        typeof rawCommunity.whatsappGroupUrl === 'string'
          ? rawCommunity.whatsappGroupUrl
          : d.community.whatsappGroupUrl,
      whatsappGroupTitle:
        typeof rawCommunity.whatsappGroupTitle === 'string'
          ? rawCommunity.whatsappGroupTitle
          : d.community.whatsappGroupTitle,
      whatsappGroupDesc:
        typeof rawCommunity.whatsappGroupDesc === 'string'
          ? rawCommunity.whatsappGroupDesc
          : d.community.whatsappGroupDesc,
      facebookPageUrl:
        typeof rawCommunity.facebookPageUrl === 'string'
          ? rawCommunity.facebookPageUrl
          : d.community.facebookPageUrl,
      facebookPageTitle:
        typeof rawCommunity.facebookPageTitle === 'string'
          ? rawCommunity.facebookPageTitle
          : d.community.facebookPageTitle,
      facebookPageDesc:
        typeof rawCommunity.facebookPageDesc === 'string'
          ? rawCommunity.facebookPageDesc
          : d.community.facebookPageDesc,
      pushTitle:
        typeof rawCommunity.pushTitle === 'string'
          ? rawCommunity.pushTitle
          : d.community.pushTitle,
      pushDesc:
        typeof rawCommunity.pushDesc === 'string' ? rawCommunity.pushDesc : d.community.pushDesc,
    },
    theme: resolveStorefrontTheme(rawTheme),
    contact: {
      whatsappNumber:
        typeof rawContact?.whatsappNumber === 'string' && rawContact.whatsappNumber.trim()
          ? rawContact.whatsappNumber.trim()
          : d.contact?.whatsappNumber || STORE_INFO.whatsappNumber,
      whatsappDisplay:
        typeof rawContact?.whatsappDisplay === 'string' && rawContact.whatsappDisplay.trim()
          ? rawContact.whatsappDisplay.trim()
          : d.contact?.whatsappDisplay || STORE_INFO.whatsappDisplay,
      instagramHandle:
        typeof rawContact?.instagramHandle === 'string'
          ? rawContact.instagramHandle
          : d.contact?.instagramHandle || '',
      footerNote:
        typeof rawContact?.footerNote === 'string'
          ? rawContact.footerNote
          : d.contact?.footerNote || '',
    },
    productFallbackDesc:
      typeof obj.productFallbackDesc === 'string'
        ? obj.productFallbackDesc
        : d.productFallbackDesc || '',
    availabilityNote:
      typeof obj.availabilityNote === 'string'
        ? obj.availabilityNote
        : d.availabilityNote || '',
  };
}

function sanitizeHttpsUrl(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  if (!trimmed.startsWith('https://')) return '';
  return sliceUtf8Bytes(trimmed, 300);
}

function sanitizeStorefrontForSave(draft: StorefrontConfig): StorefrontConfig {
  const merged = mergeStorefrontWithDefaults(draft);
  const sanitizeCard = (c: StorefrontCategoryCardConfig): StorefrontCategoryCardConfig => ({
    title: sliceUtf8Bytes(c.title.trim(), 60),
    subtitle: sliceUtf8Bytes(c.subtitle.trim(), 160),
    visible: Boolean(c.visible),
  });

  const cleanImageUrl =
    typeof merged.promoBanner.imageUrl === 'string' &&
    merged.promoBanner.imageUrl.trim().length <= SCHEMA_LIMITS.MEDIA_SRC_MAX_CHARS
      ? merged.promoBanner.imageUrl.trim()
      : '';

  const validSlots = (merged.fixedStore.slots || [])
    .filter((s) => /^[0-9]{2}:[0-9]{2}$/.test(s))
    .slice(0, SCHEMA_LIMITS.AGENDA_SLOTS_MAX);

  return {
    brandName:
      sliceUtf8Bytes(merged.brandName.trim() || DEFAULT_STOREFRONT_CONFIG.brandName, 60) ||
      DEFAULT_STOREFRONT_CONFIG.brandName,
    heroEyebrow: sliceUtf8Bytes(merged.heroEyebrow.trim(), 100),
    heroLocation: sliceUtf8Bytes(merged.heroLocation.trim(), 100),
    heroTitle:
      sliceUtf8Bytes(merged.heroTitle.trim() || DEFAULT_STOREFRONT_CONFIG.heroTitle, 160) ||
      DEFAULT_STOREFRONT_CONFIG.heroTitle,
    heroSubtitle: sliceUtf8Bytes(merged.heroSubtitle.trim(), 400),
    promoHighlightLeft: sliceUtf8Bytes(merged.promoHighlightLeft.trim(), 100),
    promoHighlightRight: sliceUtf8Bytes(merged.promoHighlightRight.trim(), 100),
    achadinhosEyebrow: sliceUtf8Bytes(merged.achadinhosEyebrow.trim(), 100),
    achadinhosTitle: sliceUtf8Bytes(merged.achadinhosTitle.trim(), 100),
    vitrineEyebrow: sliceUtf8Bytes(merged.vitrineEyebrow.trim(), 100),
    vitrineTitle: sliceUtf8Bytes(merged.vitrineTitle.trim(), 100),
    promoBanner: {
      enabled: Boolean(merged.promoBanner.enabled),
      badge: sliceUtf8Bytes(merged.promoBanner.badge.trim(), 50),
      title: sliceUtf8Bytes(merged.promoBanner.title.trim(), 140),
      subtitle: sliceUtf8Bytes(merged.promoBanner.subtitle.trim(), 350),
      buttonText: sliceUtf8Bytes(merged.promoBanner.buttonText.trim(), 50),
      target: VALID_BANNER_TARGETS.includes(merged.promoBanner.target)
        ? merged.promoBanner.target
        : 'disponiveis',
      imageUrl: cleanImageUrl,
    },
    catModaSustentavel: sanitizeCard(merged.catModaSustentavel),
    catBoutique: sanitizeCard(merged.catBoutique),
    catMadureira: sanitizeCard(merged.catMadureira),
    catKit4: sanitizeCard(merged.catKit4),
    catLotes: sanitizeCard(merged.catLotes),
    catFardos: sanitizeCard(merged.catFardos),
    infoSection: {
      eyebrow: sliceUtf8Bytes(merged.infoSection.eyebrow.trim(), 80),
      title: sliceUtf8Bytes(merged.infoSection.title.trim(), 120),
      card1Title: sliceUtf8Bytes(merged.infoSection.card1Title.trim(), 80),
      card1Text: sliceUtf8Bytes(merged.infoSection.card1Text.trim(), 300),
      card2Title: sliceUtf8Bytes(merged.infoSection.card2Title.trim(), 80),
      card2Text: sliceUtf8Bytes(merged.infoSection.card2Text.trim(), 300),
      card3Title: sliceUtf8Bytes(merged.infoSection.card3Title.trim(), 80),
      card3Text: sliceUtf8Bytes(merged.infoSection.card3Text.trim(), 300),
      card4Title: sliceUtf8Bytes(merged.infoSection.card4Title.trim(), 80),
      card4Text: sliceUtf8Bytes(merged.infoSection.card4Text.trim(), 300),
    },
    fixedStore: {
      enabled: Boolean(merged.fixedStore.enabled),
      eyebrow: sliceUtf8Bytes(merged.fixedStore.eyebrow.trim(), 100),
      title: sliceUtf8Bytes(merged.fixedStore.title.trim(), 140),
      addressLabel: sliceUtf8Bytes(merged.fixedStore.addressLabel.trim(), 100),
      addressText: sliceUtf8Bytes(merged.fixedStore.addressText.trim(), 300),
      hoursSummary: sliceUtf8Bytes(merged.fixedStore.hoursSummary.trim(), 160),
      commitmentHeadline: sliceUtf8Bytes(merged.fixedStore.commitmentHeadline.trim(), 100),
      commitmentPolicy: sliceUtf8Bytes(merged.fixedStore.commitmentPolicy.trim(), 800),
      slots:
        validSlots.length > 0 ? validSlots : [...DEFAULT_STOREFRONT_CONFIG.fixedStore.slots],
    },
    community: {
      enabled: Boolean(merged.community.enabled),
      eyebrow: sliceUtf8Bytes(merged.community.eyebrow.trim(), 100),
      title: sliceUtf8Bytes(merged.community.title.trim(), 140),
      whatsappGroupUrl: sanitizeHttpsUrl(merged.community.whatsappGroupUrl),
      whatsappGroupTitle: sliceUtf8Bytes(merged.community.whatsappGroupTitle.trim(), 100),
      whatsappGroupDesc: sliceUtf8Bytes(merged.community.whatsappGroupDesc.trim(), 300),
      facebookPageUrl: sanitizeHttpsUrl(merged.community.facebookPageUrl),
      facebookPageTitle: sliceUtf8Bytes(merged.community.facebookPageTitle.trim(), 100),
      facebookPageDesc: sliceUtf8Bytes(merged.community.facebookPageDesc.trim(), 300),
      pushTitle: sliceUtf8Bytes(merged.community.pushTitle.trim(), 100),
      pushDesc: sliceUtf8Bytes(merged.community.pushDesc.trim(), 300),
    },
    theme: resolveStorefrontTheme(merged.theme),
    contact: {
      whatsappNumber: (() => {
        const digits = (merged.contact?.whatsappNumber || '').replace(/\D+/g, '');
        return digits.length >= 10 && digits.length <= 15
          ? digits
          : STORE_INFO.whatsappNumber;
      })(),
      whatsappDisplay:
        sliceUtf8Bytes(
          (merged.contact?.whatsappDisplay || '').trim() || STORE_INFO.whatsappDisplay,
          30,
        ) || STORE_INFO.whatsappDisplay,
      instagramHandle: sliceUtf8Bytes((merged.contact?.instagramHandle || '').trim(), 60),
      footerNote: sliceUtf8Bytes((merged.contact?.footerNote || '').trim(), 180),
    },
    productFallbackDesc: sliceUtf8Bytes((merged.productFallbackDesc || '').trim(), 180),
    availabilityNote: sliceUtf8Bytes((merged.availabilityNote || '').trim(), 180),
  };
}

const FILTER_TABS: { id: FilterOption; label: string }[] = [
  { id: 'disponiveis', label: 'Novidades da Semana' },
  { id: 'achadinhos', label: 'Achadinhos Raros' },
  { id: 'lotes', label: 'Lotes' },
  { id: 'fardos', label: 'Fardos' },
  { id: 'perdidas', label: 'Peças que você perdeu!' },
  { id: 'kit-4-brinde', label: 'Kit 4 Peças + Brinde' },
  { id: 'boutique', label: 'Boutique' },
  { id: 'moda-sustentavel', label: 'Moda Sustentável' },
  { id: 'madureira', label: 'Madureira' },
  { id: 'vestidos', label: 'Vestidos & Macacões' },
  { id: 'blusas', label: 'Blusas & Conjuntos' },
  { id: 'destaques', label: 'Grife & Especiais' },
];

export default function App() {
  const activeLojaId = useMemo(() => getActiveLojaIdFromUrl(), []);
  const isAppGateMode = useMemo(() => isAppEntryModeFromUrl(), []);
  const [bypassAppGate, setBypassAppGate] = useState(false);
  const [authInitialized, setAuthInitialized] = useState(false);
  const cachePrefix = activeLojaId ? `loja_${activeLojaId}_` : '';
  const basePath = getLojaBasePrefix(activeLojaId);
  setMediaStoreLojaId(activeLojaId);

  const [lojaMeta, setLojaMeta] = useState<LojaMeta | null>(null);
  const [lojaNotFound, setLojaNotFound] = useState(false);
  const [isLoadingLojaMeta, setIsLoadingLojaMeta] = useState<boolean>(Boolean(activeLojaId));

  const [user, setUser] = useState<User | null>(null);
  const [isSuperAdmin, setIsSuperAdmin] = useState(false);
  const [ownedLojaId, setOwnedLojaId] = useState<string | null>(null);
  const [userCpfMasked, setUserCpfMasked] = useState<string | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [isAdminMode, setIsAdminMode] = useState(false);
  const [isAuthLoading, setIsAuthLoading] = useState(false);
  const [isCreateStoreOpen, setIsCreateStoreOpen] = useState<boolean>(() =>
    isCreateStoreModeFromUrl(),
  );
  const [isSuperAdminStoresOpen, setIsSuperAdminStoresOpen] = useState(false);
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);
  const [shareModalTarget, setShareModalTarget] = useState<{
    slug: string | null;
    name: string;
    isOwnerView: boolean;
  } | null>(null);

  const [items, setItems] = useState<Peca[]>([]);
  const [isLoadingCatalog, setIsLoadingCatalog] = useState(true);
  const [logoUrl, setLogoUrl] = useState<string>(STORE_INFO.defaultLogo);
  const [storefront, setStorefront] = useState<StorefrontConfig>(DEFAULT_STOREFRONT_CONFIG);
  const [isStorefrontEditorOpen, setIsStorefrontEditorOpen] = useState(false);
  const [storefrontEditorTab, setStorefrontEditorTab] = useState<StorefrontEditorTab>('banner');
  const [cloudSlides, setCloudSlides] = useState<Record<string, VitrineSlide>>({});
  const [isVitrineManagerOpen, setIsVitrineManagerOpen] = useState(false);

  const [activeFilter, setActiveFilter] = useState<FilterOption>('disponiveis');
  const [searchQuery, setSearchQuery] = useState('');

  const [bagSelections, setBagSelections] = useState<BagSelection[]>([]);
  const [isBagOpen, setIsBagOpen] = useState(false);

  const [isFormOpen, setIsFormOpen] = useState(false);
  const [formDefaultCategory, setFormDefaultCategory] = useState<PecaCategory>('vestidos');
  const [formDefaultBadge, setFormDefaultBadge] = useState('');
  const [editingItem, setEditingItem] = useState<Peca | null>(null);
  const [detailItem, setDetailItem] = useState<Peca | null>(null);
  const [deletingItem, setDeletingItem] = useState<Peca | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [saveMediaProgress, setSaveMediaProgress] = useState<string | null>(null);
  const [isUploadingLogo, setIsUploadingLogo] = useState(false);

  const [pendingDeepLinkId, setPendingDeepLinkId] = useState<string | null>(() => {
    if (typeof window === 'undefined') return null;
    return new URLSearchParams(window.location.search).get('peca');
  });

  const [isLoginModalOpen, setIsLoginModalOpen] = useState(false);
  const [infoPageTab, setInfoPageTab] = useState<InfoPageTab>('sobre');
  const [isInfoPageOpen, setIsInfoPageOpen] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    const p = new URLSearchParams(window.location.search).get('pagina');
    return p === 'sobre' || p === 'termos' || p === 'privacidade' || p === 'excluir-conta';
  });

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const p = new URLSearchParams(window.location.search).get('pagina');
    if (p === 'sobre' || p === 'termos' || p === 'privacidade' || p === 'excluir-conta') {
      setInfoPageTab(p);
      setIsInfoPageOpen(true);
    }
  }, []);

  const openInfoPage = (tab: InfoPageTab) => {
    setInfoPageTab(tab);
    setIsInfoPageOpen(true);
  };

  const closeInfoPage = () => {
    setIsInfoPageOpen(false);
    if (typeof window !== 'undefined' && window.location.search.includes('pagina=')) {
      const url = new URL(window.location.href);
      url.searchParams.delete('pagina');
      window.history.replaceState(null, '', url.pathname + url.search + url.hash);
    }
  };

  const [quotaExceeded, setQuotaExceeded] = useState(false);
  const [isRefreshingCatalog, setIsRefreshingCatalog] = useState(false);
  const [isUpdatingApp, setIsUpdatingApp] = useState(false);
  const [fatalError, setFatalError] = useState<Error | null>(null);

  const [pdvConfig, setPdvConfig] = useState<PdvConfig>(DEFAULT_PDV_CONFIG);
  const [isPdvModalOpen, setIsPdvModalOpen] = useState(false);
  const [freteConfig, setFreteConfig] = useState<FreteConfig>(() =>
    activeLojaId ? DEFAULT_PARTNER_FRETE_CONFIG : DEFAULT_FLAGSHIP_FRETE_CONFIG,
  );
  const [isFreteModalOpen, setIsFreteModalOpen] = useState(false);
  const [isSyncingOutbound, setIsSyncingOutbound] = useState(false);
  const [isPushingCatalog, setIsPushingCatalog] = useState(false);
  const [pdvPushProgress, setPdvPushProgress] = useState<{
    current: number;
    total: number;
  } | null>(null);
  const [pdvLastSummary, setPdvLastSummary] = useState<string | null>(null);

  const [agendaSlots, setAgendaSlots] = useState<Record<string, AgendaSlot>>({});
  const [agendamentos, setAgendamentos] = useState<Agendamento[]>([]);
  const [isAgendaModalOpen, setIsAgendaModalOpen] = useState(false);
  const [isLoadingAgendamentos, setIsLoadingAgendamentos] = useState(false);

  const [comunicados, setComunicados] = useState<Comunicado[]>([]);
  const [isPushComposerOpen, setIsPushComposerOpen] = useState(false);
  const [pushPermission, setPushPermission] = useState<NotificationPermission | 'unsupported'>(() =>
    getNotificationPermission(),
  );
  const [isPushActive, setIsPushActive] = useState<boolean>(() => isPushOptedIn());

  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null,
  );

  const showToast = (type: 'success' | 'error', text: string) => {
    setFeedback({ type, text });
  };

  useEffect(() => {
    if (!feedback) return;
    const timer = setTimeout(() => setFeedback(null), 5000);
    return () => clearTimeout(timer);
  }, [feedback]);

  useEffect(() => {
    applyStorefrontTheme(storefront.theme);
  }, [storefront.theme]);

  useEffect(() => {
    setMediaStoreLojaId(activeLojaId);
  }, [activeLojaId]);

  useEffect(() => {
    if (!activeLojaId) {
      setLojaMeta(null);
      setLojaNotFound(false);
      setIsLoadingLojaMeta(false);
      return;
    }
    let cancelled = false;
    setIsLoadingLojaMeta(true);
    const fetchLojaMeta = async () => {
      try {
        const snap = await getDoc(doc(db, 'lojas', activeLojaId));
        if (cancelled) return;
        if (snap.exists()) {
          setLojaMeta({
            id: snap.id,
            ...(snap.data() as Omit<LojaMeta, 'id'>),
          });
          setLojaNotFound(false);
        } else {
          setLojaMeta(null);
          setLojaNotFound(true);
        }
      } catch {
        if (!cancelled) {
          setLojaMeta(null);
          setLojaNotFound(true);
        }
      } finally {
        if (!cancelled) {
          setIsLoadingLojaMeta(false);
        }
      }
    };
    void fetchLojaMeta();
    return () => {
      cancelled = true;
    };
  }, [activeLojaId]);

  const storeAccess = useMemo(
    () => getLojaAccessState(activeLojaId ? lojaMeta : null),
    [activeLojaId, lojaMeta],
  );
  const isStoreLocked = Boolean(activeLojaId && lojaMeta && !storeAccess.isActive && !isSuperAdmin);

  // Monitor Firebase Auth state & verify super-admin + owned store
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);
      if (!firebaseUser) {
        setIsSuperAdmin(false);
        setOwnedLojaId(null);
        setUserCpfMasked(null);
        setIsAdmin(false);
        setIsAdminMode(false);
        setAuthInitialized(true);
        return;
      }

      const emailLower = (firebaseUser.email || '').toLowerCase();
      const isOwnerEmail = isAdminEmailAddress(emailLower);

      if (isOwnerEmail && !firebaseUser.emailVerified) {
        try {
          await firebaseUser.reload();
        } catch {
          // Ignore reload error
        }
      }

      let superFlag = false;
      if (isOwnerEmail && firebaseUser.emailVerified) {
        superFlag = true;
      } else if (isOwnerEmail && !firebaseUser.emailVerified) {
        showToast(
          'error',
          'Confirme o link enviado ao seu e-mail (ou entre com o Google) para liberar o painel.',
        );
      } else {
        try {
          const adminSnap = await getDoc(doc(db, 'admins', firebaseUser.uid));
          superFlag = adminSnap.exists() && firebaseUser.emailVerified;
        } catch {
          superFlag = false;
        }
      }
      setIsSuperAdmin(superFlag);

      try {
        const ownerSnap = await getDoc(doc(db, 'loja_owners', firebaseUser.uid));
        if (ownerSnap.exists()) {
          const data = ownerSnap.data() as { lojaId?: string };
          setOwnedLojaId(typeof data.lojaId === 'string' ? data.lojaId : null);
        } else {
          setOwnedLojaId(null);
        }
      } catch {
        setOwnedLojaId(null);
      }

      try {
        const profileSnap = await getDoc(doc(db, 'user_profiles', firebaseUser.uid));
        if (profileSnap.exists()) {
          const pData = profileSnap.data() as { cpfMasked?: string };
          setUserCpfMasked(typeof pData.cpfMasked === 'string' ? pData.cpfMasked : null);
        } else {
          setUserCpfMasked(null);
        }
      } catch {
        setUserCpfMasked(null);
      } finally {
        setAuthInitialized(true);
      }
    });
    return () => unsubscribe();
  }, []);

  // Reconcile tenant store admin permission cleanly without auth/meta race conditions
  useEffect(() => {
    if (!user) {
      setIsAdmin(false);
      setIsAdminMode(false);
      return;
    }
    const isTenantOwner = Boolean(
      activeLojaId &&
        lojaMeta &&
        lojaMeta.ownerId === user.uid &&
        user.emailVerified,
    );
    const allowed = isSuperAdmin || isTenantOwner;
    setIsAdmin(allowed);
    if (!allowed) {
      setIsAdminMode(false);
    }
  }, [user, isSuperAdmin, activeLojaId, lojaMeta]);

  // Load private PDV integration config only when authenticated as verified admin
  useEffect(() => {
    if (!user || !isAdmin) {
      setPdvConfig(DEFAULT_PDV_CONFIG);
      return;
    }
    let cancelled = false;
    const loadPdvConfig = async () => {
      try {
        const snap = await getDoc(getConfigDoc(activeLojaId, 'pdv'));
        if (cancelled || !snap.exists()) return;
        const data = snap.data() as Partial<PdvConfig>;
        setPdvConfig({
          storeId:
            typeof data.storeId === 'string' && data.storeId.trim()
              ? data.storeId.trim()
              : DEFAULT_PDV_CONFIG.storeId,
          pdvToken: typeof data.pdvToken === 'string' ? data.pdvToken : '',
          webhookUrl:
            typeof data.webhookUrl === 'string' && data.webhookUrl.trim()
              ? data.webhookUrl.trim()
              : DEFAULT_PDV_CONFIG.webhookUrl,
          outboundUrl:
            typeof data.outboundUrl === 'string' && data.outboundUrl.trim()
              ? data.outboundUrl.trim()
              : DEFAULT_PDV_CONFIG.outboundUrl,
          autoSync: typeof data.autoSync === 'boolean' ? data.autoSync : true,
          lastOutboundSyncAt:
            typeof data.lastOutboundSyncAt === 'string' ? data.lastOutboundSyncAt : undefined,
        });
      } catch {
        // Ignore read error when offline
      }
    };
    void loadPdvConfig();
    return () => {
      cancelled = true;
    };
  }, [user, isAdmin, activeLojaId]);

  useEffect(() => {
    let cancelled = false;
    const fallback = activeLojaId
      ? DEFAULT_PARTNER_FRETE_CONFIG
      : DEFAULT_FLAGSHIP_FRETE_CONFIG;
    setFreteConfig(fallback);

    const loadFreteConfig = async () => {
      try {
        const snap = await getDoc(getConfigDoc(activeLojaId, 'frete'));
        if (cancelled || !snap.exists()) return;
        const data = snap.data() as Partial<FreteConfig>;
        setFreteConfig({
          enabled: typeof data.enabled === 'boolean' ? data.enabled : fallback.enabled,
          originCep:
            typeof data.originCep === 'string'
              ? data.originCep.replace(/\D/g, '').slice(0, 8)
              : fallback.originCep,
          proxyUrl: typeof data.proxyUrl === 'string' ? data.proxyUrl.trim() : '',
        });
      } catch {
        // Keep safe defaults quietly
      }
    };
    void loadFreteConfig();
    return () => {
      cancelled = true;
    };
  }, [activeLojaId]);

  const loadCatalog = useCallback(async (forceRefresh = false) => {
    const cached = await readCacheEntry<CachedPeca[]>(`${cachePrefix}pecas`);
    if (cached?.value) {
      setItems(deserializePecas(cached.value));
      setIsLoadingCatalog(false);
      if (!forceRefresh && cached.value.length > 0 && Date.now() - cached.updatedAt < PECAS_CACHE_TTL_MS) {
        return;
      }
    }

    try {
      const q = query(
        getPecasCollection(activeLojaId),
        where('category', 'in', [...SCHEMA_LIMITS.ALLOWED_CATEGORIES]),
        limit(120),
      );
      const snapshot = await getDocs(q);
      const fetched = snapshot.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<Peca, 'id'>),
      }));

      fetched.sort((a, b) => {
        const aTime = a.createdAt?.toMillis?.() ?? 0;
        const bTime = b.createdAt?.toMillis?.() ?? 0;
        return bTime - aTime;
      });

      setItems(fetched);
      setIsLoadingCatalog(false);
      setQuotaExceeded(false);
      await writeCacheEntry(`${cachePrefix}pecas`, serializePecas(fetched));
    } catch (error) {
      setIsLoadingCatalog(false);
      if (isFirestoreQuotaError(error)) {
        setQuotaExceeded(true);
        return;
      }
      if (isFirestorePermissionError(error)) {
        try {
          handleFirestoreError(error, OperationType.LIST, `${basePath}pecas`);
        } catch (wrapped) {
          setFatalError(wrapped as Error);
        }
        return;
      }
      if (!cached?.value) {
        setFeedback({
          type: 'error',
          text: 'Não foi possível carregar as peças agora. Verifique sua conexão e tente atualizar.',
        });
      }
    }
  }, [activeLojaId, cachePrefix, basePath]);

  const loadConfig = useCallback(async (forceRefresh = false) => {
    const [cachedLogo, cachedStorefront] = await Promise.all([
      readCacheEntry<string>(`${cachePrefix}logo`),
      readCacheEntry<StorefrontConfig>(`${cachePrefix}storefront`),
    ]);

    const normalizeLogo = (url?: string | null) => {
      if (!activeLojaId && (!url || url.includes('logo_denise_jesus_1796219655404.jpg'))) {
        return STORE_INFO.defaultLogo;
      }
      return url || STORE_INFO.defaultLogo;
    };

    if (cachedLogo?.value) {
      setLogoUrl(normalizeLogo(cachedLogo.value));
    }
    if (cachedStorefront?.value) {
      setStorefront(mergeStorefrontWithDefaults(cachedStorefront.value));
    }

    if (
      !forceRefresh &&
      cachedLogo?.value &&
      cachedStorefront?.value &&
      Date.now() - cachedLogo.updatedAt < LOGO_CACHE_TTL_MS &&
      Date.now() - cachedStorefront.updatedAt < LOGO_CACHE_TTL_MS
    ) {
      return;
    }

    try {
      const snapshot = await getDoc(getConfigDoc(activeLojaId, 'loja'));
      const data = snapshot.exists() ? snapshot.data() : null;
      const resolvedLogo =
        typeof data?.logoUrl === 'string' && data.logoUrl.length > 0
          ? normalizeLogo(data.logoUrl)
          : STORE_INFO.defaultLogo;
      const resolvedStorefront = mergeStorefrontWithDefaults(data?.storefront);
      setLogoUrl(resolvedLogo);
      setStorefront(resolvedStorefront);
      await Promise.all([
        writeCacheEntry(`${cachePrefix}logo`, resolvedLogo),
        writeCacheEntry(`${cachePrefix}storefront`, resolvedStorefront),
      ]);
    } catch (error) {
      if (isFirestoreQuotaError(error)) {
        setQuotaExceeded(true);
        return;
      }
      if (isFirestorePermissionError(error)) {
        try {
          handleFirestoreError(error, OperationType.GET, `${basePath}config/loja`);
        } catch (wrapped) {
          setFatalError(wrapped as Error);
        }
      }
    }
  }, [activeLojaId, cachePrefix, basePath]);

  const loadVitrine = useCallback(async (forceRefresh = false) => {
    const cached = await readCacheEntry<CachedVitrineSlides['slides']>(`${cachePrefix}vitrine`);
    if (cached?.value) {
      setCloudSlides(deserializeVitrineSlides(cached.value));
      if (!forceRefresh && Date.now() - cached.updatedAt < VITRINE_CACHE_TTL_MS) {
        return;
      }
    }

    try {
      const q = query(
        getVitrineCollection(activeLojaId),
        where('order', '>=', 1),
        where('order', '<=', 10),
        limit(10),
      );
      const snapshot = await getDocs(q);
      const mapped: Record<string, VitrineSlide> = {};
      snapshot.docs.forEach((d) => {
        const data = d.data() as Omit<VitrineSlide, 'id'>;
        mapped[d.id] = {
          id: d.id as VitrineSlotId,
          ...data,
          isDefault: false,
        };
      });
      setCloudSlides(mapped);
      await writeCacheEntry(`${cachePrefix}vitrine`, serializeVitrineSlides(mapped));
    } catch (error) {
      if (isFirestoreQuotaError(error)) {
        setQuotaExceeded(true);
        return;
      }
      if (isFirestorePermissionError(error)) {
        try {
          handleFirestoreError(error, OperationType.LIST, `${basePath}vitrine`);
        } catch (wrapped) {
          setFatalError(wrapped as Error);
        }
      }
    }
  }, [activeLojaId, cachePrefix, basePath]);

  const loadAgendaSlots = useCallback(async () => {
    try {
      const q = query(
        getAgendaSlotsCollection(activeLojaId),
        where('status', 'in', ['pending', 'confirmed', 'blocked']),
        limit(120),
      );
      const snapshot = await getDocs(q);
      const mapped: Record<string, AgendaSlot> = {};
      snapshot.docs.forEach((d) => {
        mapped[d.id] = {
          id: d.id,
          ...(d.data() as Omit<AgendaSlot, 'id'>),
        };
      });
      setAgendaSlots(mapped);
    } catch (error) {
      if (isFirestoreQuotaError(error)) {
        setQuotaExceeded(true);
      }
    }
  }, [activeLojaId]);

  const loadAgendamentos = useCallback(async () => {
    if (!auth.currentUser || !isAdmin) return;
    setIsLoadingAgendamentos(true);
    try {
      const q = query(getAgendamentosCollection(activeLojaId), limit(120));
      const snapshot = await getDocs(q);
      const list = snapshot.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<Agendamento, 'id'>),
      }));
      setAgendamentos(list);
    } catch (error) {
      if (isFirestoreQuotaError(error)) {
        setQuotaExceeded(true);
      } else if (isFirestorePermissionError(error)) {
        try {
          handleFirestoreError(error, OperationType.LIST, `${basePath}agendamentos`);
        } catch (wrapped) {
          showToast('error', formatSaveErrorMessage(wrapped));
        }
      }
    } finally {
      setIsLoadingAgendamentos(false);
    }
  }, [isAdmin, activeLojaId, basePath]);

  const loadComunicados = useCallback(async () => {
    try {
      const q = query(
        getComunicadosCollection(activeLojaId),
        where('tag', 'in', ['novidades', 'comunicado', 'promocao']),
        limit(10),
      );
      const snapshot = await getDocs(q);
      const list = snapshot.docs
        .map((d) => ({
          id: d.id,
          ...(d.data() as Omit<Comunicado, 'id'>),
        }))
        .sort((a, b) => (b.createdAt?.toMillis?.() ?? 0) - (a.createdAt?.toMillis?.() ?? 0));
      setComunicados(list);

      const newest = list[0];
      if (newest && !activeLojaId) {
        const lastSeen = getLastSeenComunicadoId();
        if (newest.id !== lastSeen) {
          setLastSeenComunicadoId(newest.id);
          if (isPushOptedIn()) {
            void triggerStoreNotification(newest.title, newest.body, newest.targetHash);
          }
        }
      }
    } catch (error) {
      if (isFirestoreQuotaError(error)) {
        setQuotaExceeded(true);
      }
    }
  }, [activeLojaId]);

  // Load catalog, store logo, showcase slides, public schedule slots, and comunicados
  useEffect(() => {
    void loadCatalog(false);
    void loadConfig(false);
    void loadVitrine(false);
    void loadAgendaSlots();
    void loadComunicados();
  }, [loadCatalog, loadConfig, loadVitrine, loadAgendaSlots, loadComunicados]);

  // Register Service Worker & handle notification click hash navigation + visibility sync
  useEffect(() => {
    void registerBrechoServiceWorker();

    const handleSwMessage = (event: MessageEvent) => {
      if (event.data?.type === 'NAVIGATE_HASH' && typeof event.data.hash === 'string') {
        const targetId = event.data.hash.replace(/^#/, '');
        const el = document.getElementById(targetId);
        if (el) {
          el.scrollIntoView({ behavior: 'smooth' });
        }
      }
    };

    if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
      navigator.serviceWorker.addEventListener('message', handleSwMessage);
    }

    let lastCheck = Date.now();
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible' && Date.now() - lastCheck > 60000) {
        lastCheck = Date.now();
        void loadComunicados();
      }
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
        navigator.serviceWorker.removeEventListener('message', handleSwMessage);
      }
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [loadComunicados]);

  useEffect(() => {
    if (user && isAdmin && isAdminMode) {
      void loadAgendamentos();
    } else {
      setAgendamentos([]);
    }
  }, [user, isAdmin, isAdminMode, loadAgendamentos]);

  // Open piece directly when arriving from a WhatsApp ?peca= link
  useEffect(() => {
    if (isLoadingCatalog || !pendingDeepLinkId) return;
    const targetId = pendingDeepLinkId;
    const match = items.find((i) => i.id === targetId);
    if (match) {
      setPendingDeepLinkId(null);
      setDetailItem(match);
      return;
    }

    let cancelled = false;
    const fetchMissingPeca = async () => {
      try {
        const snap = await getDoc(getPecaDoc(activeLojaId, targetId));
        if (cancelled) return;
        setPendingDeepLinkId(null);
        if (snap.exists()) {
          const single = {
            id: snap.id,
            ...(snap.data() as Omit<Peca, 'id'>),
          };
          setDetailItem(single);
          setItems((prev) => (prev.some((i) => i.id === single.id) ? prev : [single, ...prev]));
        } else {
          showToast('error', 'A peça deste link já foi removida da vitrine.');
        }
      } catch (err) {
        if (cancelled) return;
        setPendingDeepLinkId(null);
        if (isFirestoreQuotaError(err)) {
          setQuotaExceeded(true);
          showToast(
            'error',
            'O limite diário gratuito do banco de dados foi atingido hoje. Tente novamente após a virada da cota.',
          );
        } else {
          showToast('error', 'A peça deste link já foi removida da vitrine.');
        }
      }
    };
    void fetchMissingPeca();
    return () => {
      cancelled = true;
    };
  }, [isLoadingCatalog, pendingDeepLinkId, items, activeLojaId]);

  const activeVitrineSlides = useMemo(() => {
    const merged: VitrineSlide[] = [];
    const showSoldSlides = isAdminMode && isAdmin;
    VITRINE_SLOT_IDS.forEach((slotId) => {
      const cloud = cloudSlides[slotId];
      const fallback = !activeLojaId
        ? DEFAULT_VITRINE_SLIDES.find((s) => s.id === slotId)
        : undefined;
      if (cloud) {
        if (cloud.visible !== false && cloud.imageUrl && (showSoldSlides || !cloud.sold)) {
          merged.push(cloud);
        }
      } else if (fallback && (showSoldSlides || !fallback.sold)) {
        merged.push(fallback);
      }
    });
    return merged.sort((a, b) => a.order - b.order);
  }, [cloudSlides, isAdminMode, isAdmin, activeLojaId]);

  const achadinhosItems = useMemo(
    () =>
      items.filter((item) => {
        if (getPecaAvailability(item).isFullySold) return false;
        return (
          item.category === 'achadinhos' ||
          (item.badgeText || '').toLowerCase().includes('achadinho')
        );
      }),
    [items],
  );

  // Keep bag in sync with available items and available parts
  useEffect(() => {
    setBagSelections((prev) =>
      prev
        .map((sel) => {
          const item = items.find((i) => i.id === sel.pecaId);
          if (!item) return null;
          const availability = getPecaAvailability(item);
          if (availability.isFullySold) return null;
          if (!availability.isSet || !sel.selectedPartIds) return sel;
          const validPartIds = sel.selectedPartIds.filter((pid) =>
            availability.availableParts.some((p) => p.id === pid),
          );
          if (validPartIds.length === 0) return null;
          return { pecaId: sel.pecaId, selectedPartIds: validPartIds };
        })
        .filter((s): s is BagSelection => s !== null),
    );
  }, [items]);

  const bagItems = useMemo<ResolvedBagItem[]>(() => {
    return bagSelections
      .map((sel) => {
        const peca = items.find((i) => i.id === sel.pecaId);
        if (!peca) return null;
        const availability = getPecaAvailability(peca);
        if (availability.isFullySold) return null;

        if (!availability.isSet) {
          return {
            peca,
            isSet: false,
            isFullSet: false,
            selectedParts: [],
            displaySize: peca.size,
            displayPrice: peca.price,
            pieceCount: 1,
            weightKg: getPecaWeightKg(peca, 1).kg,
            packageDims: getPecaPackageDimensions(peca),
          };
        }

        const chosenParts = sel.selectedPartIds
          ? availability.availableParts.filter((p) => sel.selectedPartIds!.includes(p.id))
          : availability.availableParts;

        if (chosenParts.length === 0) return null;

        const isFullSet =
          !availability.isPartiallySold &&
          chosenParts.length === availability.parts.length;

        const displayPrice = isFullSet
          ? peca.price
          : sumPartsPrice(chosenParts) || peca.price;

        const entry: ResolvedBagItem = {
          peca,
          isSet: true,
          isFullSet,
          selectedParts: chosenParts,
          displaySize: peca.size,
          displayPrice,
          pieceCount: chosenParts.length,
          weightKg: isFullSet
            ? getPecaWeightKg(peca, chosenParts.length).kg
            : Number((chosenParts.length * 0.35).toFixed(2)),
          ...(isFullSet ? { packageDims: getPecaPackageDimensions(peca) } : {}),
        };
        return entry;
      })
      .filter((entry): entry is ResolvedBagItem => entry !== null);
  }, [items, bagSelections]);

  const bagTotalPieces = useMemo(
    () => bagItems.reduce((sum, entry) => sum + entry.pieceCount, 0),
    [bagItems],
  );

  const bagTotalWeightKg = useMemo(
    () => Number(bagItems.reduce((sum, entry) => sum + entry.weightKg, 0).toFixed(2)),
    [bagItems],
  );

  const bagPackageDims = useMemo(
    () => combineBagPackageDimensions(bagItems),
    [bagItems],
  );

  const availableCount = useMemo(
    () => items.filter((i) => !getPecaAvailability(i).isFullySold).length,
    [items],
  );

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return items.filter((item) => {
      const availability = getPecaAvailability(item);
      if (activeFilter === 'perdidas') {
        if (!availability.isFullySold) return false;
      } else {
        if (availability.isFullySold) return false;
        if (activeFilter !== 'disponiveis' && item.category !== activeFilter) {
          return false;
        }
      }
      if (!q) return true;
      const partsMatch = (item.parts || []).some(
        (p) => p.name.toLowerCase().includes(q) || (p.size || '').toLowerCase().includes(q),
      );
      const stockMatch = (item.stockBySize || []).some(
        (s) => s.qty > 0 && s.size.toLowerCase().includes(q),
      );
      return (
        item.title.toLowerCase().includes(q) ||
        item.size.toLowerCase().includes(q) ||
        (item.desc || '').toLowerCase().includes(q) ||
        (item.badgeText || '').toLowerCase().includes(q) ||
        partsMatch ||
        stockMatch
      );
    });
  }, [items, activeFilter, searchQuery]);

  const handleToggleAdmin = () => {
    if (isAdminMode) {
      setIsAdminMode(false);
      return;
    }

    if (user && isAdmin) {
      void user.getIdToken(false).catch(() => undefined);
      setIsAdminMode(true);
      return;
    }

    setIsLoginModalOpen(true);
  };

  const mapAuthErrorMessage = (err: unknown): string => {
    const code = (err as { code?: string })?.code || '';
    const msg = err instanceof Error ? err.message : '';
    if (code === 'auth/operation-not-allowed' || msg.includes('operation-not-allowed')) {
      return 'O login por E-mail e Senha ainda precisa ser ativado no Firebase Console (Authentication → Sign-in method → E-mail/senha). Enquanto isso, entre pela aba Google.';
    }
    if (
      code === 'auth/invalid-credential' ||
      code === 'auth/wrong-password' ||
      code === 'auth/user-not-found'
    ) {
      return 'E-mail ou senha incorretos. Se for seu primeiro acesso, toque em "Primeiro acesso? Criar senha".';
    }
    if (code === 'auth/email-already-in-use') {
      return 'Este e-mail já possui uma conta cadastrada. Toque em "Voltar para Entrar" ou use "Esqueci a senha" (ou entre pela aba Google).';
    }
    if (code === 'auth/weak-password') {
      return 'A senha é muito fraca. Escolha pelo menos 6 caracteres.';
    }
    if (code === 'auth/invalid-email') {
      return 'Digite um endereço de e-mail válido.';
    }
    if (code === 'auth/too-many-requests') {
      return 'Muitas tentativas em sequência. Aguarde alguns minutos e tente novamente.';
    }
    if (code === 'auth/network-request-failed') {
      return 'Sem conexão com a internet. Verifique sua rede e tente novamente.';
    }
    return 'Não foi possível concluir o acesso agora. Tente novamente.';
  };

  const finalizeSignedInUser = async (signedUser: User): Promise<string | null> => {
    await signedUser.getIdToken(true);
    const matchesOwner = isAdminEmailAddress(signedUser.email) && signedUser.emailVerified;

    let hasAdminDoc = false;
    if (!matchesOwner && signedUser.emailVerified) {
      try {
        const snap = await getDoc(doc(db, 'admins', signedUser.uid));
        hasAdminDoc = snap.exists();
      } catch {
        hasAdminDoc = false;
      }
    }

    const superFlag = matchesOwner || hasAdminDoc;
    const isTenantOwner = Boolean(
      activeLojaId &&
        lojaMeta &&
        lojaMeta.ownerId === signedUser.uid &&
        signedUser.emailVerified,
    );

    setUser(signedUser);
    setIsSuperAdmin(superFlag);

    try {
      const ownerSnap = await getDoc(doc(db, 'loja_owners', signedUser.uid));
      if (ownerSnap.exists()) {
        const data = ownerSnap.data() as { lojaId?: string };
        setOwnedLojaId(typeof data.lojaId === 'string' ? data.lojaId : null);
      } else {
        setOwnedLojaId(null);
      }
    } catch {
      setOwnedLojaId(null);
    }

    if (superFlag || isTenantOwner) {
      setIsAdmin(true);
      setIsAdminMode(true);
      setIsLoginModalOpen(false);
      showToast('success', 'Modo Gerenciar Loja ativado!');
      return null;
    }

    setIsAdmin(false);
    setIsAdminMode(false);
    return null;
  };

  const handleSignInGoogleFromModal = async (): Promise<string | null> => {
    setIsAuthLoading(true);
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      return await finalizeSignedInUser(cred.user);
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      if (msg.includes('popup-closed-by-user')) {
        return null;
      }
      return 'Não foi possível concluir o login Google. Tente novamente.';
    } finally {
      setIsAuthLoading(false);
    }
  };

  const handleSignInEmailFromModal = async (
    identifier: string,
    password: string,
  ): Promise<string | null> => {
    setIsAuthLoading(true);
    try {
      let targetEmail = identifier.trim().toLowerCase();
      if (!targetEmail.includes('@')) {
        if (!isValidCpf(targetEmail)) {
          return 'Digite um e-mail válido ou um CPF válido com 11 dígitos.';
        }
        const cpfHash = await hashCpf(targetEmail);
        const lookupSnap = await getDoc(doc(db, 'cpf_lookup', cpfHash));
        if (!lookupSnap.exists()) {
          return 'Não encontramos uma conta com este CPF. Entre com seu e-mail ou crie seu cadastro com CPF.';
        }
        const foundEmail = (lookupSnap.data() as { email?: string }).email;
        if (!foundEmail) {
          return 'Não foi possível localizar o e-mail vinculado a este CPF.';
        }
        targetEmail = foundEmail.trim().toLowerCase();
      }

      const cred = await signInWithEmailAndPassword(auth, targetEmail, password);
      if (!cred.user.emailVerified) {
        try {
          await cred.user.reload();
        } catch {
          // Ignore reload error
        }
      }
      return await finalizeSignedInUser(cred.user);
    } catch (err) {
      return mapAuthErrorMessage(err);
    } finally {
      setIsAuthLoading(false);
    }
  };

  const handleCreateEmailAccountFromModal = async (payload: {
    fullName?: string;
    email: string;
    cpf: string;
    password: string;
  }): Promise<{ error?: string; warning?: string } | null> => {
    setIsAuthLoading(true);
    try {
      const cleanEmail = payload.email.trim().toLowerCase();
      const emailPrefix = cleanEmail.split('@')[0] || 'Usuário';
      const rawName = (payload.fullName?.trim() || emailPrefix).slice(0, 80);
      const cleanName = rawName.length >= 2 ? rawName : 'Usuário';
      if (!isValidCpf(payload.cpf)) {
        return { error: 'Digite um CPF válido com 11 dígitos.' };
      }

      const cpfHash = await hashCpf(payload.cpf);
      const existingCpf = await getDoc(doc(db, 'cpf_lookup', cpfHash));
      if (existingCpf.exists()) {
        return {
          error:
            'Este CPF já está cadastrado. Volte para Entrar ou use "Esqueci a senha (CPF)" para recuperar seu acesso.',
        };
      }

      const cred = await createUserWithEmailAndPassword(auth, cleanEmail, payload.password);
      const cpfMasked = maskCpfDisplay(payload.cpf);
      const maskedEmail = maskEmail(cleanEmail);

      let profileWarning: string | undefined;
      try {
        const batch = writeBatch(db);
        batch.set(doc(db, 'cpf_lookup', cpfHash), {
          uid: cred.user.uid,
          email: cleanEmail,
          maskedEmail,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        batch.set(doc(db, 'user_profiles', cred.user.uid), {
          uid: cred.user.uid,
          fullName: cleanName,
          email: cleanEmail,
          cpfHash,
          cpfMasked,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        await batch.commit();
        setUserCpfMasked(cpfMasked);
      } catch {
        profileWarning =
          'Conta criada! Confirme o e-mail enviado e, ao entrar, vincule seu CPF novamente dentro do painel de login.';
      }

      try {
        await sendEmailVerification(cred.user);
      } catch {
        // User can resend from the banner if needed
      }

      await finalizeSignedInUser(cred.user);
      return profileWarning ? { warning: profileWarning } : null;
    } catch (err) {
      return { error: mapAuthErrorMessage(err) };
    } finally {
      setIsAuthLoading(false);
    }
  };

  const handleResetPasswordFromModal = async (email: string): Promise<string | null> => {
    setIsAuthLoading(true);
    try {
      await sendPasswordResetEmail(auth, email);
      return null;
    } catch (err) {
      return mapAuthErrorMessage(err);
    } finally {
      setIsAuthLoading(false);
    }
  };

  const handleResetPasswordByCpfFromModal = async (
    cpf: string,
  ): Promise<{ error?: string; maskedEmail?: string }> => {
    setIsAuthLoading(true);
    try {
      if (!isValidCpf(cpf)) {
        return { error: 'Digite um CPF válido com 11 dígitos.' };
      }
      const cpfHash = await hashCpf(cpf);
      const lookupSnap = await getDoc(doc(db, 'cpf_lookup', cpfHash));
      if (!lookupSnap.exists()) {
        return {
          error:
            'Não encontramos uma conta vinculada a este CPF. Tente recuperar pelo e-mail ou crie seu cadastro com CPF.',
        };
      }
      const data = lookupSnap.data() as { email?: string; maskedEmail?: string };
      if (!data.email) {
        return { error: 'Não foi possível localizar o e-mail desta conta.' };
      }
      await sendPasswordResetEmail(auth, data.email);
      return { maskedEmail: data.maskedEmail || maskEmail(data.email) };
    } catch (err) {
      return { error: mapAuthErrorMessage(err) };
    } finally {
      setIsAuthLoading(false);
    }
  };

  const handleLinkCpfFromModal = async (
    cpf: string,
    fullName?: string,
  ): Promise<{ error?: string; cpfMasked?: string }> => {
    const activeUser = auth.currentUser;
    if (!activeUser || !activeUser.email) {
      return { error: 'Entre na sua conta primeiro para vincular o CPF.' };
    }
    if (!isValidCpf(cpf)) {
      return { error: 'Digite um CPF válido com 11 dígitos.' };
    }
    try {
      const cleanEmail = activeUser.email.trim().toLowerCase();
      const cpfHash = await hashCpf(cpf);
      const cpfMasked = maskCpfDisplay(cpf);
      const maskedEmail = maskEmail(cleanEmail);

      const lookupSnap = await getDoc(doc(db, 'cpf_lookup', cpfHash));
      if (lookupSnap.exists()) {
        const ownerUid = (lookupSnap.data() as { uid?: string }).uid;
        if (ownerUid && ownerUid !== activeUser.uid) {
          return { error: 'Este CPF já está vinculado a outra conta.' };
        }
      }

      const profileRef = doc(db, 'user_profiles', activeUser.uid);
      const profileSnap = await getDoc(profileRef);
      const existingData = profileSnap.exists()
        ? (profileSnap.data() as { fullName?: string; cpfHash?: string; createdAt?: Timestamp })
        : null;

      const safeName = (
        fullName?.trim() ||
        existingData?.fullName ||
        activeUser.displayName ||
        cleanEmail.split('@')[0]
      ).slice(0, 80);

      const batch = writeBatch(db);
      if (existingData?.cpfHash && existingData.cpfHash !== cpfHash) {
        batch.delete(doc(db, 'cpf_lookup', existingData.cpfHash));
      }

      const lookupRef = doc(db, 'cpf_lookup', cpfHash);
      if (lookupSnap.exists()) {
        batch.update(lookupRef, {
          email: cleanEmail,
          maskedEmail,
          updatedAt: serverTimestamp(),
        });
      } else {
        batch.set(lookupRef, {
          uid: activeUser.uid,
          email: cleanEmail,
          maskedEmail,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }

      if (profileSnap.exists() && existingData?.createdAt) {
        batch.update(profileRef, {
          fullName: safeName.length >= 2 ? safeName : 'Usuário',
          cpfHash,
          cpfMasked,
          updatedAt: serverTimestamp(),
        });
      } else {
        batch.set(profileRef, {
          uid: activeUser.uid,
          fullName: safeName.length >= 2 ? safeName : 'Usuário',
          email: cleanEmail,
          cpfHash,
          cpfMasked,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }

      await batch.commit();
      setUserCpfMasked(cpfMasked);
      return { cpfMasked };
    } catch {
      return { error: 'Não foi possível salvar o CPF agora. Tente novamente.' };
    }
  };

  const handleResendVerificationFromModal = async (): Promise<string | null> => {
    const activeUser = auth.currentUser;
    if (!activeUser) {
      return 'Entre novamente com seu e-mail e senha para reenviar a confirmação.';
    }
    try {
      await sendEmailVerification(activeUser);
      return null;
    } catch (err) {
      return mapAuthErrorMessage(err);
    }
  };

  const handleRefreshVerificationFromApp = async (): Promise<boolean> => {
    const activeUser = auth.currentUser;
    if (!activeUser) return false;
    try {
      await activeUser.reload();
      await activeUser.getIdToken(true);
      if (activeUser.emailVerified) {
        await finalizeSignedInUser(activeUser);
        return true;
      }
      return false;
    } catch {
      return false;
    }
  };

  const handleSignOut = async () => {
    await signOut(auth);
    setIsAdminMode(false);
    setIsAdmin(false);
    setIsSuperAdmin(false);
    setOwnedLojaId(null);
    setUserCpfMasked(null);
    setPdvConfig(DEFAULT_PDV_CONFIG);
    showToast('success', 'Sessão de gerenciamento encerrada.');
  };

  const handleSignOutAndOpenLogin = async () => {
    await handleSignOut();
    setIsLoginModalOpen(true);
  };

  const notifyPdvPieceEvent = useCallback(
    async (event: PdvWebhookEvent, peca: Peca) => {
      if (!pdvConfig.autoSync || !pdvConfig.pdvToken.trim()) return;
      const result = await sendPdvWebhook(pdvConfig, event, peca);
      if (result.ok) {
        setPdvLastSummary(`PDV sincronizado (${event}) para "${peca.title}".`);
      } else if (!result.skipped && result.message) {
        setPdvLastSummary(`Aviso PDV: ${result.message}`);
        showToast('error', `Peça salva na vitrine, mas o PDV avisou: ${result.message}`);
      }
    },
    [pdvConfig],
  );

  const handleSavePdvConfig = async (nextConfig: PdvConfig) => {
    const activeUser = auth.currentUser || user;
    if (!activeUser || !isAdmin) {
      throw new Error('Entre como administradora para salvar as configurações do PDV.');
    }
    try {
      await setDoc(getConfigDoc(activeLojaId, 'pdv'), {
        storeId: nextConfig.storeId.trim(),
        pdvToken: nextConfig.pdvToken.trim(),
        webhookUrl: nextConfig.webhookUrl.trim(),
        outboundUrl: nextConfig.outboundUrl.trim(),
        autoSync: Boolean(nextConfig.autoSync),
        ...(nextConfig.lastOutboundSyncAt
          ? { lastOutboundSyncAt: nextConfig.lastOutboundSyncAt }
          : {}),
        updatedBy: activeUser.uid,
        updatedAt: serverTimestamp(),
      });
      setPdvConfig(nextConfig);
      showToast('success', 'Token e configurações do PDV salvos!');
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.WRITE, `${basePath}config/pdv`);
      } catch (wrappedErr) {
        throw new Error(formatSaveErrorMessage(wrappedErr));
      }
    }
  };

  const handleSaveFreteConfig = async (nextConfig: FreteConfig) => {
    const activeUser = auth.currentUser || user;
    if (!activeUser || !isAdmin) {
      throw new Error('Entre como proprietária da loja para salvar as configurações de frete.');
    }
    try {
      await setDoc(getConfigDoc(activeLojaId, 'frete'), {
        enabled: Boolean(nextConfig.enabled),
        originCep: nextConfig.originCep.replace(/\D/g, '').slice(0, 8),
        proxyUrl: nextConfig.proxyUrl.trim(),
        updatedBy: activeUser.uid,
        updatedAt: serverTimestamp(),
      });
      setFreteConfig({
        enabled: Boolean(nextConfig.enabled),
        originCep: nextConfig.originCep.replace(/\D/g, '').slice(0, 8),
        proxyUrl: nextConfig.proxyUrl.trim(),
      });
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.WRITE, `${basePath}config/frete`);
      } catch (wrappedErr) {
        throw new Error(formatSaveErrorMessage(wrappedErr));
      }
    }
  };

  const handleSyncPdvOutbound = async (overrideConfig?: PdvConfig) => {
    if (!user || !isAdmin || isSyncingOutbound) return;
    const activeConfig = overrideConfig || pdvConfig;
    if (!activeConfig.pdvToken.trim()) {
      setIsPdvModalOpen(true);
      showToast('error', 'Cole o Token X-Brecho-Token gerado no PDV para sincronizar as baixas.');
      return;
    }

    setIsSyncingOutbound(true);
    try {
      const response = await fetchPdvOutboundSales(activeConfig);
      if (!response.ok) {
        const errMsg = response.message || 'Não foi possível buscar as baixas do PDV.';
        setPdvLastSummary(errMsg);
        showToast('error', errMsg);
        return;
      }

      if (response.records.length === 0) {
        const summary = 'Nenhuma baixa pendente da loja física no momento.';
        setPdvLastSummary(summary);
        showToast('success', summary);
        return;
      }

      let updatedCount = 0;
      const workingItems = [...items];

      for (const record of response.records) {
        const idx = workingItems.findIndex((candidate) => {
          const matched = matchPdvRecordToPeca(record, [candidate]);
          return Boolean(matched);
        });
        if (idx === -1) continue;

        const target = workingItems[idx];
        const availability = getPecaAvailability(target);
        if (availability.isFullySold) continue;

        if (availability.isSet) {
          const targetPartName = (record.partName || '').trim().toLowerCase();
          const targetPartId = (record.partId || '').trim();
          const hasSpecificPart = Boolean(targetPartName || targetPartId);

          const nextParts = availability.parts.map((p, pIdx) => {
            const matchesPart =
              (targetPartId && p.id === targetPartId) ||
              (targetPartName && p.name.trim().toLowerCase() === targetPartName);
            return {
              id: (p.id && p.id.trim().slice(0, 128)) || `parte_${pIdx}`,
              name: p.name.trim().slice(0, SCHEMA_LIMITS.PART_NAME_MAX) || `Peça ${pIdx + 1}`,
              size: (p.size || '').trim().slice(0, SCHEMA_LIMITS.PART_SIZE_MAX),
              desc: (p.desc || '').trim().slice(0, SCHEMA_LIMITS.PART_DESC_MAX),
              price: p.price.trim().slice(0, SCHEMA_LIMITS.PART_PRICE_MAX) || 'R$ 10,00',
              sold: hasSpecificPart ? (matchesPart ? true : Boolean(p.sold)) : true,
            };
          });
          const nextAllSold = nextParts.every((p) => p.sold);

          await updateDoc(getPecaDoc(activeLojaId, target.id), {
            parts: nextParts,
            sold: nextAllSold,
            updatedAt: serverTimestamp(),
          });
          workingItems[idx] = {
            ...target,
            parts: nextParts,
            sold: nextAllSold,
            updatedAt: Timestamp.now(),
          };
          updatedCount += 1;
        } else {
          await updateDoc(getPecaDoc(activeLojaId, target.id), {
            sold: true,
            updatedAt: serverTimestamp(),
          });
          workingItems[idx] = {
            ...target,
            sold: true,
            updatedAt: Timestamp.now(),
          };
          updatedCount += 1;
        }
      }

      if (updatedCount > 0) {
        setItems(workingItems);
        void writeCacheEntry(`${cachePrefix}pecas`, serializePecas(workingItems));
      }

      const nowIso = new Date().toISOString();
      const updatedCfg: PdvConfig = { ...activeConfig, lastOutboundSyncAt: nowIso };
      setPdvConfig(updatedCfg);
      try {
        await handleSavePdvConfig(updatedCfg);
      } catch {
        // Non-blocking timestamp update
      }

      const summary =
        updatedCount > 0
          ? `${updatedCount} peça(s) marcada(s) como vendida(s) pelo balcão do PDV!`
          : `PDV consultado (${response.records.length} registro(s)): nenhuma peça nova para dar baixa.`;
      setPdvLastSummary(summary);
      showToast('success', summary);
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.UPDATE, `${basePath}pecas`);
      } catch (wrappedErr) {
        const msg = formatSaveErrorMessage(wrappedErr);
        setPdvLastSummary(msg);
        showToast('error', msg);
      }
    } finally {
      setIsSyncingOutbound(false);
    }
  };

  const handlePushCatalogToPdv = async (overrideConfig?: PdvConfig) => {
    if (!user || !isAdmin || isPushingCatalog) return;
    const activeConfig = overrideConfig || pdvConfig;
    if (!activeConfig.pdvToken.trim()) {
      showToast('error', 'Cole o Token X-Brecho-Token antes de enviar o catálogo.');
      return;
    }
    if (items.length === 0) return;

    setIsPushingCatalog(true);
    setPdvPushProgress({ current: 0, total: items.length });
    let sentOk = 0;
    let firstError = '';

    try {
      for (let i = 0; i < items.length; i++) {
        const piece = items[i];
        setPdvPushProgress({ current: i + 1, total: items.length });
        const availability = getPecaAvailability(piece);
        const event: PdvWebhookEvent = availability.isFullySold ? 'piece.sold' : 'piece.created';
        const res = await sendPdvWebhook(activeConfig, event, piece);
        if (res.ok) {
          sentOk += 1;
        } else if (!firstError && res.message) {
          firstError = res.message;
        }
      }
      if (sentOk === items.length) {
        const msg = `Todas as ${sentOk} peças foram enviadas para o Calculadora Cérebro PDV!`;
        setPdvLastSummary(msg);
        showToast('success', msg);
      } else if (sentOk > 0) {
        const msg = `${sentOk} de ${items.length} peças enviadas ao PDV. ${firstError}`;
        setPdvLastSummary(msg);
        showToast('error', msg);
      } else {
        const msg = firstError || 'Não foi possível enviar as peças ao PDV agora.';
        setPdvLastSummary(msg);
        showToast('error', msg);
      }
    } finally {
      setIsPushingCatalog(false);
      setPdvPushProgress(null);
    }
  };

  const handleReauthGoogle = async (): Promise<boolean> => {
    const cred = await signInWithPopup(auth, googleProvider);
    const signedUser = cred.user;
    await signedUser.getIdToken(true);
    const matchesOwner =
      isAdminEmailAddress(signedUser.email) && signedUser.emailVerified;

    let hasAdminDoc = false;
    if (!matchesOwner) {
      try {
        const snap = await getDoc(doc(db, 'admins', signedUser.uid));
        hasAdminDoc = snap.exists() && signedUser.emailVerified;
      } catch {
        hasAdminDoc = false;
      }
    }

    const isTenantOwner = Boolean(
      activeLojaId &&
        lojaMeta &&
        lojaMeta.ownerId === signedUser.uid &&
        signedUser.emailVerified,
    );

    if (matchesOwner || hasAdminDoc || isTenantOwner) {
      setUser(signedUser);
      setIsSuperAdmin(matchesOwner || hasAdminDoc);
      setIsAdmin(true);
      setIsAdminMode(true);
      return true;
    }

    await signOut(auth);
    setIsAdmin(false);
    setIsAdminMode(false);
    throw new Error(
      activeLojaId
        ? 'Essa conta não é a proprietária desta loja.'
        : `Essa conta não é a administradora. Entre com ${STORE_INFO.adminEmails.join(' ou ')}.`,
    );
  };

  const openNewPecaModal = (category: PecaCategory = 'vestidos', badge = '') => {
    setEditingItem(null);
    setFormDefaultCategory(category);
    setFormDefaultBadge(badge);
    setIsFormOpen(true);
  };

  const handleSavePeca = async (payload: {
    title: string;
    size: string;
    price: string;
    category: PecaCategory;
    desc: string;
    badgeText: string;
    sku: string;
    brand: string;
    buyCost: string;
    media: MediaItem[];
    parts: PecaPart[];
    stockBySize?: SizeStockItem[];
    measurements?: PecaMeasurements;
    sold: boolean;
  }) => {
    const activeUser = auth.currentUser || user;
    if (!activeUser) {
      throw new Error('Sua sessão foi encerrada. Reconecte com o Google para publicar.');
    }

    let claimVerified = activeUser.emailVerified;
    let claimEmail = (activeUser.email || '').toLowerCase();
    try {
      const tokenResult = await activeUser.getIdTokenResult(true);
      claimVerified = tokenResult.claims.email_verified === true;
      if (typeof tokenResult.claims.email === 'string') {
        claimEmail = tokenResult.claims.email.toLowerCase();
      }
    } catch {
      // Fallback to activeUser flags if offline
    }

    if (!claimVerified) {
      throw new Error(
        'Sua conta atual não está autenticada pelo Google. Toque no botão abaixo para entrar com o Google sem perder suas fotos.',
      );
    }

    if (!isAdmin && !isAdminEmailAddress(claimEmail)) {
      throw new Error('Entre com a conta administradora da loja para salvar alterações.');
    }
    if (activeLojaId && !storeAccess.isActive && !isSuperAdmin) {
      throw new Error('O plano desta loja está pendente de ativação ou vencido. Fale no WhatsApp para liberar.');
    }

    const safeTitle = sliceUtf8Bytes(payload.title.trim() || 'Peça da Vitrine', SCHEMA_LIMITS.TITLE_MAX) || 'Peça da Vitrine';
    const safeSize = sliceUtf8Bytes(payload.size.trim() || 'Tamanho Único', SCHEMA_LIMITS.SIZE_MAX) || 'Tamanho Único';
    const safePrice = sliceUtf8Bytes(payload.price.trim() || 'R$ 10,00', SCHEMA_LIMITS.PRICE_MAX) || 'R$ 10,00';
    const safeDesc = sliceUtf8Bytes(payload.desc.trim(), SCHEMA_LIMITS.DESC_MAX);
    const safeBadge = sliceUtf8Bytes(payload.badgeText.trim(), SCHEMA_LIMITS.BADGE_MAX);
    const safeSku = sliceUtf8Bytes(payload.sku.trim(), SCHEMA_LIMITS.SKU_MAX);
    const safeBrand = sliceUtf8Bytes(payload.brand.trim(), SCHEMA_LIMITS.BRAND_MAX);
    const safeBuyCost = sliceUtf8Bytes(payload.buyCost.trim(), SCHEMA_LIMITS.BUY_COST_MAX);
    const safeCategory: PecaCategory = SCHEMA_LIMITS.ALLOWED_CATEGORIES.includes(payload.category)
      ? payload.category
      : 'blusas';

    const sanitizedMedia: MediaItem[] = payload.media
      .filter((m) => typeof m.src === 'string' && m.src.trim().length > 0)
      .slice(0, SCHEMA_LIMITS.MEDIA_MAX_ITEMS)
      .map((m) => {
        const cleanItem: MediaItem = {
          type: m.type === 'video' ? 'video' : 'image',
          src: m.src.trim(),
        };
        if (m.partId && /^[a-zA-Z0-9_-]{1,128}$/.test(m.partId.trim())) {
          cleanItem.partId = m.partId.trim();
        }
        if (m.label && m.label.trim().length > 0) {
          const safeLabel = sliceUtf8Bytes(m.label.trim(), SCHEMA_LIMITS.MEDIA_LABEL_MAX);
          if (safeLabel.length > 0) {
            cleanItem.label = safeLabel;
          }
        }
        return cleanItem;
      });

    if (sanitizedMedia.length === 0) {
      throw new Error('Adicione pelo menos 1 foto ou vídeo válido para publicar.');
    }

    const sanitizedParts: PecaPart[] = payload.parts
      .slice(0, SCHEMA_LIMITS.PARTS_MAX_ITEMS)
      .map((p, idx) => ({
        id:
          p.id && /^[a-zA-Z0-9_-]{1,128}$/.test(p.id.trim())
            ? p.id.trim()
            : `parte_${Date.now()}_${idx}`,
        name: sliceUtf8Bytes(p.name.trim() || `Peça ${idx + 1}`, SCHEMA_LIMITS.PART_NAME_MAX) || `Peça ${idx + 1}`,
        size: sliceUtf8Bytes((p.size || '').trim(), SCHEMA_LIMITS.PART_SIZE_MAX),
        desc: sliceUtf8Bytes((p.desc || '').trim(), SCHEMA_LIMITS.PART_DESC_MAX),
        price: sliceUtf8Bytes(p.price.trim() || 'R$ 10,00', SCHEMA_LIMITS.PART_PRICE_MAX) || 'R$ 10,00',
        sold: Boolean(p.sold),
      }));

    const { inlineMedia, extraMedia } = await splitMediaForStorage(sanitizedMedia);
    if (inlineMedia.length === 0) {
      throw new Error('Adicione pelo menos 1 foto ou vídeo válido para publicar.');
    }

    if (extraMedia.length > SCHEMA_LIMITS.MEDIA_SUBCOLLECTION_MAX + 1) {
      throw new Error(
        `Limite de ${SCHEMA_LIMITS.MEDIA_MAX_ITEMS} fotos e vídeos por peça excedido.`,
      );
    }

    const allSavedMedia = [...inlineMedia, ...extraMedia];
    const measureStringBytes = (val: string) =>
      typeof TextEncoder !== 'undefined' ? new TextEncoder().encode(val).length : val.length;
    const inlineMaxBytes = inlineMedia.reduce((max, m) => Math.max(max, measureStringBytes(m.src)), 0);
    const extraMaxBytes = extraMedia.reduce((max, m) => Math.max(max, measureStringBytes(m.src)), 0);
    const finalMaxMediaLen = Math.max(inlineMaxBytes, extraMaxBytes);
    if (finalMaxMediaLen > SCHEMA_LIMITS.MEDIA_SRC_MAX_CHARS) {
      throw new Error(
        'Uma das fotos ou o vídeo ultrapassou o limite individual. Tente escolher uma foto menor ou um link de vídeo.',
      );
    }

    const sanitizedStock = normalizeStockBySize(payload.stockBySize);
    const prevHasStock = Array.isArray(editingItem?.stockBySize) && editingItem.stockBySize.length > 0;
    const useStockField = sanitizedStock.length > 0 || prevHasStock;
    const sanitizedMeasurements = normalizeMeasurements(payload.measurements);
    const hasNewMeasurements = Object.keys(sanitizedMeasurements).length > 0;
    const prevHasMeasurements = Boolean(
      editingItem?.measurements && Object.keys(editingItem.measurements).length > 0,
    );
    const useMeasurementsField = hasNewMeasurements || prevHasMeasurements;
    const safeSold =
      sanitizedStock.length > 0
        ? sanitizedStock.every((s) => s.qty <= 0)
        : Boolean(payload.sold);
    const prevExtraCount = editingItem?.extraMediaCount ?? 0;
    const useExtraField = extraMedia.length > 0 || prevExtraCount > 0;

    const approxKB = Math.round(
      new Blob([
        JSON.stringify({
          title: safeTitle,
          size: safeSize,
          price: safePrice,
          category: safeCategory,
          desc: safeDesc,
          badgeText: safeBadge,
          sku: safeSku,
          brand: safeBrand,
          buyCost: safeBuyCost,
          media: inlineMedia,
          ...(useExtraField ? { extraMediaCount: extraMedia.length } : {}),
          parts: sanitizedParts,
          ...(useMeasurementsField ? { measurements: sanitizedMeasurements } : {}),
        }),
      ]).size / 1024,
    );

    let activeOp: OperationType = editingItem ? OperationType.UPDATE : OperationType.CREATE;
    let activePath = editingItem ? `${basePath}pecas/${editingItem.id}` : `${basePath}pecas`;

    const mapMediaOp = (op: 'create' | 'update' | 'delete', path: string) => {
      activeOp =
        op === 'create'
          ? OperationType.CREATE
          : op === 'update'
            ? OperationType.UPDATE
            : OperationType.DELETE;
      activePath = path;
    };

    const runWrite = async () => {
      const currentUser = auth.currentUser || activeUser;
      const currentUid = currentUser.uid;
      const nowTs = Timestamp.now();

      if (editingItem) {
        let syncedExtraCount = Math.trunc(extraMedia.length);
        if (useExtraField) {
          syncedExtraCount = await syncPecaExtraMedia(
            editingItem.id,
            currentUid,
            extraMedia,
            undefined,
            (cur, tot) => setSaveMediaProgress(`Salvando mídia ${cur} de ${tot}...`),
            mapMediaOp,
          );
        }

        activeOp = OperationType.UPDATE;
        activePath = `${basePath}pecas/${editingItem.id}`;
        const docRef = getPecaDoc(activeLojaId, editingItem.id);
        await updateDoc(docRef, {
          title: safeTitle,
          size: safeSize,
          price: safePrice,
          category: safeCategory,
          desc: safeDesc,
          badgeText: safeBadge,
          sku: safeSku,
          brand: safeBrand,
          buyCost: safeBuyCost,
          media: inlineMedia,
          ...(useExtraField ? { extraMediaCount: syncedExtraCount } : {}),
          parts: sanitizedParts,
          ...(useStockField ? { stockBySize: sanitizedStock } : {}),
          ...(useMeasurementsField ? { measurements: sanitizedMeasurements } : {}),
          sold: safeSold,
          updatedAt: serverTimestamp(),
        });

        if (syncedExtraCount > 0) {
          setExtraMediaCache(editingItem.id, extraMedia, nowTs.toMillis());
        } else {
          clearExtraMediaCache(editingItem.id);
        }

        const updatedPeca: Peca = {
          ...editingItem,
          title: safeTitle,
          size: safeSize,
          price: safePrice,
          category: safeCategory,
          desc: safeDesc,
          badgeText: safeBadge,
          sku: safeSku,
          brand: safeBrand,
          buyCost: safeBuyCost,
          media: inlineMedia,
          ...(useExtraField ? { extraMediaCount: syncedExtraCount } : {}),
          parts: sanitizedParts,
          ...(useStockField ? { stockBySize: sanitizedStock } : {}),
          ...(useMeasurementsField ? { measurements: sanitizedMeasurements } : {}),
          sold: safeSold,
          updatedAt: nowTs,
        };
        const nextItems = items.map((it) => (it.id === editingItem.id ? updatedPeca : it));
        setItems(nextItems);
        void writeCacheEntry(`${cachePrefix}pecas`, serializePecas(nextItems));
        showToast('success', `"${safeTitle}" atualizada na vitrine.`);
        void notifyPdvPieceEvent(
          safeSold && !editingItem.sold ? 'piece.sold' : 'piece.updated',
          updatedPeca,
        );
      } else {
        const targetExtraCount = Math.trunc(extraMedia.length);
        activeOp = OperationType.CREATE;
        activePath = `${basePath}pecas`;
        const docRef = await addDoc(getPecasCollection(activeLojaId), {
          title: safeTitle,
          size: safeSize,
          price: safePrice,
          category: safeCategory,
          desc: safeDesc,
          badgeText: safeBadge,
          sku: safeSku,
          brand: safeBrand,
          buyCost: safeBuyCost,
          sold: safeSold,
          media: inlineMedia,
          ...(targetExtraCount > 0 ? { extraMediaCount: targetExtraCount } : {}),
          parts: sanitizedParts,
          ...(sanitizedStock.length > 0 ? { stockBySize: sanitizedStock } : {}),
          ...(hasNewMeasurements ? { measurements: sanitizedMeasurements } : {}),
          ownerId: currentUid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });

        let syncedExtraCount = 0;
        if (targetExtraCount > 0) {
          try {
            syncedExtraCount = await syncPecaExtraMedia(
              docRef.id,
              currentUid,
              extraMedia,
              [],
              (cur, tot) => setSaveMediaProgress(`Salvando mídia ${cur} de ${tot}...`),
              mapMediaOp,
            );
          } catch (mediaErr) {
            try {
              await deleteAllPecaExtraMedia(docRef.id);
              await deleteDoc(docRef);
            } catch {
              // Best-effort cleanup to avoid orphan piece on failed media upload
            }
            throw mediaErr;
          }
          setExtraMediaCache(docRef.id, extraMedia, nowTs.toMillis());
        } else {
          clearExtraMediaCache(docRef.id);
        }

        const createdPeca: Peca = {
          id: docRef.id,
          title: safeTitle,
          size: safeSize,
          price: safePrice,
          category: safeCategory,
          desc: safeDesc,
          badgeText: safeBadge,
          sku: safeSku,
          brand: safeBrand,
          buyCost: safeBuyCost,
          sold: safeSold,
          media: inlineMedia,
          ...(syncedExtraCount > 0 ? { extraMediaCount: syncedExtraCount } : {}),
          parts: sanitizedParts,
          ...(sanitizedStock.length > 0 ? { stockBySize: sanitizedStock } : {}),
          ...(hasNewMeasurements ? { measurements: sanitizedMeasurements } : {}),
          ownerId: currentUid,
          createdAt: nowTs,
          updatedAt: nowTs,
        };
        const nextItems = [createdPeca, ...items];
        setItems(nextItems);
        void writeCacheEntry(`${cachePrefix}pecas`, serializePecas(nextItems));
        showToast('success', `"${safeTitle}" publicada na vitrine!`);
        void notifyPdvPieceEvent(safeSold ? 'piece.sold' : 'piece.created', createdPeca);
      }
    };

    const throwWithDiag = (err: unknown): never => {
      try {
        handleFirestoreError(err, activeOp, activePath);
      } catch (wrapped) {
        const rawMsg = wrapped instanceof Error ? wrapped.message : String(wrapped);
        if (rawMsg.toLowerCase().includes('permission')) {
          const videoCount = allSavedMedia.filter((m) => m.type === 'video').length;
          throw new Error(
            `${formatSaveErrorMessage(wrapped)} [step:${activeOp}:${activePath} · verif:${claimVerified} · adminEmail:${isAdminEmailAddress(claimEmail)} · cat:${safeCategory} · t:${safeTitle.length} · s:${safeSize.length} · p:${safePrice.length} · d:${safeDesc.length} · b:${safeBadge.length} · sku:${safeSku.length} · brand:${safeBrand.length} · cost:${safeBuyCost.length} · partes:${sanitizedParts.length} · inline:${inlineMedia.length} · extras:${extraMedia.length} · vid:${videoCount} · inMax:${Math.round(inlineMaxBytes / 1024)}KB · exMax:${Math.round(extraMaxBytes / 1024)}KB · total:${approxKB}KB]`,
          );
        }
        throw wrapped;
      }
    };

    try {
      await runWrite();
    } catch (firstErr) {
      const msg = firstErr instanceof Error ? firstErr.message.toLowerCase() : '';
      if (msg.includes('permission') && auth.currentUser) {
        try {
          const refreshed = await auth.currentUser.getIdTokenResult(true);
          claimVerified = refreshed.claims.email_verified === true;
          if (typeof refreshed.claims.email === 'string') {
            claimEmail = refreshed.claims.email.toLowerCase();
          }
          await runWrite();
          return;
        } catch (retryErr) {
          throwWithDiag(retryErr);
        }
      }
      throwWithDiag(firstErr);
    } finally {
      setSaveMediaProgress(null);
    }
  };

  const handleToggleSold = async (item: Peca) => {
    if (!user || !isAdmin) return;
    const availability = getPecaAvailability(item);
    const nextSold = !availability.isFullySold;
    const updatedParts = availability.isSet
      ? availability.parts.map((p, idx) => ({
          id: (p.id && p.id.trim().slice(0, 128)) || `parte_${idx}`,
          name: p.name.trim().slice(0, SCHEMA_LIMITS.PART_NAME_MAX) || `Peça ${idx + 1}`,
          size: (p.size || '').trim().slice(0, SCHEMA_LIMITS.PART_SIZE_MAX),
          desc: (p.desc || '').trim().slice(0, SCHEMA_LIMITS.PART_DESC_MAX),
          price: p.price.trim().slice(0, SCHEMA_LIMITS.PART_PRICE_MAX) || 'R$ 10,00',
          sold: nextSold,
        }))
      : undefined;

    const runToggle = async () => {
      if (updatedParts) {
        await updateDoc(getPecaDoc(activeLojaId, item.id), {
          parts: updatedParts,
          sold: nextSold,
          updatedAt: serverTimestamp(),
        });
      } else {
        await updateDoc(getPecaDoc(activeLojaId, item.id), {
          sold: nextSold,
          updatedAt: serverTimestamp(),
        });
      }
    };

    try {
      try {
        await runToggle();
      } catch (firstErr) {
        const msg = firstErr instanceof Error ? firstErr.message.toLowerCase() : '';
        if (msg.includes('permission') && auth.currentUser) {
          await auth.currentUser.getIdToken(true);
          await runToggle();
        } else {
          throw firstErr;
        }
      }

      const nowTs = Timestamp.now();
      const updatedItem: Peca = {
        ...item,
        sold: nextSold,
        ...(updatedParts ? { parts: updatedParts } : {}),
        updatedAt: nowTs,
      };
      const nextItems = items.map((it) => (it.id === item.id ? updatedItem : it));
      setItems(nextItems);
      void writeCacheEntry(`${cachePrefix}pecas`, serializePecas(nextItems));
      showToast(
        'success',
        nextSold
          ? `"${item.title}" marcada como vendida.`
          : `"${item.title}" voltou para disponíveis.`,
      );
      void notifyPdvPieceEvent(nextSold ? 'piece.sold' : 'piece.updated', updatedItem);
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.UPDATE, `${basePath}pecas/${item.id}`);
      } catch (wrappedErr) {
        showToast('error', formatSaveErrorMessage(wrappedErr));
      }
    }
  };

  const handleTogglePartSold = async (item: Peca, partId: string) => {
    if (!user || !isAdmin) return;
    const existingParts = Array.isArray(item.parts) ? item.parts : [];
    if (existingParts.length === 0) return;

    const target = existingParts.find((p) => p.id === partId);
    if (!target) return;

    const updatedParts = existingParts.map((p, idx) => ({
      id: (p.id && p.id.trim().slice(0, 128)) || `parte_${idx}`,
      name: p.name.trim().slice(0, SCHEMA_LIMITS.PART_NAME_MAX) || `Peça ${idx + 1}`,
      size: (p.size || '').trim().slice(0, SCHEMA_LIMITS.PART_SIZE_MAX),
      desc: (p.desc || '').trim().slice(0, SCHEMA_LIMITS.PART_DESC_MAX),
      price: p.price.trim().slice(0, SCHEMA_LIMITS.PART_PRICE_MAX) || 'R$ 10,00',
      sold: p.id === partId ? !p.sold : Boolean(p.sold),
    }));
    const allSold = updatedParts.every((p) => p.sold);

    const runPartToggle = async () => {
      await updateDoc(getPecaDoc(activeLojaId, item.id), {
        parts: updatedParts,
        sold: allSold,
        updatedAt: serverTimestamp(),
      });
    };

    try {
      try {
        await runPartToggle();
      } catch (firstErr) {
        const msg = firstErr instanceof Error ? firstErr.message.toLowerCase() : '';
        if (msg.includes('permission') && auth.currentUser) {
          await auth.currentUser.getIdToken(true);
          await runPartToggle();
        } else {
          throw firstErr;
        }
      }

      const nowTs = Timestamp.now();
      const updatedItem: Peca = { ...item, parts: updatedParts, sold: allSold, updatedAt: nowTs };
      const nextItems = items.map((it) => (it.id === item.id ? updatedItem : it));
      setItems(nextItems);
      void writeCacheEntry(`${cachePrefix}pecas`, serializePecas(nextItems));
      showToast(
        'success',
        !target.sold
          ? allSold
            ? `"${target.name}" vendida — conjunto inteiro marcado como vendido.`
            : `Apenas "${target.name}" foi marcada como vendida!`
          : `"${target.name}" voltou a ficar disponível.`,
      );
      void notifyPdvPieceEvent(allSold && !target.sold ? 'piece.sold' : 'piece.updated', updatedItem);
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.UPDATE, `${basePath}pecas/${item.id}`);
      } catch (wrappedErr) {
        showToast('error', formatSaveErrorMessage(wrappedErr));
      }
    }
  };

  const handleAdjustStockSize = async (item: Peca, sizeLabel: string, delta: number) => {
    if (!user || !isAdmin) return;
    const currentStock = normalizeStockBySize(item.stockBySize);
    if (currentStock.length === 0) return;

    const updatedStock = currentStock.map((entry) => {
      if (entry.size !== sizeLabel) return entry;
      const nextQty = Math.min(SCHEMA_LIMITS.STOCK_QTY_MAX, Math.max(0, entry.qty + delta));
      return { size: entry.size, qty: nextQty };
    });

    const availableSizes = updatedStock.filter((e) => e.qty > 0).map((e) => e.size);
    const derivedSize =
      availableSizes.length > 0
        ? sliceUtf8Bytes(availableSizes.join(', '), SCHEMA_LIMITS.SIZE_MAX)
        : sliceUtf8Bytes(
            updatedStock.map((e) => e.size).join(', ') || item.size,
            SCHEMA_LIMITS.SIZE_MAX,
          );
    const allZero = updatedStock.every((e) => e.qty <= 0);

    const runAdjust = async () => {
      await updateDoc(getPecaDoc(activeLojaId, item.id), {
        stockBySize: updatedStock,
        size: derivedSize || item.size,
        sold: allZero,
        updatedAt: serverTimestamp(),
      });
    };

    try {
      try {
        await runAdjust();
      } catch (firstErr) {
        const msg = firstErr instanceof Error ? firstErr.message.toLowerCase() : '';
        if (msg.includes('permission') && auth.currentUser) {
          await auth.currentUser.getIdToken(true);
          await runAdjust();
        } else {
          throw firstErr;
        }
      }

      const nowTs = Timestamp.now();
      const updatedItem: Peca = {
        ...item,
        stockBySize: updatedStock,
        size: derivedSize || item.size,
        sold: allZero,
        updatedAt: nowTs,
      };
      const nextItems = items.map((it) => (it.id === item.id ? updatedItem : it));
      setItems(nextItems);
      void writeCacheEntry(`${cachePrefix}pecas`, serializePecas(nextItems));
      void notifyPdvPieceEvent(allZero && !item.sold ? 'piece.sold' : 'piece.updated', updatedItem);
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.UPDATE, `${basePath}pecas/${item.id}`);
      } catch (wrappedErr) {
        showToast('error', formatSaveErrorMessage(wrappedErr));
      }
    }
  };

  const handleConfirmDelete = async () => {
    if (!deletingItem || !user || !isAdmin) return;
    const targetId = deletingItem.id;
    const targetTitle = deletingItem.title;
    setIsDeleting(true);
    try {
      await deleteAllPecaExtraMedia(targetId);
      await deleteDoc(getPecaDoc(activeLojaId, targetId));
      const nextItems = items.filter((it) => it.id !== targetId);
      setItems(nextItems);
      void writeCacheEntry(`${cachePrefix}pecas`, serializePecas(nextItems));
      showToast('success', `"${targetTitle}" removida da vitrine.`);
      setDeletingItem(null);
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.DELETE, `${basePath}pecas/${targetId}`);
      } catch (wrappedErr) {
        showToast('error', formatSaveErrorMessage(wrappedErr));
      }
    } finally {
      setIsDeleting(false);
    }
  };

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const inputEl = e.currentTarget;
    const file = inputEl.files?.[0];
    const activeUser = auth.currentUser || user;
    if (!file || !activeUser || !isAdmin) {
      inputEl.value = '';
      return;
    }

    setIsUploadingLogo(true);
    try {
      try {
        await activeUser.getIdToken(true);
      } catch {
        // Proceed if cached token works
      }
      const compressed = await compressImageToDataUrl(file, 560, 0.85, 160000);
      const safeStorefront = sanitizeStorefrontForSave(storefront);
      if (
        safeStorefront.promoBanner.imageUrl.startsWith('data:image/') &&
        safeStorefront.promoBanner.imageUrl.length > 560000
      ) {
        safeStorefront.promoBanner.imageUrl = await shrinkImageDataUrl(
          safeStorefront.promoBanner.imageUrl,
          960,
          420000,
        );
      }
      if (safeStorefront.promoBanner.imageUrl.length > 590000) {
        safeStorefront.promoBanner.imageUrl = '';
      }
      const runLogoWrite = () => {
        const currentUid = (auth.currentUser || activeUser).uid;
        return setDoc(getConfigDoc(activeLojaId, 'loja'), {
          logoUrl: compressed,
          storefront: safeStorefront,
          updatedBy: currentUid,
          updatedAt: serverTimestamp(),
        });
      };
      try {
        await runLogoWrite();
      } catch (firstErr) {
        const msg = firstErr instanceof Error ? firstErr.message.toLowerCase() : '';
        if (msg.includes('permission') && auth.currentUser) {
          await auth.currentUser.getIdToken(true);
          await runLogoWrite();
        } else {
          throw firstErr;
        }
      }
      setLogoUrl(compressed);
      void writeCacheEntry(`${cachePrefix}logo`, compressed);
      showToast('success', 'Logomarca atualizada na nuvem para todas as clientes!');
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.WRITE, `${basePath}config/loja`);
      } catch (wrappedErr) {
        showToast('error', formatSaveErrorMessage(wrappedErr));
      }
    } finally {
      inputEl.value = '';
      setIsUploadingLogo(false);
    }
  };

  const handleSaveStorefront = async (nextConfig: StorefrontConfig) => {
    const activeUser = auth.currentUser || user;
    if (!activeUser || !isAdmin) {
      throw new Error('Entre como administradora para editar os textos e banners da loja.');
    }
    let claimVerified = activeUser.emailVerified;
    let claimEmail = (activeUser.email || '').toLowerCase();
    try {
      const tokenResult = await activeUser.getIdTokenResult(true);
      claimVerified = tokenResult.claims.email_verified === true;
      if (typeof tokenResult.claims.email === 'string') {
        claimEmail = tokenResult.claims.email.toLowerCase();
      }
    } catch {
      // Proceed offline/cached
    }

    const sanitized = sanitizeStorefrontForSave(nextConfig);
    const safeLogoUrl =
      logoUrl && logoUrl.length <= SCHEMA_LIMITS.LOGO_SRC_MAX_CHARS
        ? logoUrl
        : STORE_INFO.defaultLogo;

    if (
      sanitized.promoBanner.imageUrl.startsWith('data:image/') &&
      sanitized.promoBanner.imageUrl.length > 560000
    ) {
      sanitized.promoBanner.imageUrl = await shrinkImageDataUrl(
        sanitized.promoBanner.imageUrl,
        960,
        420000,
      );
    }

    const totalSize = new Blob([
      JSON.stringify({ logoUrl: safeLogoUrl, storefront: sanitized }),
    ]).size;
    if (totalSize > 760000 && sanitized.promoBanner.imageUrl.startsWith('data:image/')) {
      sanitized.promoBanner.imageUrl = await shrinkImageDataUrl(
        sanitized.promoBanner.imageUrl,
        720,
        120000,
      );
    }

    if (sanitized.promoBanner.imageUrl.length > 590000) {
      throw new Error(
        'A imagem do banner ficou grande demais. Escolha outra foto para o banner.',
      );
    }

    const runStorefrontWrite = () => {
      const currentUid = (auth.currentUser || activeUser).uid;
      return setDoc(getConfigDoc(activeLojaId, 'loja'), {
        logoUrl: safeLogoUrl,
        storefront: sanitized,
        updatedBy: currentUid,
        updatedAt: serverTimestamp(),
      });
    };

    try {
      try {
        await runStorefrontWrite();
      } catch (firstErr) {
        const msg = firstErr instanceof Error ? firstErr.message.toLowerCase() : '';
        if (msg.includes('permission') && auth.currentUser) {
          const refreshed = await auth.currentUser.getIdTokenResult(true);
          claimVerified = refreshed.claims.email_verified === true;
          if (typeof refreshed.claims.email === 'string') {
            claimEmail = refreshed.claims.email.toLowerCase();
          }
          await runStorefrontWrite();
        } else {
          throw firstErr;
        }
      }
      setStorefront(sanitized);
      void writeCacheEntry(`${cachePrefix}storefront`, sanitized);
      showToast('success', 'Alterações do site salvas e publicadas!');
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.WRITE, `${basePath}config/loja`);
      } catch (wrappedErr) {
        const baseMsg = formatSaveErrorMessage(wrappedErr);
        const kb = Math.round(totalSize / 1024);
        throw new Error(
          `${baseMsg} [verif:${claimVerified} · adminEmail:${isAdminEmailAddress(claimEmail)} · bannerImg:${Math.round(sanitized.promoBanner.imageUrl.length / 1024)}KB · total:${kb}KB]`,
        );
      }
    }
  };

  const openStorefrontEditor = (tab: StorefrontEditorTab) => {
    setStorefrontEditorTab(tab);
    setIsStorefrontEditorOpen(true);
  };

  const handleSaveVitrineSlide = async (
    slotId: VitrineSlotId,
    order: number,
    imageUrl: string,
    caption: string,
    badgeText: string,
    sold: boolean,
    visible = true,
  ) => {
    const activeUser = auth.currentUser || user;
    if (!activeUser || !isAdmin) {
      throw new Error('Entre como administradora para alterar as imagens da vitrine.');
    }
    try {
      await activeUser.getIdToken(true);
    } catch {
      // Proceed if cached token works
    }

    let safeImageUrl = visible ? imageUrl : '';
    if (safeImageUrl.startsWith('data:image/') && safeImageUrl.length > 560000) {
      safeImageUrl = await shrinkImageDataUrl(safeImageUrl, 960, 420000);
    }
    if (safeImageUrl.length > 590000) {
      throw new Error('A imagem da vitrine ficou grande demais. Escolha outra foto.');
    }
    const safeCaption = visible ? sliceUtf8Bytes(caption.trim(), SCHEMA_LIMITS.CAPTION_MAX) : '';
    const safeBadge = visible ? sliceUtf8Bytes(badgeText.trim(), SCHEMA_LIMITS.BADGE_MAX) : '';

    const runVitrineWrite = () => {
      const currentUid = (auth.currentUser || activeUser).uid;
      return setDoc(getVitrineDoc(activeLojaId, slotId), {
        imageUrl: safeImageUrl,
        caption: safeCaption,
        badgeText: safeBadge,
        sold: visible ? sold : false,
        order,
        visible,
        updatedBy: currentUid,
        updatedAt: serverTimestamp(),
      });
    };

    try {
      try {
        await runVitrineWrite();
      } catch (firstErr) {
        const msg = firstErr instanceof Error ? firstErr.message.toLowerCase() : '';
        if (msg.includes('permission') && auth.currentUser) {
          await auth.currentUser.getIdToken(true);
          await runVitrineWrite();
        } else {
          throw firstErr;
        }
      }
      const nextSlides: Record<string, VitrineSlide> = {
        ...cloudSlides,
        [slotId]: {
          id: slotId,
          imageUrl: safeImageUrl,
          caption: safeCaption,
          badgeText: safeBadge,
          sold: visible ? sold : false,
          order,
          visible,
          updatedBy: activeUser.uid,
          updatedAt: Timestamp.now(),
          isDefault: false,
        },
      };
      setCloudSlides(nextSlides);
      void writeCacheEntry(`${cachePrefix}vitrine`, serializeVitrineSlides(nextSlides));
      showToast(
        'success',
        visible
          ? `Item ${order} da vitrine atualizado na nuvem!`
          : `Item ${order} excluído da vitrine.`,
      );
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.WRITE, `${basePath}vitrine/${slotId}`);
      } catch (wrappedErr) {
        throw new Error(formatSaveErrorMessage(wrappedErr));
      }
    }
  };

  const handleRestoreDefaultVitrineSlide = async (slotId: VitrineSlotId) => {
    if (!user || !isAdmin) return;
    try {
      await deleteDoc(getVitrineDoc(activeLojaId, slotId));
      const nextSlides = { ...cloudSlides };
      delete nextSlides[slotId];
      setCloudSlides(nextSlides);
      void writeCacheEntry(`${cachePrefix}vitrine`, serializeVitrineSlides(nextSlides));
      showToast('success', 'Item da vitrine atualizado.');
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.DELETE, `${basePath}vitrine/${slotId}`);
      } catch (wrappedErr) {
        throw new Error(formatSaveErrorMessage(wrappedErr));
      }
    }
  };

  const handleQuickToggleSlideSold = async (slide: VitrineSlide) => {
    await handleSaveVitrineSlide(
      slide.id,
      slide.order,
      slide.imageUrl,
      slide.caption || '',
      slide.badgeText || '',
      !slide.sold,
      true,
    );
  };

  const handleQuickDeleteSlide = async (slide: VitrineSlide) => {
    const hasDefault = DEFAULT_VITRINE_SLIDES.some((d) => d.id === slide.id);
    if (hasDefault) {
      await handleSaveVitrineSlide(slide.id, slide.order, '', '', '', false, false);
    } else {
      await handleRestoreDefaultVitrineSlide(slide.id);
    }
  };

  const handleToggleBag = (item: Peca) => {
    setBagSelections((prev) => {
      const exists = prev.some((s) => s.pecaId === item.id);
      if (exists) {
        return prev.filter((s) => s.pecaId !== item.id);
      }
      const availability = getPecaAvailability(item);
      if (availability.isSet && availability.isPartiallySold) {
        return [
          ...prev,
          { pecaId: item.id, selectedPartIds: availability.availableParts.map((p) => p.id) },
        ];
      }
      return [...prev, { pecaId: item.id }];
    });
  };

  const handleSaveBagSelection = (item: Peca, selectedPartIds?: string[]) => {
    setBagSelections((prev) => {
      const filtered = prev.filter((s) => s.pecaId !== item.id);
      return [...filtered, { pecaId: item.id, selectedPartIds }];
    });
    showToast(
      'success',
      selectedPartIds
        ? `${selectedPartIds.length} parte(s) de "${item.title}" adicionadas à sacola.`
        : `"${item.title}" adicionada à sacola.`,
    );
  };

  const handleRemoveFromBag = (pecaId: string) => {
    setBagSelections((prev) => prev.filter((s) => s.pecaId !== pecaId));
  };

  const handleCloseDetailModal = () => {
    setDetailItem(null);
    if (typeof window !== 'undefined' && window.location.search.includes('peca=')) {
      const url = new URL(window.location.href);
      url.searchParams.delete('peca');
      window.history.replaceState(null, '', url.pathname + url.search + url.hash);
    }
  };

  const activeDetailItem = detailItem
    ? items.find((i) => i.id === detailItem.id) || detailItem
    : null;
  const activeDetailBagSelection = activeDetailItem
    ? bagSelections.find((s) => s.pecaId === activeDetailItem.id)
    : undefined;

  const handleSelectFeaturedCategory = (category: PecaCategory) => {
    setActiveFilter(category);
    const el = document.getElementById('vitrine');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const handlePromoBannerAction = (target: PromoBannerTarget) => {
    if (target === 'whatsapp') return;
    setActiveFilter(target);
    const el = document.getElementById('vitrine');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const pendingAgendamentosCount = useMemo(
    () => agendamentos.filter((a) => a.status === 'pending').length,
    [agendamentos],
  );

  const handleSubmitBooking = async (payload: {
    date: string;
    time: string;
    clientName: string;
    whatsapp: string;
    notes: string;
    acceptedCommitment: boolean;
  }) => {
    const slotKey = buildSlotKey(payload.date, payload.time);
    const bookingRef = doc(getAgendamentosCollection(activeLojaId));
    const slotRef = getAgendaSlotDoc(activeLojaId, slotKey);

    const safeName = sliceUtf8Bytes(payload.clientName.trim(), SCHEMA_LIMITS.AGENDAMENTO_NAME_MAX);
    const safeWhats = sliceUtf8Bytes(payload.whatsapp.trim(), SCHEMA_LIMITS.AGENDAMENTO_WHATS_MAX);
    const safeNotes = sliceUtf8Bytes(payload.notes.trim(), SCHEMA_LIMITS.AGENDAMENTO_NOTES_MAX);

    const batch = writeBatch(db);
    batch.set(slotRef, {
      date: payload.date,
      time: payload.time,
      status: 'pending',
      updatedAt: serverTimestamp(),
    });
    batch.set(bookingRef, {
      date: payload.date,
      time: payload.time,
      slotKey,
      clientName: safeName,
      whatsapp: safeWhats,
      notes: safeNotes,
      acceptedCommitment: true,
      status: 'pending',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    try {
      await batch.commit();
      const nowTs = Timestamp.now();
      setAgendaSlots((prev) => ({
        ...prev,
        [slotKey]: {
          id: slotKey,
          date: payload.date,
          time: payload.time,
          status: 'pending',
          updatedAt: nowTs,
        },
      }));
      if (user && isAdmin && isAdminMode) {
        setAgendamentos((prev) => [
          {
            id: bookingRef.id,
            date: payload.date,
            time: payload.time,
            slotKey,
            clientName: safeName,
            whatsapp: safeWhats,
            notes: safeNotes,
            acceptedCommitment: true,
            status: 'pending',
            createdAt: nowTs,
            updatedAt: nowTs,
          },
          ...prev,
        ]);
      }
      showToast('success', 'Solicitação registrada! Envie pelo WhatsApp para a Denise confirmar.');
    } catch (err) {
      if (isFirestorePermissionError(err)) {
        throw new Error(
          'Esse dia e horário acabou de ser reservado por outra cliente. Escolha outro horário ou chame no WhatsApp.',
        );
      }
      throw new Error(formatSaveErrorMessage(err));
    }
  };

  const handleAdminToggleSlotBlock = async (date: string, time: string) => {
    const activeUser = auth.currentUser || user;
    if (!activeUser || !isAdmin) return;
    const slotKey = buildSlotKey(date, time);
    const current = agendaSlots[slotKey];

    try {
      if (current?.status === 'blocked') {
        await deleteDoc(getAgendaSlotDoc(activeLojaId, slotKey));
        setAgendaSlots((prev) => {
          const next = { ...prev };
          delete next[slotKey];
          return next;
        });
        showToast('success', `Horário ${time} liberado no calendário.`);
      } else if (!current) {
        await setDoc(getAgendaSlotDoc(activeLojaId, slotKey), {
          date,
          time,
          status: 'blocked',
          updatedAt: serverTimestamp(),
        });
        setAgendaSlots((prev) => ({
          ...prev,
          [slotKey]: {
            id: slotKey,
            date,
            time,
            status: 'blocked',
            updatedAt: Timestamp.now(),
          },
        }));
        showToast('success', `Horário ${time} bloqueado no calendário.`);
      }
    } catch (err) {
      showToast('error', formatSaveErrorMessage(err));
    }
  };

  const handleUpdateAgendamentoStatus = async (
    item: Agendamento,
    nextStatus: AgendamentoStatus,
  ) => {
    const activeUser = auth.currentUser || user;
    if (!activeUser || !isAdmin) return;

    const batch = writeBatch(db);
    const agRef = getAgendamentoDoc(activeLojaId, item.id);
    const slotRef = getAgendaSlotDoc(activeLojaId, item.slotKey);

    batch.update(agRef, {
      status: nextStatus,
      confirmedBy: activeUser.uid,
      updatedAt: serverTimestamp(),
    });

    if (nextStatus === 'confirmed') {
      batch.set(slotRef, {
        date: item.date,
        time: item.time,
        status: 'confirmed',
        updatedAt: serverTimestamp(),
      });
    } else if (nextStatus === 'cancelled' || nextStatus === 'no_show') {
      batch.delete(slotRef);
    }

    try {
      await batch.commit();
      const nowTs = Timestamp.now();
      setAgendamentos((prev) =>
        prev.map((ag) =>
          ag.id === item.id
            ? { ...ag, status: nextStatus, confirmedBy: activeUser.uid, updatedAt: nowTs }
            : ag,
        ),
      );
      setAgendaSlots((prev) => {
        const next = { ...prev };
        if (nextStatus === 'confirmed') {
          next[item.slotKey] = {
            id: item.slotKey,
            date: item.date,
            time: item.time,
            status: 'confirmed',
            updatedAt: nowTs,
          };
        } else if (nextStatus === 'cancelled' || nextStatus === 'no_show') {
          delete next[item.slotKey];
        }
        return next;
      });
      showToast(
        'success',
        nextStatus === 'confirmed'
          ? `Horário de ${item.clientName} confirmado!`
          : nextStatus === 'no_show'
            ? `Falta registrada para ${item.clientName} e horário liberado.`
            : `Agendamento recusado e horário liberado.`,
      );
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.UPDATE, `agendamentos/${item.id}`);
      } catch (wrapped) {
        throw new Error(formatSaveErrorMessage(wrapped));
      }
    }
  };

  const handleDeleteAgendamento = async (item: Agendamento) => {
    const activeUser = auth.currentUser || user;
    if (!activeUser || !isAdmin) return;
    try {
      const batch = writeBatch(db);
      batch.delete(getAgendamentoDoc(activeLojaId, item.id));
      const existingSlot = agendaSlots[item.slotKey];
      if (existingSlot && existingSlot.status !== 'blocked') {
        batch.delete(getAgendaSlotDoc(activeLojaId, item.slotKey));
      }
      await batch.commit();

      setAgendamentos((prev) => prev.filter((ag) => ag.id !== item.id));
      setAgendaSlots((prev) => {
        if (!prev[item.slotKey] || prev[item.slotKey].status === 'blocked') return prev;
        const next = { ...prev };
        delete next[item.slotKey];
        return next;
      });
      showToast('success', 'Registro de agendamento removido.');
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.DELETE, `agendamentos/${item.id}`);
      } catch (wrapped) {
        throw new Error(formatSaveErrorMessage(wrapped));
      }
    }
  };

  const handleActivatePush = async () => {
    const res = await requestPushPermissionAndSubscribe();
    setPushPermission(res.permission);
    setIsPushActive(isPushOptedIn());
    showToast(res.ok ? 'success' : 'error', res.message);
  };

  const handleTestPush = async () => {
    const latest = comunicados[0];
    const title = latest?.title || 'Brechó D.J · Loja do 10 — Denise Jesus';
    const body =
      latest?.body ||
      'As notificações push estão ativas para Novidades da Semana e comunicados!';
    const sent = await triggerStoreNotification(title, body, latest?.targetHash || '#vitrine');
    showToast(
      sent ? 'success' : 'error',
      sent
        ? 'Notificação enviada neste dispositivo!'
        : 'Não foi possível exibir a notificação agora. Confira as permissões do navegador.',
    );
  };

  const handlePublishComunicado = async (payload: {
    title: string;
    body: string;
    tag: ComunicadoTag;
    targetHash: string;
  }) => {
    const activeUser = auth.currentUser || user;
    if (!activeUser || !isAdmin) {
      throw new Error('Entre como administradora para enviar comunicados e push.');
    }

    const safeTitle = sliceUtf8Bytes(payload.title.trim(), SCHEMA_LIMITS.COMUNICADO_TITLE_MAX);
    const safeBody = sliceUtf8Bytes(payload.body.trim(), SCHEMA_LIMITS.COMUNICADO_BODY_MAX);
    const safeHash = sliceUtf8Bytes(
      payload.targetHash.trim() || '#vitrine',
      SCHEMA_LIMITS.COMUNICADO_HASH_MAX,
    );

    try {
      const ref = await addDoc(getComunicadosCollection(activeLojaId), {
        title: safeTitle,
        body: safeBody,
        tag: payload.tag,
        targetHash: safeHash,
        createdBy: activeUser.uid,
        createdAt: serverTimestamp(),
      });
      const created: Comunicado = {
        id: ref.id,
        title: safeTitle,
        body: safeBody,
        tag: payload.tag,
        targetHash: safeHash,
        createdBy: activeUser.uid,
        createdAt: Timestamp.now(),
      };
      setComunicados((prev) => [created, ...prev].slice(0, 10));
      setLastSeenComunicadoId(ref.id);
      if (isPushOptedIn()) {
        void triggerStoreNotification(safeTitle, safeBody, safeHash);
      }
      showToast('success', 'Comunicado publicado para todas as clientes e alerta enviado!');
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.CREATE, `${basePath}comunicados`);
      } catch (wrapped) {
        throw new Error(formatSaveErrorMessage(wrapped));
      }
    }
  };

  const handleDeleteComunicado = async (id: string) => {
    const activeUser = auth.currentUser || user;
    if (!activeUser || !isAdmin) return;
    try {
      await deleteDoc(getComunicadoDoc(activeLojaId, id));
      setComunicados((prev) => prev.filter((c) => c.id !== id));
      showToast('success', 'Comunicado removido.');
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.DELETE, `${basePath}comunicados/${id}`);
      } catch (wrapped) {
        throw new Error(formatSaveErrorMessage(wrapped));
      }
    }
  };

  const handleRefreshFromCloud = async () => {
    if (isRefreshingCatalog) return;
    setIsRefreshingCatalog(true);
    try {
      await Promise.all([
        loadCatalog(true),
        loadConfig(true),
        loadVitrine(true),
        loadAgendaSlots(),
        loadComunicados(),
        ...(user && isAdmin && isAdminMode ? [loadAgendamentos()] : []),
      ]);
    } finally {
      setIsRefreshingCatalog(false);
    }
  };

  const handleUpdateApp = async () => {
    if (isUpdatingApp) return;
    setIsUpdatingApp(true);
    showToast('success', 'Buscando a versão mais recente do aplicativo...');
    try {
      if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
        const registrations = await navigator.serviceWorker.getRegistrations();
        await Promise.all(
          registrations.map(async (reg) => {
            try {
              await reg.update();
              if (reg.waiting) {
                reg.waiting.postMessage({ type: 'SKIP_WAITING' });
              }
            } catch {
              // Ignore individual SW update failures
            }
          }),
        );
      }
      if (typeof window !== 'undefined' && 'caches' in window) {
        const keys = await window.caches.keys();
        await Promise.all(keys.map((key) => window.caches.delete(key)));
      }
    } catch {
      // Proceed to reload even if cache cleanup is unavailable
    }
    window.setTimeout(() => {
      window.location.reload();
    }, 350);
  };

  const storeWa = resolveStoreWhatsApp(storefront);
  const activeBrandName = (storefront.brandName || STORE_INFO.brandName).trim();
  const isDeniseBrand = activeBrandName.toLowerCase().includes('denise');
  const floatingWhatsLink = buildWhatsAppLink(
    storeWa.number,
    isDeniseBrand
      ? 'Olá Denise! Vim pela vitrine do brechó e quero ver as peças disponíveis.'
      : `Olá! Vim pela vitrine da *${activeBrandName}* e quero ver as peças disponíveis.`,
  );

  if (fatalError) {
    throw fatalError;
  }

  const handleCopyStoreLinkBySlug = async (slug: string | null) => {
    const url = buildLojaShareUrl(slug);
    try {
      await navigator.clipboard.writeText(url);
      showToast('success', 'Link da loja copiado! Envie para suas clientes pelo WhatsApp.');
    } catch {
      showToast('error', `Copie o link: ${url}`);
    }
  };

  const handleCopyCurrentStoreLink = async () => {
    await handleCopyStoreLinkBySlug(activeLojaId);
  };

  const handleGoToStore = (slug: string | null) => {
    window.location.href = buildLojaShareUrl(slug);
  };

  if (isAppGateMode && !bypassAppGate) {
    return (
      <>
        {feedback && (
          <div className="fixed top-4 right-4 z-[70] max-w-sm">
            <div
              role="status"
              className={`flex items-start gap-3 px-4 py-3 rounded-xl border text-xs font-semibold shadow-md ${
                feedback.type === 'success'
                  ? 'bg-[#DCFCE7] border-[#22C55E] text-[#166534]'
                  : 'bg-[#FEE2E2] border-[#EF4444] text-[#991B1B]'
              }`}
            >
              <span className="flex-1 leading-relaxed">{feedback.text}</span>
              <button
                type="button"
                onClick={() => setFeedback(null)}
                aria-label="Fechar aviso"
                className="opacity-70 hover:opacity-100 cursor-pointer"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        )}

        <AppEntryScreen
          authInitialized={authInitialized}
          isAuthLoading={isAuthLoading}
          signedInEmail={user?.email}
          emailVerified={user?.emailVerified}
          userCpfMasked={userCpfMasked}
          isSuperAdmin={isSuperAdmin}
          ownedLojaId={ownedLojaId}
          onSignInGoogle={handleSignInGoogleFromModal}
          onSignInEmail={handleSignInEmailFromModal}
          onCreateEmailAccount={handleCreateEmailAccountFromModal}
          onResetPassword={handleResetPasswordFromModal}
          onResetPasswordByCpf={handleResetPasswordByCpfFromModal}
          onLinkCpf={handleLinkCpfFromModal}
          onResendVerification={handleResendVerificationFromModal}
          onRefreshVerification={handleRefreshVerificationFromApp}
          onSignOut={handleSignOut}
          onOpenFlagshipStore={() => {
            setBypassAppGate(true);
            if (isSuperAdmin) {
              setIsAdmin(true);
              setIsAdminMode(true);
            }
            window.scrollTo({ top: 0 });
          }}
          onOpenOwnedStore={(slug) => handleGoToStore(slug)}
          onOpenCreateStore={() => setIsCreateStoreOpen(true)}
          onOpenSuperAdminStores={() => setIsSuperAdminStoresOpen(true)}
          onCopyStoreLink={(slug) =>
            setShareModalTarget({
              slug,
              name:
                slug && slug !== 'denise-jesus'
                  ? slug
                  : storefront.brandName || STORE_INFO.brandName,
              isOwnerView: true,
            })
          }
          onOpenInfoPage={openInfoPage}
        />

        <CreateStoreModal
          isOpen={isCreateStoreOpen}
          signedInUser={user}
          existingLojaId={ownedLojaId}
          onClose={() => setIsCreateStoreOpen(false)}
          onCreated={(slug) => handleGoToStore(slug)}
          onSignInGoogle={handleSignInGoogleFromModal}
        />

        <SuperAdminStoresModal
          isOpen={isSuperAdminStoresOpen}
          onClose={() => setIsSuperAdminStoresOpen(false)}
          onToast={showToast}
        />

        <InfoPagesModal
          isOpen={isInfoPageOpen}
          initialTab={infoPageTab}
          brandName="Compras Inteligente PDV"
          whatsappNumber={STORE_INFO.whatsappNumber}
          whatsappDisplay={STORE_INFO.whatsappDisplay}
          onClose={closeInfoPage}
          onOpenLogin={() => closeInfoPage()}
          onOpenCheckout={() => setIsCheckoutOpen(true)}
        />

        <PlansCheckoutModal
          isOpen={isCheckoutOpen}
          initialTab="site"
          storeSlug={ownedLojaId}
          whatsappNumber={STORE_INFO.whatsappNumber}
          onClose={() => setIsCheckoutOpen(false)}
          onToast={showToast}
        />

        <ShareStoreModal
          isOpen={Boolean(shareModalTarget)}
          storeSlug={shareModalTarget?.slug ?? null}
          storeName={shareModalTarget?.name || 'Minha Loja'}
          isOwnerView={shareModalTarget?.isOwnerView ?? true}
          onClose={() => setShareModalTarget(null)}
          onToast={showToast}
        />
      </>
    );
  }

  const renewalWhatsLink = buildWhatsAppLink(
    STORE_INFO.whatsappNumber,
    `Olá Denise! Quero ativar/renovar minha loja "${lojaMeta?.brandName || activeLojaId}" (?loja=${activeLojaId || ''}) no Site Inteligente para Lojista.`,
  );

  if (activeLojaId && !isLoadingLojaMeta && lojaNotFound) {
    return (
      <div className="min-h-screen bg-linho text-texto flex items-center justify-center p-4">
        <div className="w-full max-w-md bg-linho-card border border-[#E2D9C8] rounded-2xl p-6 text-center space-y-4 shadow-sm">
          <Store className="w-10 h-10 text-oliva mx-auto" aria-hidden="true" />
          <h1 className="font-serif text-2xl font-bold text-oliva-escuro">Loja não encontrada</h1>
          <p className="text-sm text-[#5E635A] leading-relaxed">
            Não encontramos nenhuma loja com o código <strong>?loja={activeLojaId}</strong>.
          </p>
          <div className="flex flex-col gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => setIsCreateStoreOpen(true)}
              className="w-full px-5 py-3 rounded-xl bg-oliva text-white text-sm font-semibold hover:bg-oliva-escuro transition-colors cursor-pointer"
            >
              Criar Minha Loja
            </button>
            <button
              type="button"
              onClick={() => handleGoToStore(null)}
              className="w-full px-5 py-2.5 rounded-xl border border-[#D8CEBB] bg-linho text-oliva-escuro text-xs font-semibold hover:bg-[#EAE2D3] transition-colors cursor-pointer"
            >
              Voltar para a Loja Principal
            </button>
          </div>
          <CreateStoreModal
            isOpen={isCreateStoreOpen}
            signedInUser={user}
            existingLojaId={ownedLojaId}
            onClose={() => setIsCreateStoreOpen(false)}
            onCreated={(slug) => handleGoToStore(slug)}
            onSignInGoogle={handleSignInGoogleFromModal}
          />
        </div>
      </div>
    );
  }

  if (isStoreLocked) {
    const lockedReasonText =
      storeAccess.reason === 'trial_expired'
        ? 'Esta loja está reservada e aguardando ativação do plano mensal para liberar o painel e a vitrine.'
        : storeAccess.reason === 'subscription_expired'
          ? 'A assinatura mensal desta loja está vencida.'
          : 'Esta loja está temporariamente pausada pela administração.';
    return (
      <div className="min-h-screen bg-linho text-texto flex items-center justify-center p-4">
        <div className="w-full max-w-md bg-linho-card border border-dourado rounded-2xl p-6 sm:p-7 text-center space-y-4 shadow-md">
          <div className="w-12 h-12 rounded-2xl bg-[#FEF3C7] border border-[#F59E0B] flex items-center justify-center mx-auto">
            <Lock className="w-6 h-6 text-[#92400E]" aria-hidden="true" />
          </div>
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-oliva">
              Site Inteligente para Lojista
            </p>
            <h1 className="font-serif text-2xl font-bold text-oliva-escuro mt-1">
              {lojaMeta?.brandName || activeLojaId}
            </h1>
          </div>
          <p className="text-sm text-[#5E635A] leading-relaxed">
            {lockedReasonText} Nenhum produto ou foto foi apagado — assim que o plano for ativado,
            a vitrine e o painel voltam imediatamente.
          </p>
          <div className="flex flex-col gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => setIsCheckoutOpen(true)}
              className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-oliva text-white text-sm font-bold hover:bg-oliva-escuro transition-colors cursor-pointer"
            >
              <CreditCard className="w-4 h-4" aria-hidden="true" />
              <span>Pagar / Ativar Loja no Site</span>
            </button>
            <a
              href={renewalWhatsLink}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-1.5 py-1 text-xs font-semibold text-[#5E635A] hover:text-oliva-escuro underline"
            >
              <MessageCircle className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Já pagou ou precisa de suporte? WhatsApp</span>
            </a>
            <button
              type="button"
              onClick={() => handleGoToStore(null)}
              className="w-full px-5 py-2.5 rounded-xl border border-[#D8CEBB] bg-linho text-oliva-escuro text-xs font-semibold hover:bg-[#EAE2D3] transition-colors cursor-pointer"
            >
              Ir para a Página Principal
            </button>
            {user && (
              <button
                type="button"
                onClick={() => void handleSignOut()}
                className="text-xs font-semibold text-[#666B62] hover:text-oliva-escuro underline cursor-pointer pt-1"
              >
                Sair da conta ({user.email})
              </button>
            )}
          </div>
          <PlansCheckoutModal
            isOpen={isCheckoutOpen}
            initialTab="site"
            storeSlug={activeLojaId}
            whatsappNumber={STORE_INFO.whatsappNumber}
            onClose={() => setIsCheckoutOpen(false)}
            onToast={showToast}
          />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-linho text-texto pb-24">
      <Navbar
        brandName={storefront.brandName}
        logoUrl={logoUrl}
        isMainStore={!activeLojaId}
        isSignedIn={Boolean(user)}
        isAdmin={isAdmin}
        isAdminMode={isAdminMode}
        isAuthLoading={isAuthLoading}
        bagCount={bagTotalPieces}
        isPushActive={isPushActive}
        isUpdatingApp={isUpdatingApp}
        onToggleAdmin={handleToggleAdmin}
        onSignOut={() => void handleSignOutAndOpenLogin()}
        onOpenBag={() => setIsBagOpen(true)}
        onSelectLotes={() => handleSelectFeaturedCategory('lotes')}
        onSelectFardos={() => handleSelectFeaturedCategory('fardos')}
        onUpdateApp={() => void handleUpdateApp()}
        onClickBell={() => {
          const el = document.getElementById('comunidade-vip');
          if (el) {
            el.scrollIntoView({ behavior: 'smooth' });
          } else {
            void handleActivatePush();
          }
        }}
      />

      {feedback && (
        <div className="fixed top-20 right-4 z-[70] max-w-sm">
          <div
            role="status"
            className={`flex items-start gap-3 px-4 py-3 rounded-xl border text-xs font-semibold shadow-sm ${
              feedback.type === 'success'
                ? 'bg-[#DCFCE7] border-[#22C55E] text-[#166534]'
                : 'bg-[#FEE2E2] border-[#EF4444] text-[#991B1B]'
            }`}
          >
            <span className="flex-1 leading-relaxed">{feedback.text}</span>
            <button
              type="button"
              onClick={() => setFeedback(null)}
              aria-label="Fechar aviso"
              className="opacity-70 hover:opacity-100 cursor-pointer"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}

      <main>
        {isAdminMode && isAdmin && (
          <section
            id="painel-loja"
            className="max-w-[1200px] mx-auto px-4 sm:px-6 pt-4 sm:pt-6"
          >
            {activeLojaId && storeAccess.reason === 'trial' && (
              <div className="mb-4 bg-[#FEF3C7] border border-[#F59E0B] text-[#92400E] rounded-2xl px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs">
                <p className="font-semibold">
                  Período de cortesia ativo: restam{' '}
                  <strong>{storeAccess.daysLeft} dia(s)</strong> na loja{' '}
                  <strong>{lojaMeta?.brandName || activeLojaId}</strong>.
                </p>
                <a
                  href={renewalWhatsLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#92400E] text-white font-bold hover:opacity-90 transition-opacity"
                >
                  <MessageCircle className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Ativar Plano</span>
                </a>
              </div>
            )}

            {/* Admin Toolbar — immediately visible at the top */}
            <div className="mb-4 bg-linho-card border-2 border-dourado rounded-2xl p-4 shadow-sm space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-xs font-bold uppercase tracking-[0.12em] text-oliva">
                    {activeLojaId ? `Gerenciar Loja (${activeLojaId})` : 'Gerenciar Minha Loja'}
                  </p>
                  <p className="text-[11px] text-[#666B62] mt-0.5 break-all">
                    Conectada como {user?.email}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => openNewPecaModal('vestidos', '')}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-oliva text-white text-xs font-bold hover:bg-oliva-escuro transition-colors cursor-pointer"
                  >
                    <Plus className="w-4 h-4" aria-hidden="true" />
                    <span>Adicionar Peça</span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setShareModalTarget({
                        slug: activeLojaId,
                        name:
                          storefront.brandName ||
                          lojaMeta?.brandName ||
                          activeLojaId ||
                          STORE_INFO.brandName,
                        isOwnerView: true,
                      })
                    }
                    className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-dourado bg-linho text-oliva-escuro text-xs font-bold hover:bg-[#EAE2D3] transition-colors cursor-pointer"
                  >
                    <Share2 className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Compartilhar Loja</span>
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[#EFE8DA]">
                {isSuperAdmin && (
                  <button
                    type="button"
                    onClick={() => setIsSuperAdminStoresOpen(true)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-oliva-escuro text-[#F7E7C4] text-xs font-bold hover:opacity-95 transition-opacity cursor-pointer"
                  >
                    <ShieldCheck className="w-4 h-4" aria-hidden="true" />
                    <span>Lojas, Cortesia &amp; Meu Pix (SaaS)</span>
                  </button>
                )}

                {isAppGateMode && (
                  <button
                    type="button"
                    onClick={() => setBypassAppGate(false)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#D8CEBB] bg-white text-oliva-escuro text-xs font-semibold hover:bg-linho transition-colors cursor-pointer"
                  >
                    <Store className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Início do App</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => openNewPecaModal('lotes', 'Lote')}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-linho border border-oliva text-oliva text-xs font-semibold hover:bg-[#EAE2D3] transition-colors cursor-pointer"
                >
                  <Package className="w-4 h-4" aria-hidden="true" />
                  <span>Adicionar Lote</span>
                </button>

                <button
                  type="button"
                  onClick={() => openNewPecaModal('fardos', 'Fardo')}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-linho border border-oliva text-oliva text-xs font-semibold hover:bg-[#EAE2D3] transition-colors cursor-pointer"
                >
                  <Package className="w-4 h-4" aria-hidden="true" />
                  <span>Adicionar Fardo</span>
                </button>

                <button
                  type="button"
                  onClick={() => openStorefrontEditor('banner')}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-dourado text-oliva-escuro text-xs font-bold hover:bg-[#D4B26E] transition-colors cursor-pointer"
                >
                  <Megaphone className="w-4 h-4" aria-hidden="true" />
                  <span>Banner, Cores &amp; Textos</span>
                </button>

                <button
                  type="button"
                  onClick={() => setIsPushComposerOpen(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-linho border border-oliva text-oliva text-xs font-semibold hover:bg-[#EAE2D3] transition-colors cursor-pointer"
                >
                  <BellRing className="w-4 h-4" aria-hidden="true" />
                  <span>Push / Comunicado</span>
                </button>

                <button
                  type="button"
                  onClick={() => setIsAgendaModalOpen(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-linho border border-oliva text-oliva text-xs font-semibold hover:bg-[#EAE2D3] transition-colors cursor-pointer"
                >
                  <Calendar className="w-4 h-4" aria-hidden="true" />
                  <span>
                    Agenda
                    {pendingAgendamentosCount > 0 ? ` (${pendingAgendamentosCount})` : ''}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setIsVitrineManagerOpen(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-oliva text-oliva text-xs font-semibold hover:bg-linho transition-colors cursor-pointer"
                >
                  <Images className="w-4 h-4" aria-hidden="true" />
                  <span>
                    Vitrine ({activeVitrineSlides.length}/{SCHEMA_LIMITS.VITRINE_MAX_SLIDES})
                  </span>
                </button>

                <label className="relative inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-oliva text-oliva text-xs font-semibold hover:bg-linho transition-colors cursor-pointer">
                  <ImagePlus className="w-4 h-4" aria-hidden="true" />
                  <span>{isUploadingLogo ? 'Enviando...' : 'Trocar Logo'}</span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleLogoUpload}
                    disabled={isUploadingLogo}
                    className="sr-only"
                  />
                </label>

                <button
                  type="button"
                  onClick={() => void handleSyncPdvOutbound()}
                  disabled={isSyncingOutbound}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#EAE2D3] border border-dourado text-oliva-escuro text-xs font-bold hover:bg-[#E2D9C8] transition-colors disabled:opacity-60 cursor-pointer"
                >
                  <ArrowDownUp
                    className={`w-3.5 h-3.5 ${isSyncingOutbound ? 'animate-spin' : ''}`}
                    aria-hidden="true"
                  />
                  <span>{isSyncingOutbound ? 'Sincronizando...' : 'Sincronizar PDV'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => setIsPdvModalOpen(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-oliva bg-white text-oliva text-xs font-semibold hover:bg-linho transition-colors cursor-pointer"
                >
                  <Link2 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>
                    {pdvConfig.pdvToken.trim() ? 'PDV Cérebro (Ativo)' : 'Conectar PDV'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setIsFreteModalOpen(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-dourado bg-white text-oliva-escuro text-xs font-semibold hover:bg-linho transition-colors cursor-pointer"
                >
                  <Truck className="w-3.5 h-3.5 text-oliva" aria-hidden="true" />
                  <span>
                    {freteConfig.enabled ? 'Frete (SuperFrete)' : 'Configurar Frete'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => void handleRefreshFromCloud()}
                  disabled={isRefreshingCatalog}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[#E2D9C8] bg-white text-oliva-escuro text-xs font-semibold hover:bg-linho transition-colors disabled:opacity-60 cursor-pointer"
                >
                  <RefreshCw
                    className={`w-3.5 h-3.5 ${isRefreshingCatalog ? 'animate-spin' : ''}`}
                    aria-hidden="true"
                  />
                  <span>{isRefreshingCatalog ? 'Atualizando...' : 'Atualizar'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => void handleUpdateApp()}
                  disabled={isUpdatingApp}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-dourado bg-linho text-oliva-escuro text-xs font-semibold hover:bg-[#EAE2D3] transition-colors disabled:opacity-60 cursor-pointer"
                >
                  <RefreshCw
                    className={`w-3.5 h-3.5 text-oliva ${isUpdatingApp ? 'animate-spin' : ''}`}
                    aria-hidden="true"
                  />
                  <span>{isUpdatingApp ? 'Atualizando App...' : 'Atualizar App'}</span>
                </button>

                <button
                  type="button"
                  onClick={handleSignOut}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#FEE2E2] border border-[#FCA5A5] text-[#991B1B] text-xs font-semibold hover:bg-[#FECACA] transition-colors cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Sair</span>
                </button>
              </div>
            </div>

            <AdminStockSummary
              items={items}
              pdvConnected={Boolean(pdvConfig.pdvToken.trim())}
              isSyncingPdv={isSyncingOutbound}
              onOpenPdvConfig={() => setIsPdvModalOpen(true)}
              onSyncPdv={() => void handleSyncPdvOutbound()}
            />
          </section>
        )}

        <PromoBanner
          banner={storefront.promoBanner}
          isAdminMode={isAdminMode && isAdmin}
          whatsappNumber={storeWa.number}
          storeName={storefront.brandName}
          onAction={handlePromoBannerAction}
          onOpenEditor={() => openStorefrontEditor('banner')}
        />

        <Hero
          logoUrl={logoUrl}
          availableCount={availableCount}
          slides={activeVitrineSlides}
          storefront={storefront}
          isAdminMode={isAdminMode && isAdmin}
          whatsappNumber={storeWa.number}
          onOpenVitrineManager={() => setIsVitrineManagerOpen(true)}
          onOpenStorefrontEditor={() => openStorefrontEditor('hero')}
          onToggleSlideSold={handleQuickToggleSlideSold}
          onDeleteSlide={handleQuickDeleteSlide}
        />

        {!activeLojaId && (
          <PricingMethodBanner whatsappNumber={storeWa.number} />
        )}

        {/* Featured Categories */}
        <FeaturedCategories
          activeFilter={activeFilter}
          storefront={storefront}
          isAdminMode={isAdminMode && isAdmin}
          onSelectCategory={handleSelectFeaturedCategory}
          onOpenEditor={() => openStorefrontEditor('categorias')}
        />

        {/* WhatsApp VIP, Facebook Page & Push Notifications */}
        <CommunityPushSection
          community={storefront.community}
          latestComunicado={comunicados[0] || null}
          pushPermission={pushPermission}
          isPushActive={isPushActive}
          isAdminMode={isAdminMode && isAdmin}
          onActivatePush={handleActivatePush}
          onTestPush={handleTestPush}
          onOpenEditor={() => openStorefrontEditor('comunidade')}
          onOpenPushComposer={() => setIsPushComposerOpen(true)}
        />

        {/* Achadinhos Raros Section */}
        <section id="achadinhos" className="max-w-[1200px] mx-auto px-4 sm:px-6 pb-8">
          <div className="bg-linho-card border border-[#E2D9C8] rounded-2xl p-5 sm:p-7">
            <div className="flex flex-wrap items-center justify-between gap-4 mb-5">
              <div>
                {storefront.achadinhosEyebrow.trim() && (
                  <p className="text-xs font-semibold uppercase tracking-[0.14em] text-oliva mb-1">
                    {storefront.achadinhosEyebrow}
                  </p>
                )}
                <h2 className="font-serif text-2xl sm:text-3xl font-bold text-oliva-escuro">
                  {storefront.achadinhosTitle || 'Achadinhos Raros'}
                </h2>
              </div>

              {isAdminMode && isAdmin && (
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => openStorefrontEditor('categorias')}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-dourado bg-linho text-oliva text-xs font-semibold hover:bg-[#EAE2D3] transition-colors cursor-pointer"
                  >
                    <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Editar Título</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => openNewPecaModal('achadinhos', 'Achadinho Raro')}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-oliva text-white text-xs font-semibold hover:bg-oliva-escuro transition-colors cursor-pointer"
                  >
                    <Sparkles className="w-4 h-4" aria-hidden="true" />
                    <span>Adicionar Achadinho Raro</span>
                  </button>
                </div>
              )}
            </div>

            {achadinhosItems.length > 0 ? (
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-5">
                {achadinhosItems.map((item) => (
                  <ProductCard
                    key={`achado-${item.id}`}
                    item={item}
                    isAdminMode={isAdminMode && isAdmin}
                    inBag={bagSelections.some((s) => s.pecaId === item.id)}
                    whatsappNumber={storeWa.number}
                    storeName={storefront.brandName}
                    onToggleBag={handleToggleBag}
                    onOpenDetail={setDetailItem}
                    onToggleSold={handleToggleSold}
                    onTogglePartSold={handleTogglePartSold}
                    onEdit={(target) => {
                      setEditingItem(target);
                      setIsFormOpen(true);
                    }}
                    onRequestDelete={setDeletingItem}
                    onShareFeedback={showToast}
                  />
                ))}
              </div>
            ) : (
              <div className="bg-linho border border-dashed border-[#E2D9C8] rounded-xl p-6 text-center">
                {quotaExceeded && items.length === 0 ? (
                  <p className="text-sm text-[#92400E] max-w-lg mx-auto leading-relaxed font-medium">
                    Suas peças estão salvas no banco de dados e nada foi apagado. Elas voltam a
                    aparecer automaticamente assim que a cota diária gratuita renovar.
                  </p>
                ) : (
                  <>
                    <p className="text-sm text-[#666B62] max-w-lg mx-auto leading-relaxed">
                      Aqui ficam as peças especiais com até 15 fotos, etiqueta{' '}
                      <strong className="text-oliva-escuro">Achadinho Raro</strong> sobre a foto, botão de{' '}
                      <strong className="text-oliva-escuro">Vendido</strong> e exclusão direta.
                    </p>
                    {isAdminMode && isAdmin && (
                      <button
                        type="button"
                        onClick={() => openNewPecaModal('achadinhos', 'Achadinho Raro')}
                        className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-oliva text-white text-xs font-semibold hover:bg-oliva-escuro transition-colors cursor-pointer"
                      >
                        <Plus className="w-4 h-4" aria-hidden="true" />
                        <span>Publicar Primeiro Achadinho Raro</span>
                      </button>
                    )}
                  </>
                )}
              </div>
            )}
          </div>
        </section>

        {/* Catalog Section */}
        <section id="vitrine" className="max-w-[1200px] mx-auto px-4 sm:px-6 pt-2">
          {quotaExceeded && (
            <div
              role="status"
              className="mb-6 bg-[#FEF3C7] border border-[#F59E0B] text-[#92400E] rounded-2xl p-4 text-xs leading-relaxed space-y-1"
            >
              <p className="font-bold">
                Limite diário gratuito de consultas do banco de dados atingido hoje.
              </p>
              <p>
                A cota gratuita renova automaticamente na virada do dia (meia-noite no horário do
                Pacífico / cerca de 5h da manhã no Brasil).
                {items.length > 0
                  ? ' As peças salvas recentemente neste aparelho continuam visíveis normalmente.'
                  : ''}
              </p>
            </div>
          )}

          {/* Vitrine / Novidades da Semana Header */}
          <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
            <div>
              {activeFilter === 'perdidas' ? (
                <>
                  <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#991B1B] mb-1">
                    Arquivo de Peças Vendidas · Já foram para outro guarda-roupa
                  </p>
                  <h2 className="font-serif text-2xl sm:text-3xl font-bold text-oliva-escuro">
                    Peças que você perdeu!
                  </h2>
                </>
              ) : (
                <>
                  {storefront.vitrineEyebrow.trim() && (
                    <p className="text-xs font-semibold uppercase tracking-[0.14em] text-oliva mb-1">
                      {storefront.vitrineEyebrow}
                    </p>
                  )}
                  <h2 className="font-serif text-2xl sm:text-3xl font-bold text-oliva-escuro">
                    {storefront.vitrineTitle || 'Novidades da Semana'}
                  </h2>
                </>
              )}
            </div>

            {isAdminMode && isAdmin && (
              <button
                type="button"
                onClick={() => openStorefrontEditor('categorias')}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-dourado bg-linho-card text-oliva text-xs font-semibold hover:bg-[#EAE2D3] transition-colors cursor-pointer"
              >
                <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Editar Título</span>
              </button>
            )}
          </div>

          {/* Filter Bar & Search */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
            <div
              role="tablist"
              aria-label="Filtrar peças por categoria"
              className="flex items-center gap-1.5 overflow-x-auto pb-1 md:pb-0"
            >
              {FILTER_TABS.map((tab) => {
                const isActive = activeFilter === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => setActiveFilter(tab.id)}
                    className={`px-3.5 py-2 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                      isActive
                        ? 'bg-oliva text-white'
                        : 'bg-linho-card border border-[#E2D9C8] text-texto hover:bg-[#EAE2D3]'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            <div className="relative w-full md:w-64 shrink-0">
              <Search
                className="w-4 h-4 text-[#666B62] absolute left-3.5 top-1/2 -translate-y-1/2"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Buscar peça ou tamanho..."
                aria-label="Buscar peça ou tamanho"
                className="w-full pl-9 pr-4 py-2 rounded-xl bg-linho-card border border-[#E2D9C8] text-xs text-texto placeholder:text-[#666B62] focus:outline-none focus:border-oliva"
              />
            </div>
          </div>

          {/* Product Grid */}
          {isLoadingCatalog ? (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-5">
              {[1, 2, 3, 4].map((n) => (
                <div
                  key={n}
                  className="bg-linho-card border border-[#E2D9C8] rounded-2xl overflow-hidden animate-pulse"
                >
                  <div className="aspect-[3/4] bg-[#EAE2D3]" />
                  <div className="p-4 space-y-2.5">
                    <div className="h-3 w-24 bg-[#EAE2D3] rounded" />
                    <div className="h-4 w-3/4 bg-[#EAE2D3] rounded" />
                    <div className="h-5 w-16 bg-[#EAE2D3] rounded" />
                  </div>
                </div>
              ))}
            </div>
          ) : filteredItems.length === 0 ? (
            <div className="bg-linho-card border border-dashed border-[#E2D9C8] rounded-2xl p-10 text-center">
              <h2 className="font-serif text-2xl font-bold text-oliva mb-2">
                {quotaExceeded && items.length === 0
                  ? 'Suas peças estão salvas e seguras!'
                  : items.length === 0
                    ? 'Vitrine pronta para receber suas peças'
                    : 'Nenhuma peça encontrada neste filtro'}
              </h2>
              <p className="text-sm text-[#666B62] max-w-md mx-auto mb-5 leading-relaxed">
                {quotaExceeded && items.length === 0
                  ? 'Nada foi apagado! A vitrine está temporariamente pausada porque o limite diário gratuito de visualizações do banco foi atingido hoje. Assim que a cota renovar (meia-noite no Pacífico / cerca de 5h da manhã no Brasil), todas as suas roupas reaparecem automaticamente.'
                  : items.length === 0
                    ? 'Clique em Gerenciar Loja no topo, faça login com sua conta Google e toque em Adicionar Peça para subir fotos direto do celular.'
                    : 'Tente limpar a busca ou selecionar outra categoria acima.'}
              </p>
              {!quotaExceeded && items.length === 0 && isAdminMode && isAdmin && (
                <button
                  type="button"
                  onClick={() => openNewPecaModal('vestidos', '')}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-oliva text-white text-sm font-semibold hover:bg-oliva-escuro transition-colors cursor-pointer"
                >
                  <Plus className="w-4 h-4" aria-hidden="true" />
                  <span>Adicionar Primeira Peça</span>
                </button>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-5">
              {filteredItems.map((item) => (
                <ProductCard
                  key={item.id}
                  item={item}
                  isAdminMode={isAdminMode && isAdmin}
                  inBag={bagSelections.some((s) => s.pecaId === item.id)}
                  whatsappNumber={storeWa.number}
                  storeName={storefront.brandName}
                  onToggleBag={handleToggleBag}
                  onOpenDetail={setDetailItem}
                  onToggleSold={handleToggleSold}
                  onTogglePartSold={handleTogglePartSold}
                  onEdit={(target) => {
                    setEditingItem(target);
                    setIsFormOpen(true);
                  }}
                  onRequestDelete={setDeletingItem}
                  onShareFeedback={showToast}
                />
              ))}
            </div>
          )}

          <StoreScheduleSection
            fixedStore={storefront.fixedStore}
            slotsMap={agendaSlots}
            isAdminMode={isAdminMode && isAdmin}
            pendingCount={pendingAgendamentosCount}
            whatsappNumber={storeWa.number}
            storeName={storefront.brandName}
            onOpenStoreEditor={() => openStorefrontEditor('loja')}
            onOpenAgendaAdmin={() => setIsAgendaModalOpen(true)}
            onSubmitBooking={handleSubmitBooking}
            onAdminToggleSlotBlock={handleAdminToggleSlotBlock}
          />

          <InfoSection
            info={storefront.infoSection}
            isAdminMode={isAdminMode && isAdmin}
            onOpenEditor={() => openStorefrontEditor('entrega')}
            showShippingCalculator={freteConfig.enabled}
            isFlagship={!activeLojaId}
            originCep={freteConfig.originCep}
            proxyUrl={freteConfig.proxyUrl}
            bagTotalPieces={bagTotalPieces}
            bagTotalWeightKg={bagTotalWeightKg}
            bagPackageDims={bagPackageDims}
            whatsappNumber={storeWa.number}
            storeName={storefront.brandName}
          />
        </section>
      </main>

      <footer className="max-w-[1200px] mx-auto px-4 sm:px-6 pt-10 pb-4 text-center text-xs text-[#666B62] space-y-2">
        <p className="font-semibold text-oliva">
          {storefront.brandName || STORE_INFO.brandName}
          {storefront.heroEyebrow.trim() ? ` — ${storefront.heroEyebrow.trim()}` : ''}
        </p>
        <p>
          WhatsApp: {storeWa.display}
          {storefront.contact?.instagramHandle?.trim()
            ? ` · ${storefront.contact.instagramHandle.trim()}`
            : ''}
          {storefront.contact?.footerNote?.trim()
            ? ` · ${storefront.contact.footerNote.trim()}`
            : ' · Compra Inteligente & Moda Sustentável'}
        </p>
        {(storefront.community.whatsappGroupUrl || storefront.community.facebookPageUrl) && (
          <div className="flex flex-wrap items-center justify-center gap-4 pt-1">
            {storefront.community.whatsappGroupUrl && (
              <a
                href={storefront.community.whatsappGroupUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-[#166534] hover:underline"
              >
                Grupo VIP WhatsApp
              </a>
            )}
            {storefront.community.facebookPageUrl && (
              <a
                href={storefront.community.facebookPageUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-[#1D4ED8] hover:underline"
              >
                Facebook da Loja
              </a>
            )}
          </div>
        )}
        <div className="pt-3 mt-3 border-t border-[#E2D9C8]/70 flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-[11px]">
          <button
            type="button"
            onClick={() =>
              setShareModalTarget({
                slug: activeLojaId,
                name: storefront.brandName || lojaMeta?.brandName || activeLojaId || STORE_INFO.brandName,
                isOwnerView: isAdmin,
              })
            }
            className="font-semibold text-oliva hover:underline cursor-pointer inline-flex items-center gap-1"
          >
            <Share2 className="w-3 h-3" aria-hidden="true" />
            <span>Compartilhar Loja</span>
          </button>
          <button
            type="button"
            onClick={() => void handleUpdateApp()}
            disabled={isUpdatingApp}
            className="font-semibold text-oliva hover:underline cursor-pointer inline-flex items-center gap-1 disabled:opacity-60"
          >
            <RefreshCw className={`w-3 h-3 ${isUpdatingApp ? 'animate-spin' : ''}`} aria-hidden="true" />
            <span>{isUpdatingApp ? 'Atualizando App...' : 'Atualizar Aplicativo'}</span>
          </button>
          <button
            type="button"
            onClick={() => openInfoPage('sobre')}
            className="font-semibold text-oliva hover:underline cursor-pointer"
          >
            Sobre o App &amp; Planos
          </button>
          <button
            type="button"
            onClick={() => setIsLoginModalOpen(true)}
            className="hover:text-oliva-escuro hover:underline cursor-pointer"
          >
            Área do Lojista
          </button>
          <button
            type="button"
            onClick={() => openInfoPage('termos')}
            className="hover:text-oliva-escuro hover:underline cursor-pointer"
          >
            Termos de Uso
          </button>
          <button
            type="button"
            onClick={() => openInfoPage('privacidade')}
            className="hover:text-oliva-escuro hover:underline cursor-pointer"
          >
            Política de Privacidade
          </button>
          <button
            type="button"
            onClick={() => openInfoPage('excluir-conta')}
            className="hover:text-oliva-escuro hover:underline cursor-pointer"
          >
            Excluir Conta
          </button>
        </div>
      </footer>

      {/* Compact Sticky WhatsApp CTA */}
      <a
        href={floatingWhatsLink}
        target="_blank"
        rel="noopener noreferrer"
        className="fixed bottom-4 right-4 z-30 inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-[#25D366] text-white text-xs sm:text-sm font-semibold shadow-md hover:bg-[#1EBE5B] transition-colors"
      >
        <MessageCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
        <span>WhatsApp</span>
      </a>

      {/* Modals & Drawer */}
      <PecaFormModal
        isOpen={isFormOpen}
        editingItem={editingItem}
        defaultCategory={formDefaultCategory}
        defaultBadgeText={formDefaultBadge}
        onClose={() => {
          setIsFormOpen(false);
          setEditingItem(null);
        }}
        onSave={handleSavePeca}
        saveProgressText={saveMediaProgress}
        onReauthGoogle={handleReauthGoogle}
      />

      <ProductDetailModal
        item={activeDetailItem}
        isAdminMode={isAdminMode && isAdmin}
        inBag={Boolean(activeDetailBagSelection)}
        initialSelectedPartIds={activeDetailBagSelection?.selectedPartIds}
        whatsappNumber={storeWa.number}
        storeName={storefront.brandName}
        productFallbackDesc={storefront.productFallbackDesc}
        availabilityNote={storefront.availabilityNote}
        showShippingCalculator={freteConfig.enabled}
        isFlagship={!activeLojaId}
        originCep={freteConfig.originCep}
        proxyUrl={freteConfig.proxyUrl}
        onClose={handleCloseDetailModal}
        onSaveBagSelection={handleSaveBagSelection}
        onRemoveFromBag={handleRemoveFromBag}
        onTogglePartSold={handleTogglePartSold}
        onAdjustStockSize={handleAdjustStockSize}
        onEdit={(target) => {
          handleCloseDetailModal();
          setEditingItem(target);
          setIsFormOpen(true);
        }}
        onShareFeedback={showToast}
      />

      <BagDrawer
        isOpen={isBagOpen}
        items={bagItems}
        whatsappNumber={storeWa.number}
        storeName={storefront.brandName}
        showShippingCalculator={freteConfig.enabled}
        isFlagship={!activeLojaId}
        originCep={freteConfig.originCep}
        proxyUrl={freteConfig.proxyUrl}
        onClose={() => setIsBagOpen(false)}
        onRemoveItem={handleRemoveFromBag}
        onClearBag={() => setBagSelections([])}
        onShareFeedback={showToast}
      />

      <ConfirmModal
        isOpen={Boolean(deletingItem)}
        title="Excluir peça da vitrine?"
        description={
          deletingItem
            ? `Tem certeza que deseja excluir "${deletingItem.title}"? Esta ação não pode ser desfeita.`
            : ''
        }
        isSubmitting={isDeleting}
        onCancel={() => setDeletingItem(null)}
        onConfirm={handleConfirmDelete}
      />

      <VitrineManagerModal
        isOpen={isVitrineManagerOpen}
        cloudSlides={cloudSlides}
        onClose={() => setIsVitrineManagerOpen(false)}
        onSaveSlide={handleSaveVitrineSlide}
        onRestoreDefaultSlide={handleRestoreDefaultVitrineSlide}
      />

      <PdvIntegrationModal
        isOpen={isPdvModalOpen}
        config={pdvConfig}
        catalogCount={items.length}
        isSyncingOutbound={isSyncingOutbound}
        isPushingCatalog={isPushingCatalog}
        pushProgress={pdvPushProgress}
        lastSyncSummary={pdvLastSummary}
        onClose={() => setIsPdvModalOpen(false)}
        onSaveConfig={handleSavePdvConfig}
        onSyncOutbound={handleSyncPdvOutbound}
        onPushCatalog={handlePushCatalogToPdv}
      />

      <FreteConfigModal
        isOpen={isFreteModalOpen}
        isFlagship={!activeLojaId}
        storeName={storefront.brandName}
        config={freteConfig}
        onClose={() => setIsFreteModalOpen(false)}
        onSave={handleSaveFreteConfig}
        onToast={showToast}
      />

      <StorefrontEditorModal
        isOpen={isStorefrontEditorOpen}
        initialTab={storefrontEditorTab}
        config={storefront}
        onClose={() => {
          applyStorefrontTheme(storefront.theme);
          setIsStorefrontEditorOpen(false);
        }}
        onSave={handleSaveStorefront}
      />

      <AgendaAdminModal
        isOpen={isAgendaModalOpen}
        agendamentos={agendamentos}
        fixedStore={storefront.fixedStore}
        isLoading={isLoadingAgendamentos}
        onClose={() => setIsAgendaModalOpen(false)}
        onRefresh={loadAgendamentos}
        onUpdateStatus={handleUpdateAgendamentoStatus}
        onDelete={handleDeleteAgendamento}
      />

      <PushComunicadoModal
        isOpen={isPushComposerOpen}
        comunicados={comunicados}
        onClose={() => setIsPushComposerOpen(false)}
        onPublish={handlePublishComunicado}
        onDelete={handleDeleteComunicado}
      />

      <LoginModal
        isOpen={isLoginModalOpen}
        brandName={storefront.brandName}
        logoUrl={logoUrl}
        isAuthLoading={isAuthLoading}
        signedInEmail={user?.email}
        emailVerified={user?.emailVerified}
        userCpfMasked={userCpfMasked}
        isAdmin={isAdmin}
        ownedLojaId={ownedLojaId}
        isTenantStore={Boolean(activeLojaId)}
        onClose={() => setIsLoginModalOpen(false)}
        onSignInGoogle={handleSignInGoogleFromModal}
        onSignInEmail={handleSignInEmailFromModal}
        onCreateEmailAccount={handleCreateEmailAccountFromModal}
        onResetPassword={handleResetPasswordFromModal}
        onResetPasswordByCpf={handleResetPasswordByCpfFromModal}
        onLinkCpf={handleLinkCpfFromModal}
        onResendVerification={handleResendVerificationFromModal}
        onSignOut={handleSignOut}
        onEnterAdminPanel={() => setIsAdminMode(true)}
        onOpenInfoPage={openInfoPage}
        onOpenCreateStore={() => setIsCreateStoreOpen(true)}
        onGoToOwnedStore={(slug) => handleGoToStore(slug)}
      />

      <CreateStoreModal
        isOpen={isCreateStoreOpen}
        signedInUser={user}
        existingLojaId={ownedLojaId}
        onClose={() => setIsCreateStoreOpen(false)}
        onCreated={(slug) => handleGoToStore(slug)}
        onSignInGoogle={handleSignInGoogleFromModal}
      />

      <SuperAdminStoresModal
        isOpen={isSuperAdminStoresOpen}
        onClose={() => setIsSuperAdminStoresOpen(false)}
        onToast={showToast}
      />

      <InfoPagesModal
        isOpen={isInfoPageOpen}
        initialTab={infoPageTab}
        brandName={storefront.brandName}
        whatsappNumber={storeWa.number}
        whatsappDisplay={storeWa.display}
        onClose={closeInfoPage}
        onOpenLogin={() => setIsLoginModalOpen(true)}
        onOpenCheckout={() => setIsCheckoutOpen(true)}
      />

      <PlansCheckoutModal
        isOpen={isCheckoutOpen}
        initialTab="site"
        storeSlug={activeLojaId}
        whatsappNumber={STORE_INFO.whatsappNumber}
        onClose={() => setIsCheckoutOpen(false)}
        onToast={showToast}
      />

      <ShareStoreModal
        isOpen={Boolean(shareModalTarget)}
        storeSlug={shareModalTarget?.slug ?? null}
        storeName={shareModalTarget?.name || storefront.brandName || STORE_INFO.brandName}
        isOwnerView={shareModalTarget?.isOwnerView ?? true}
        onClose={() => setShareModalTarget(null)}
        onToast={showToast}
      />
    </div>
  );
}
