import { Timestamp } from 'firebase/firestore';

export type PecaCategory =
  | 'achadinhos'
  | 'moda-sustentavel'
  | 'boutique'
  | 'madureira'
  | 'kit-4-brinde'
  | 'vestidos'
  | 'blusas'
  | 'destaques'
  | 'lotes'
  | 'fardos';

export type FilterOption = 'disponiveis' | 'perdidas' | PecaCategory;

export interface MediaItem {
  type: 'image' | 'video';
  src: string;
  partId?: string;
  label?: string;
}

export interface PecaPart {
  id: string;
  name: string;
  size?: string;
  desc?: string;
  price: string;
  sold: boolean;
}

export interface SizeStockItem {
  size: string;
  qty: number;
}

export interface PecaMeasurements {
  ombro?: string;
  busto?: string;
  cintura?: string;
  quadril?: string;
  comprimento?: string;
  largura?: string;
  perna?: string;
  manga?: string;
  braco?: string;
  peso?: string;
  pacoteComp?: string;
  pacoteLarg?: string;
  pacoteAlt?: string;
  nota?: string;
}

export interface Peca {
  id: string;
  title: string;
  size: string;
  price: string;
  category: PecaCategory;
  desc: string;
  badgeText?: string;
  sku?: string;
  brand?: string;
  buyCost?: string;
  sold: boolean;
  media: MediaItem[];
  extraMediaCount?: number;
  parts?: PecaPart[];
  stockBySize?: SizeStockItem[];
  measurements?: PecaMeasurements;
  ownerId: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface PdvConfig {
  storeId: string;
  pdvToken: string;
  webhookUrl: string;
  outboundUrl: string;
  autoSync: boolean;
  lastOutboundSyncAt?: string;
  updatedBy?: string;
  updatedAt?: Timestamp | null;
}

export const DEFAULT_PDV_CONFIG: PdvConfig = {
  storeId: 'brecho_JXKVlmXi3cRQuKspV4TiRHG7',
  pdvToken: '',
  webhookUrl: 'https://calculadoracerebro.com.br/api/brecho-site/webhook',
  outboundUrl: 'https://calculadoracerebro.com.br/api/brecho-site/outbound',
  autoSync: true,
};

export interface BagSelection {
  pecaId: string;
  selectedPartIds?: string[];
}

export type PromoBannerTarget =
  | 'disponiveis'
  | 'kit-4-brinde'
  | 'lotes'
  | 'fardos'
  | 'achadinhos'
  | 'whatsapp';

export interface PromoBannerConfig {
  enabled: boolean;
  badge: string;
  title: string;
  subtitle: string;
  buttonText: string;
  target: PromoBannerTarget;
  imageUrl: string;
}

export interface StorefrontCategoryCardConfig {
  title: string;
  subtitle: string;
  visible: boolean;
}

export interface StorefrontInfoSectionConfig {
  eyebrow: string;
  title: string;
  card1Title: string;
  card1Text: string;
  card2Title: string;
  card2Text: string;
  card3Title: string;
  card3Text: string;
  card4Title: string;
  card4Text: string;
}

export interface StorefrontFixedStoreConfig {
  enabled: boolean;
  eyebrow: string;
  title: string;
  addressLabel: string;
  addressText: string;
  hoursSummary: string;
  commitmentHeadline: string;
  commitmentPolicy: string;
  slots: string[];
}

export type AgendamentoStatus = 'pending' | 'confirmed' | 'blocked' | 'cancelled' | 'no_show';

export interface AgendaSlot {
  id: string; // YYYY-MM-DD_HH-MM
  date: string; // YYYY-MM-DD
  time: string; // HH:MM
  status: 'pending' | 'confirmed' | 'blocked';
  updatedAt?: Timestamp | null;
}

export interface Agendamento {
  id: string;
  date: string;
  time: string;
  slotKey: string;
  clientName: string;
  whatsapp: string;
  notes: string;
  acceptedCommitment: boolean;
  status: AgendamentoStatus;
  adminNote?: string;
  confirmedBy?: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface StorefrontCommunityConfig {
  enabled: boolean;
  eyebrow: string;
  title: string;
  whatsappGroupUrl: string;
  whatsappGroupTitle: string;
  whatsappGroupDesc: string;
  facebookPageUrl: string;
  facebookPageTitle: string;
  facebookPageDesc: string;
  pushTitle: string;
  pushDesc: string;
}

export type ComunicadoTag = 'novidades' | 'comunicado' | 'promocao';

export interface Comunicado {
  id: string;
  title: string;
  body: string;
  tag: ComunicadoTag;
  targetHash: string;
  createdBy: string;
  createdAt?: Timestamp | null;
}

export interface StorefrontThemeConfig {
  primary: string;
  primaryDark: string;
  accent: string;
  background: string;
  surface: string;
  text: string;
}

export const DEFAULT_THEME_CONFIG: StorefrontThemeConfig = {
  primary: '#3B4A38',
  primaryDark: '#293527',
  accent: '#C5A059',
  background: '#F7F3EB',
  surface: '#FFFDF9',
  text: '#2D312B',
};

export const THEME_PRESETS: { id: string; label: string; theme: StorefrontThemeConfig }[] = [
  {
    id: 'oliva-dourado',
    label: 'Oliva & Dourado (Padrão)',
    theme: { ...DEFAULT_THEME_CONFIG },
  },
  {
    id: 'terracota-areia',
    label: 'Terracota & Areia',
    theme: {
      primary: '#8B4A32',
      primaryDark: '#5E2F1E',
      accent: '#C99A5B',
      background: '#FAF4EE',
      surface: '#FFFDFB',
      text: '#332622',
    },
  },
  {
    id: 'preto-champagne',
    label: 'Preto & Champagne',
    theme: {
      primary: '#232326',
      primaryDark: '#111113',
      accent: '#C6A35F',
      background: '#F7F6F3',
      surface: '#FFFFFF',
      text: '#1E1E21',
    },
  },
  {
    id: 'marsala-creme',
    label: 'Marsala & Creme',
    theme: {
      primary: '#6E2A3C',
      primaryDark: '#4B1926',
      accent: '#D1A66B',
      background: '#FBF5F3',
      surface: '#FFFDFD',
      text: '#332428',
    },
  },
  {
    id: 'marinho-linho',
    label: 'Azul Marinho & Linho',
    theme: {
      primary: '#233B5D',
      primaryDark: '#162740',
      accent: '#C5A059',
      background: '#F4F6F9',
      surface: '#FFFFFF',
      text: '#1F2937',
    },
  },
];

export interface StorefrontContactConfig {
  whatsappNumber: string;
  whatsappDisplay: string;
  instagramHandle?: string;
  footerNote?: string;
}

export interface StorefrontConfig {
  brandName: string;
  heroEyebrow: string;
  heroLocation: string;
  heroTitle: string;
  heroSubtitle: string;
  promoHighlightLeft: string;
  promoHighlightRight: string;
  achadinhosEyebrow: string;
  achadinhosTitle: string;
  vitrineEyebrow: string;
  vitrineTitle: string;
  promoBanner: PromoBannerConfig;
  catModaSustentavel: StorefrontCategoryCardConfig;
  catBoutique: StorefrontCategoryCardConfig;
  catMadureira: StorefrontCategoryCardConfig;
  catKit4: StorefrontCategoryCardConfig;
  catLotes: StorefrontCategoryCardConfig;
  catFardos: StorefrontCategoryCardConfig;
  infoSection: StorefrontInfoSectionConfig;
  fixedStore: StorefrontFixedStoreConfig;
  community: StorefrontCommunityConfig;
  theme?: StorefrontThemeConfig;
  contact?: StorefrontContactConfig;
  productFallbackDesc?: string;
  availabilityNote?: string;
}

export const DEFAULT_STOREFRONT_CONFIG: StorefrontConfig = {
  brandName: 'Denise Jesus',
  heroEyebrow: 'Garimpo & Brechó · Loja do 10',
  heroLocation: 'Curadoria feminina no Rio de Janeiro',
  heroTitle: 'Moda Sustentável & Boutique de Seminovos',
  heroSubtitle:
    'Peças selecionadas, higienizadas e cheias de estilo com preço justo. Garanta a sua pelo WhatsApp antes que acabe.',
  promoHighlightLeft: '30 Peças por R$ 150 (R$ 5 cada) · Frete Grátis',
  promoHighlightRight: '3 Peças por R$ 10 · 100 a 200 Peças: R$ 3,33 cada',
  achadinhosEyebrow: 'Curadoria Especial · Até 15 fotos por peça',
  achadinhosTitle: 'Achadinhos Raros',
  vitrineEyebrow: 'Chegou Agora · Somente Peças Disponíveis',
  vitrineTitle: 'Novidades da Semana',
  promoBanner: {
    enabled: false,
    badge: 'NOVO MÉTODO · FRETE GRÁTIS',
    title: '30 Peças por R$ 150,00 (R$ 5 cada)',
    subtitle:
      'Frete grátis Correios/SuperFrete · 3 peças por R$ 10 · 1 peça de R$ 5 a R$ 20 · Lotes de 100 a 200 peças por R$ 3,33 cada.',
    buttonText: 'Quero Aproveitar',
    target: 'whatsapp',
    imageUrl: '',
  },
  catModaSustentavel: {
    title: 'Moda Sustentável',
    subtitle: 'Peças higienizadas e garimpadas com carinho',
    visible: true,
  },
  catBoutique: {
    title: 'Boutique',
    subtitle: 'Bolsas, acessórios e peças selecionadas (consulte preços)',
    visible: true,
  },
  catMadureira: {
    title: 'Madureira',
    subtitle: 'Retirada Correios às sextas ou sábados · R. Carolina Machado, 534',
    visible: true,
  },
  catKit4: {
    title: '3 Peças por R$ 10',
    subtitle: 'Frete grátis Correios ou Uber por perto',
    visible: true,
  },
  catLotes: {
    title: 'Lotes (30 Peças)',
    subtitle: '30 peças por R$ 150 (R$ 5 cada) · Frete grátis',
    visible: true,
  },
  catFardos: {
    title: '100 a 200 Peças',
    subtitle: 'R$ 3,33 cada · SuperFrete grátis na retirada em Madureira',
    visible: true,
  },
  infoSection: {
    eyebrow: 'Envio e Retirada',
    title: 'Como Comprar, Retirar e Receber',
    card1Title: 'Retirada em Madureira (Correios)',
    card1Text:
      'Sextas ou sábados na R. Carolina Machado, 534 — Galeria Opção Feira Shopping (Ponto Postal). CEP destino aprox. 21351-050 (confirme no ponto postal). SuperFrete (Correios) grátis para 100 a 200 peças.',
    card2Title: 'Entrega Local no Rio de Janeiro',
    card2Text:
      '3 peças por R$ 10,00 com frete grátis (Correios ou Uber por perto). Origem: Santa Cruz — CEP 23510-405.',
    card3Title: 'Envio para Todo o Brasil',
    card3Text:
      '30 peças por R$ 150,00 (R$ 5,00 cada) com frete grátis via Correios / SuperFrete. Demais pedidos calculam direto pelo CEP.',
    card4Title: 'Peças Avulsas, Bolsas & Atacado',
    card4Text:
      '1 peça de R$ 5,00 a R$ 20,00 · Bolsas e acessórios (consultar preços) · 100 a 200 peças por R$ 3,33 cada (consultar entregas).',
  },
  fixedStore: {
    enabled: true,
    eyebrow: 'Loja Brechó · Endereço Fixo',
    title: 'Atendimento Presencial com Hora Marcada',
    addressLabel: 'Endereço Fixo da Loja',
    addressText:
      'Rua / Endereço fixo da loja — chame no WhatsApp para receber a localização completa após a Denise confirmar seu dia e horário.',
    hoursSummary: 'Atendimento presencial mediante confirmação de dia e horário pela Denise',
    commitmentHeadline: 'MARCAR COM RESPONSABILIDADE',
    commitmentPolicy:
      'Atendimento exclusivo para pessoas responsáveis que cumprem compromissos com a agenda da profissional e com o trabalho do negócio. Agende e compareça realmente para não haver bloqueio no atendimento. Confiança leva tempo para construir — falta de compromisso é desconsideração com nosso tempo, esforços, dedicação e trabalho e pode resultar no bloqueio definitivo de novos atendimentos.',
    slots: ['09:00', '10:00', '11:00', '13:00', '14:00', '15:00', '16:00', '17:00'],
  },
  community: {
    enabled: true,
    eyebrow: 'Fique Sempre Atualizada · Em Primeira Mão',
    title: 'Brechó D.J · Loja do 10 — Grupo VIP, Facebook & Avisos',
    whatsappGroupUrl: 'https://chat.whatsapp.com/F9GMBRixPxt6SeBwav0kIl?s=cl&p=a&iam=2',
    whatsappGroupTitle: 'Grupo do WhatsApp VIP',
    whatsappGroupDesc:
      'Postagens atualizadas em primeira mão para quem quer estar sempre atualizada nas novidades da semana e comunicados.',
    facebookPageUrl: 'https://www.facebook.com/share/1CXQXEogdB/',
    facebookPageTitle: 'Página no Facebook · Denise Jesus Brechó DJ',
    facebookPageDesc:
      'Página oficial de trabalho sempre atualizada com achadinhos, fotos e novidades da loja.',
    pushTitle: 'Notificações Push · Brechó D.J / Loja do 10',
    pushDesc:
      'Ative os avisos no celular ou computador para receber notificações das Novidades da Semana e comunicados da Denise Jesus.',
  },
  theme: { ...DEFAULT_THEME_CONFIG },
  contact: {
    whatsappNumber: '5521966713263',
    whatsappDisplay: '(21) 96671-3263',
    instagramHandle: '',
    footerNote: 'Curadoria feminina no Rio de Janeiro · Retirada combinada e envio para todo o Brasil.',
  },
  productFallbackDesc: 'Peça selecionada, higienizada e pronta para você.',
  availabilityNote: 'Kit 4 Peças = Leve 1 de Brinde · Retirada em Madureira ou envio para todo Brasil.',
};

export interface LojaConfig {
  logoUrl: string;
  storefront?: StorefrontConfig;
  updatedBy: string;
  updatedAt?: Timestamp | null;
}

export const VITRINE_SLOT_IDS = [
  'slide_1',
  'slide_2',
  'slide_3',
  'slide_4',
  'slide_5',
  'slide_6',
  'slide_7',
  'slide_8',
  'slide_9',
  'slide_10',
] as const;

export type VitrineSlotId = (typeof VITRINE_SLOT_IDS)[number];

export interface VitrineSlide {
  id: VitrineSlotId;
  imageUrl: string;
  caption: string;
  badgeText?: string;
  sold?: boolean;
  order: number;
  visible: boolean;
  isDefault?: boolean;
  updatedBy?: string;
  updatedAt?: Timestamp | null;
}

const ASSET_BASE = import.meta.env.BASE_URL || '/';

export const DEFAULT_VITRINE_SLIDES: VitrineSlide[] = [
  {
    id: 'slide_1',
    order: 1,
    visible: true,
    sold: false,
    badgeText: '',
    imageUrl: `${ASSET_BASE}assets/aistudio/1796133793837_b59b3960.jpg`,
    caption: 'Moda Sustentável e Boutique de Semi-novos · A partir de R$ 10,00',
    isDefault: true,
  },
  {
    id: 'slide_2',
    order: 2,
    visible: true,
    sold: false,
    badgeText: '',
    imageUrl: `${ASSET_BASE}assets/aistudio/1796134183944_894d9af0.jpg`,
    caption: 'Kit 4 Peças = Leve 1 de Brinde',
    isDefault: true,
  },
  {
    id: 'slide_3',
    order: 3,
    visible: true,
    sold: false,
    badgeText: '',
    imageUrl: `${ASSET_BASE}assets/aistudio/1796133797326_db1a8f7d.jpg`,
    caption: 'Acompanhe as novidades nas redes · A partir de R$ 10,00',
    isDefault: true,
  },
  {
    id: 'slide_4',
    order: 4,
    visible: true,
    sold: false,
    badgeText: '',
    imageUrl: `${ASSET_BASE}assets/aistudio/1796134189727_1e04dde8.jpg`,
    caption: 'Madureira · Garimpo & Brechó',
    isDefault: true,
  },
  {
    id: 'slide_5',
    order: 5,
    visible: true,
    sold: false,
    badgeText: 'Achadinho Raro',
    imageUrl: `${ASSET_BASE}assets/aistudio/file_00000000c20c820ea644fca332465fba_620f47d1.png`,
    caption: 'Bolsa La Spezia em Couro · Apenas R$ 50,00',
    isDefault: true,
  },
];

export const SCHEMA_LIMITS = {
  TITLE_MAX: 150,
  SIZE_MAX: 40,
  PRICE_MAX: 30,
  DESC_MAX: 1000,
  BADGE_MAX: 40,
  SKU_MAX: 60,
  BRAND_MAX: 80,
  BUY_COST_MAX: 30,
  PDV_TOKEN_MAX: 256,
  CAPTION_MAX: 120,
  MEDIA_MAX_ITEMS: 25,
  MEDIA_INLINE_MAX_ITEMS: 4,
  MEDIA_MAX_INLINE_VIDEOS: 3,
  MEDIA_SRC_MAX_CHARS: 720000,
  MEDIA_SUBCOLLECTION_MAX: 29,
  LOGO_SRC_MAX_CHARS: 450000,
  VITRINE_MAX_SLIDES: 10,
  PARTS_MAX_ITEMS: 8,
  PART_NAME_MAX: 80,
  PART_SIZE_MAX: 30,
  PART_DESC_MAX: 300,
  PART_PRICE_MAX: 30,
  MEDIA_LABEL_MAX: 80,
  AGENDAMENTO_NAME_MAX: 80,
  AGENDAMENTO_WHATS_MAX: 25,
  AGENDAMENTO_NOTES_MAX: 240,
  AGENDAMENTO_ADMIN_NOTE_MAX: 240,
  AGENDA_SLOTS_MAX: 16,
  COMUNICADO_TITLE_MAX: 120,
  COMUNICADO_BODY_MAX: 320,
  COMUNICADO_HASH_MAX: 40,
  STOCK_BY_SIZE_MAX: 16,
  STOCK_SIZE_LABEL_MAX: 20,
  STOCK_QTY_MAX: 9999,
  MEASUREMENT_VALUE_MAX: 20,
  MEASUREMENT_NOTE_MAX: 160,
  ALLOWED_CATEGORIES: [
    'achadinhos',
    'moda-sustentavel',
    'boutique',
    'madureira',
    'kit-4-brinde',
    'vestidos',
    'blusas',
    'destaques',
    'lotes',
    'fardos',
  ] as const,
};

export const SIZE_PRESETS = [
  'PP',
  'P',
  'M',
  'G',
  'GG',
  'XG',
  'G1 (Plus)',
  'G2 (Plus)',
  'G3 (Plus)',
  '34',
  '36',
  '38',
  '40',
  '42',
  '44',
  '46',
  '48',
  '50',
  'Único',
] as const;

export const PART_PRESET_SUGGESTIONS = [
  'Parte de cima',
  'Parte de baixo',
  'Sandália / Sapato',
  'Acessórios',
  'Bolsa',
  'Terceira peça / Casaco',
] as const;

export interface PaymentLinksConfig {
  pixKey: string;
  pixReceiverName: string;
  siteMonthlyUrl: string;
  photoUnitUrl: string;
  photoPack5Url: string;
  photoPack30Url: string;
  video8sUnitUrl: string;
  video8sPack5Url: string;
}

export const DEFAULT_PAYMENT_LINKS_CONFIG: PaymentLinksConfig = {
  pixKey: '',
  pixReceiverName: 'Denise Jesus',
  siteMonthlyUrl: '',
  photoUnitUrl: '',
  photoPack5Url: '',
  photoPack30Url: '',
  video8sUnitUrl: '',
  video8sPack5Url: '',
};

export const STORE_INFO = {
  brandName: 'Denise Jesus',
  brandFull: 'Denise Jesus — Garimpo & Brechó',
  whatsappNumber: '5521966713263',
  whatsappDisplay: '(21) 96671-3263',
  adminEmail: 'denisejesusdasilva1988@gmail.com',
  adminEmails: [
    'denisejesusdasilva1988@gmail.com',
    'denisejesus1988@gmail.com',
  ] as readonly string[],
  publicUrl: 'https://denisejesusdasilva1988-afk.github.io/Denise-Jesus-Moda-Sustent-vel-Boutique-/',
  defaultLogo: `${ASSET_BASE}compras-pdv-512.png`,
};

export function isAdminEmailAddress(email?: string | null): boolean {
  if (!email) return false;
  const normalized = email.trim().toLowerCase();
  return STORE_INFO.adminEmails.includes(normalized);
}

export const CATEGORY_LABELS: Record<PecaCategory, string> = {
  achadinhos: 'Achadinhos Raros',
  'moda-sustentavel': 'Moda Sustentável',
  boutique: 'Boutique',
  madureira: 'Madureira',
  'kit-4-brinde': 'Kit 4 Peças + Brinde',
  vestidos: 'Vestidos & Macacões',
  blusas: 'Blusas & Conjuntos',
  destaques: 'Grife & Especiais',
  lotes: 'Lotes',
  fardos: 'Fardos',
};

export const FEATURED_CATEGORIES: {
  id: PecaCategory;
  title: string;
  subtitle: string;
}[] = [
  {
    id: 'lotes',
    title: 'Lotes',
    subtitle: 'Lotes fechados e preços especiais para revenda',
  },
  {
    id: 'fardos',
    title: 'Fardos',
    subtitle: 'Fardos fechados para sacoleiras e atacado',
  },
  {
    id: 'kit-4-brinde',
    title: 'Kit 4 Peças + Brinde',
    subtitle: 'Compre 4 peças e leve 1 peça de brinde',
  },
  {
    id: 'boutique',
    title: 'Boutique',
    subtitle: 'Seminovos selecionados com caimento impecável',
  },
  {
    id: 'moda-sustentavel',
    title: 'Moda Sustentável',
    subtitle: 'Peças higienizadas e garimpadas com carinho',
  },
  {
    id: 'madureira',
    title: 'Madureira',
    subtitle: 'Retirada gratuita aos sábados no Vezzo',
  },
];
