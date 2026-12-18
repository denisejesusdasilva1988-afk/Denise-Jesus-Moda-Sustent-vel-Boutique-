import { Timestamp } from 'firebase/firestore';

export type PecaCategory =
  | 'achadinhos'
  | 'moda-sustentavel'
  | 'boutique'
  | 'madureira'
  | 'kit-4-brinde'
  | 'vestidos'
  | 'blusas'
  | 'destaques';

export type FilterOption = 'todos' | PecaCategory | 'disponiveis';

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
  parts?: PecaPart[];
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

export interface LojaConfig {
  logoUrl: string;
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
  MEDIA_MAX_ITEMS: 15,
  MEDIA_SRC_MAX_CHARS: 450000,
  LOGO_SRC_MAX_CHARS: 450000,
  VITRINE_MAX_SLIDES: 10,
  PARTS_MAX_ITEMS: 8,
  PART_NAME_MAX: 80,
  PART_SIZE_MAX: 30,
  PART_DESC_MAX: 300,
  PART_PRICE_MAX: 30,
  MEDIA_LABEL_MAX: 80,
  ALLOWED_CATEGORIES: [
    'achadinhos',
    'moda-sustentavel',
    'boutique',
    'madureira',
    'kit-4-brinde',
    'vestidos',
    'blusas',
    'destaques',
  ] as const,
};

export const PART_PRESET_SUGGESTIONS = [
  'Parte de cima',
  'Parte de baixo',
  'Sandália / Sapato',
  'Acessórios',
  'Bolsa',
  'Terceira peça / Casaco',
] as const;

export const STORE_INFO = {
  brandName: 'Denise Jesus',
  brandFull: 'Denise Jesus — Garimpo & Brechó',
  whatsappNumber: '5521966713263',
  whatsappDisplay: '(21) 96671-3263',
  adminEmail: 'denisejesusdasilva1988@gmail.com',
  publicUrl: 'https://denisejesusdasilva1988-afk.github.io/Denise-Jesus-Moda-Sustent-vel-Boutique-/',
  defaultLogo: `${ASSET_BASE}src/assets/images/logo_denise_jesus_1796219655404.jpg`,
};

export const CATEGORY_LABELS: Record<PecaCategory, string> = {
  achadinhos: 'Achadinhos Raros',
  'moda-sustentavel': 'Moda Sustentável',
  boutique: 'Boutique',
  madureira: 'Madureira',
  'kit-4-brinde': 'Kit 4 Peças + Brinde',
  vestidos: 'Vestidos & Macacões',
  blusas: 'Blusas & Conjuntos',
  destaques: 'Grife & Especiais',
};

export const FEATURED_CATEGORIES: {
  id: PecaCategory;
  title: string;
  subtitle: string;
}[] = [
  {
    id: 'moda-sustentavel',
    title: 'Moda Sustentável',
    subtitle: 'Peças higienizadas e garimpadas com carinho',
  },
  {
    id: 'boutique',
    title: 'Boutique',
    subtitle: 'Seminovos selecionados com caimento impecável',
  },
  {
    id: 'madureira',
    title: 'Madureira',
    subtitle: 'Retirada gratuita aos sábados no Vezzo',
  },
  {
    id: 'kit-4-brinde',
    title: 'Kit 4 Peças + Brinde',
    subtitle: 'Compre 4 peças e leve 1 peça de brinde',
  },
];
