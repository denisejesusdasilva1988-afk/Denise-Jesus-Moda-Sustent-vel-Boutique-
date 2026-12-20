import React, { useEffect, useState } from 'react';
import {
  Calendar,
  ImagePlus,
  Layers,
  Megaphone,
  Palette,
  RotateCcw,
  Save,
  Share2,
  Sparkles,
  Store,
  Trash2,
  Truck,
  X,
} from 'lucide-react';
import {
  DEFAULT_STOREFRONT_CONFIG,
  DEFAULT_THEME_CONFIG,
  PromoBannerTarget,
  SCHEMA_LIMITS,
  StorefrontConfig,
  StorefrontThemeConfig,
  THEME_PRESETS,
} from '../types';
import { compressImageToDataUrl } from '../utils/media';
import { applyStorefrontTheme, resolveStorefrontTheme } from '../utils/theme';

export type StorefrontEditorTab =
  | 'banner'
  | 'hero'
  | 'tema'
  | 'categorias'
  | 'loja'
  | 'comunidade'
  | 'entrega';

interface StorefrontEditorModalProps {
  isOpen: boolean;
  initialTab?: StorefrontEditorTab;
  config: StorefrontConfig;
  onClose: () => void;
  onSave: (nextConfig: StorefrontConfig) => Promise<void>;
}

const TARGET_OPTIONS: { id: PromoBannerTarget; label: string }[] = [
  { id: 'disponiveis', label: 'Ir para Novidades da Semana (Disponíveis)' },
  { id: 'kit-4-brinde', label: 'Filtrar Kit 4 Peças + Brinde' },
  { id: 'lotes', label: 'Filtrar Lotes' },
  { id: 'fardos', label: 'Filtrar Fardos' },
  { id: 'achadinhos', label: 'Filtrar Achadinhos Raros' },
  { id: 'whatsapp', label: 'Abrir WhatsApp da Loja' },
];

export const StorefrontEditorModal: React.FC<StorefrontEditorModalProps> = ({
  isOpen,
  initialTab = 'banner',
  config,
  onClose,
  onSave,
}) => {
  const [activeTab, setActiveTab] = useState<StorefrontEditorTab>(initialTab);
  const [draft, setDraft] = useState<StorefrontConfig>(config);
  const [slotsText, setSlotsText] = useState(
    (config.fixedStore?.slots || DEFAULT_STOREFRONT_CONFIG.fixedStore.slots).join(', '),
  );
  const [isProcessingImg, setIsProcessingImg] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setActiveTab(initialTab);
    const cloned = structuredClone(config);
    setDraft(cloned);
    setSlotsText(
      (cloned.fixedStore?.slots || DEFAULT_STOREFRONT_CONFIG.fixedStore.slots).join(', '),
    );
    setErrorMsg(null);
  }, [isOpen, initialTab, config]);

  if (!isOpen) return null;

  const handleBannerImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const inputEl = e.currentTarget;
    const file = inputEl.files?.[0];
    if (!file) return;
    setErrorMsg(null);
    setIsProcessingImg(true);
    try {
      const compressed = await compressImageToDataUrl(file, 1100, 0.8, 160000);
      setDraft((prev) => ({
        ...prev,
        promoBanner: {
          ...prev.promoBanner,
          enabled: true,
          imageUrl: compressed,
        },
      }));
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Não foi possível carregar a imagem do banner.');
    } finally {
      inputEl.value = '';
      setIsProcessingImg(false);
    }
  };

  const parseSlots = (rawText: string): string[] => {
    const parsed = rawText
      .split(/[,;\n]+/)
      .map((item) => item.trim())
      .map((item) => {
        const m = item.match(/^(\d{1,2}):(\d{2})$/);
        if (!m) return null;
        const hh = Number(m[1]);
        const mm = Number(m[2]);
        if (hh < 0 || hh > 23 || mm < 0 || mm > 59) return null;
        return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
      })
      .filter((v): v is string => v !== null);
    const unique = Array.from(new Set(parsed)).slice(0, SCHEMA_LIMITS.AGENDA_SLOTS_MAX);
    return unique.length > 0 ? unique : [...DEFAULT_STOREFRONT_CONFIG.fixedStore.slots];
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!draft.brandName.trim()) {
      setActiveTab('hero');
      setErrorMsg('Informe o nome da loja.');
      return;
    }
    if (!draft.heroTitle.trim()) {
      setActiveTab('hero');
      setErrorMsg('Informe o título principal do topo da loja.');
      return;
    }

    const whatsUrl = (draft.community?.whatsappGroupUrl || '').trim();
    if (whatsUrl && !whatsUrl.startsWith('https://')) {
      setActiveTab('comunidade');
      setErrorMsg('O link do Grupo VIP do WhatsApp deve começar com https://');
      return;
    }

    const fbUrl = (draft.community?.facebookPageUrl || '').trim();
    if (fbUrl && !fbUrl.startsWith('https://')) {
      setActiveTab('comunidade');
      setErrorMsg('O link da página do Facebook deve começar com https://');
      return;
    }

    const nextDraft: StorefrontConfig = {
      ...draft,
      fixedStore: {
        ...draft.fixedStore,
        slots: parseSlots(slotsText),
      },
      community: {
        ...(draft.community || DEFAULT_STOREFRONT_CONFIG.community),
        whatsappGroupUrl: whatsUrl,
        facebookPageUrl: fbUrl,
      },
    };

    setIsSaving(true);
    try {
      await onSave(nextDraft);
      onClose();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Erro ao salvar alterações do site.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleResetDefaults = () => {
    const cloned = structuredClone(DEFAULT_STOREFRONT_CONFIG);
    setDraft(cloned);
    setSlotsText(cloned.fixedStore.slots.join(', '));
    applyStorefrontTheme(cloned.theme);
    setErrorMsg(null);
  };

  const activeTheme = resolveStorefrontTheme(draft.theme);
  const activeContact = draft.contact || {
    whatsappNumber: DEFAULT_STOREFRONT_CONFIG.contact!.whatsappNumber,
    whatsappDisplay: DEFAULT_STOREFRONT_CONFIG.contact!.whatsappDisplay,
    instagramHandle: '',
    footerNote: DEFAULT_STOREFRONT_CONFIG.contact!.footerNote,
  };

  const updateThemeField = (field: keyof StorefrontThemeConfig, value: string) => {
    const nextTheme = { ...activeTheme, [field]: value.toUpperCase() };
    setDraft((prev) => ({ ...prev, theme: nextTheme }));
    applyStorefrontTheme(nextTheme);
  };

  const applyThemePreset = (presetTheme: StorefrontThemeConfig) => {
    const nextTheme = { ...presetTheme };
    setDraft((prev) => ({ ...prev, theme: nextTheme }));
    applyStorefrontTheme(nextTheme);
  };

  const applyBusinessPreset = (mode: 'brecho' | 'loja-roupa') => {
    if (mode === 'brecho') {
      const d = DEFAULT_STOREFRONT_CONFIG;
      setDraft((prev) => ({
        ...prev,
        heroEyebrow: d.heroEyebrow,
        heroTitle: d.heroTitle,
        heroSubtitle: d.heroSubtitle,
        promoHighlightLeft: d.promoHighlightLeft,
        promoHighlightRight: d.promoHighlightRight,
        vitrineEyebrow: d.vitrineEyebrow,
        vitrineTitle: d.vitrineTitle,
        achadinhosEyebrow: d.achadinhosEyebrow,
        achadinhosTitle: d.achadinhosTitle,
        catModaSustentavel: { ...d.catModaSustentavel },
        catBoutique: { ...d.catBoutique },
        catMadureira: { ...d.catMadureira },
        catKit4: { ...d.catKit4 },
        catLotes: { ...d.catLotes },
        catFardos: { ...d.catFardos },
        productFallbackDesc: d.productFallbackDesc,
        availabilityNote: d.availabilityNote,
      }));
      return;
    }

    setDraft((prev) => ({
      ...prev,
      heroEyebrow: 'Loja de Roupas · Coleção Atual',
      heroTitle: 'Moda Feminina, Tendências & Plus Size',
      heroSubtitle:
        'Peças novas com grade completa do PP ao Plus Size. Escolha seu tamanho e finalize seu pedido direto pelo WhatsApp.',
      promoHighlightLeft: 'Novidades Toda Semana',
      promoHighlightRight: 'Atacado, Varejo & Envio Rápido',
      vitrineEyebrow: 'Lançamentos · Estoque Atualizado',
      vitrineTitle: 'Novidades da Coleção',
      achadinhosEyebrow: 'Seleção Especial · Peças em Alta',
      achadinhosTitle: 'Destaques da Loja',
      catModaSustentavel: {
        title: 'Lançamentos',
        subtitle: 'Peças novas que acabaram de chegar na loja',
        visible: true,
      },
      catBoutique: {
        title: 'Moda Boutique',
        subtitle: 'Looks selecionados para o dia a dia e festas',
        visible: true,
      },
      catMadureira: {
        title: 'Retirada na Loja',
        subtitle: 'Compre online e retire no nosso endereço fixo',
        visible: true,
      },
      catKit4: {
        title: 'Promoções & Kits',
        subtitle: 'Combos especiais e descontos progressivos',
        visible: true,
      },
      catLotes: {
        title: 'Atacado & Lotes',
        subtitle: 'Condições especiais para revendedoras',
        visible: true,
      },
      catFardos: {
        title: 'Plus Size & Grades',
        subtitle: 'Numeração inclusiva do PP ao G3 / 50',
        visible: true,
      },
      productFallbackDesc: 'Peça nova com excelente acabamento e estoque por tamanho.',
      availabilityNote: 'Troca facilitada em até 7 dias · Retirada na loja ou envio para todo o Brasil.',
    }));
  };

  const tabs: { id: StorefrontEditorTab; label: string; icon: React.ReactNode }[] = [
    { id: 'banner', label: 'Banner Promo', icon: <Megaphone className="w-3.5 h-3.5" aria-hidden="true" /> },
    { id: 'hero', label: 'Topo & 4+1', icon: <Sparkles className="w-3.5 h-3.5" aria-hidden="true" /> },
    { id: 'tema', label: 'Cores & Marca', icon: <Palette className="w-3.5 h-3.5" aria-hidden="true" /> },
    { id: 'categorias', label: 'Categorias & Lotes', icon: <Layers className="w-3.5 h-3.5" aria-hidden="true" /> },
    { id: 'loja', label: 'Loja Fixa & Agenda', icon: <Calendar className="w-3.5 h-3.5" aria-hidden="true" /> },
    { id: 'comunidade', label: 'VIP & Redes', icon: <Share2 className="w-3.5 h-3.5" aria-hidden="true" /> },
    { id: 'entrega', label: 'Entrega & Lotes', icon: <Truck className="w-3.5 h-3.5" aria-hidden="true" /> },
  ];

  const categoryRows: {
    key: 'catModaSustentavel' | 'catBoutique' | 'catMadureira' | 'catKit4' | 'catLotes' | 'catFardos';
    heading: string;
  }[] = [
    { key: 'catKit4', heading: 'Card: Kit 4 Peças + Brinde (4 peças e leve 1)' },
    { key: 'catLotes', heading: 'Card: Lotes' },
    { key: 'catFardos', heading: 'Card: Fardos' },
    { key: 'catModaSustentavel', heading: 'Card: Moda Sustentável' },
    { key: 'catBoutique', heading: 'Card: Boutique' },
    { key: 'catMadureira', heading: 'Card: Madureira' },
  ];

  return (
    <div
      className="fixed inset-0 z-50 bg-black/55 backdrop-blur-[2px] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="storefront-editor-title"
    >
      <div className="bg-linho-card border border-[#E2D9C8] rounded-2xl max-w-2xl w-full max-h-[92dvh] flex flex-col overflow-hidden">
        <div className="flex items-center justify-between gap-4 px-5 py-4 sm:px-6 border-b border-[#E2D9C8] bg-linho-card shrink-0">
          <div>
            <h3 id="storefront-editor-title" className="font-serif text-xl sm:text-2xl font-bold text-oliva">
              Editar Textos, Promoções &amp; Lotes
            </h3>
            <p className="text-[11px] text-[#666B62]">
              Personalize livremente o banner, Kit 4+1, lotes, categorias e entrega da sua loja.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar editor da loja"
            className="p-2 rounded-lg text-[#666B62] hover:text-oliva-escuro hover:bg-linho cursor-pointer"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        {/* Section Tabs */}
        <div className="px-5 py-2.5 bg-linho border-b border-[#E2D9C8] flex items-center gap-1.5 overflow-x-auto shrink-0">
          {tabs.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  isActive
                    ? 'bg-oliva text-white'
                    : 'bg-white border border-[#E2D9C8] text-oliva-escuro hover:bg-[#EAE2D3]'
                }`}
              >
                {tab.icon}
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        <form id="storefront-editor-form" onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-4">
          {activeTab === 'banner' && (
            <div className="space-y-4">
              <label className="flex items-center justify-between gap-3 p-3.5 rounded-xl bg-linho border border-dourado cursor-pointer">
                <div>
                  <p className="text-xs font-bold text-oliva-escuro">
                    Exibir Banner de Promoção no topo da loja
                  </p>
                  <p className="text-[11px] text-[#666B62]">
                    Ative para mostrar este banner em destaque para todas as clientes.
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={draft.promoBanner.enabled}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      promoBanner: { ...prev.promoBanner, enabled: e.target.checked },
                    }))
                  }
                  className="w-5 h-5 accent-oliva rounded shrink-0"
                />
              </label>

              <div>
                <span className="block text-xs font-semibold text-oliva-escuro mb-1.5">
                  Arte / Foto do Banner (opcional)
                </span>
                <div className="flex flex-wrap items-center gap-3">
                  <label className="relative inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-dashed border-oliva bg-linho text-oliva text-xs font-semibold hover:bg-[#EAE2D3] cursor-pointer">
                    <ImagePlus className="w-4 h-4" aria-hidden="true" />
                    <span>
                      {isProcessingImg
                        ? 'Otimizando imagem...'
                        : draft.promoBanner.imageUrl
                          ? 'Trocar Foto do Banner'
                          : 'Subir Foto do Banner'}
                    </span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleBannerImageUpload}
                      disabled={isProcessingImg}
                      className="sr-only"
                    />
                  </label>

                  {draft.promoBanner.imageUrl && (
                    <button
                      type="button"
                      onClick={() =>
                        setDraft((prev) => ({
                          ...prev,
                          promoBanner: { ...prev.promoBanner, imageUrl: '' },
                        }))
                      }
                      className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-[#FEE2E2] text-[#991B1B] text-xs font-semibold hover:bg-[#FECACA] cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Remover Foto</span>
                    </button>
                  )}
                </div>

                {draft.promoBanner.imageUrl && (
                  <div className="mt-3 rounded-xl overflow-hidden border border-[#E2D9C8] bg-[#EAE2D3] max-h-44">
                    <img
                      src={draft.promoBanner.imageUrl}
                      alt="Prévia do banner promocional"
                      className="w-full h-44 object-cover"
                    />
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="sf-banner-badge" className="block text-xs font-semibold text-oliva-escuro mb-1">
                    Etiqueta / Selo
                  </label>
                  <input
                    id="sf-banner-badge"
                    type="text"
                    maxLength={50}
                    value={draft.promoBanner.badge}
                    onChange={(e) =>
                      setDraft((prev) => ({
                        ...prev,
                        promoBanner: { ...prev.promoBanner, badge: e.target.value },
                      }))
                    }
                    placeholder="Ex: MEGA PROMOÇÃO"
                    className="w-full px-3 py-2 rounded-xl border border-[#E2D9C8] bg-white text-xs text-texto"
                  />
                </div>

                <div>
                  <label htmlFor="sf-banner-btn" className="block text-xs font-semibold text-oliva-escuro mb-1">
                    Texto do Botão (opcional)
                  </label>
                  <input
                    id="sf-banner-btn"
                    type="text"
                    maxLength={50}
                    value={draft.promoBanner.buttonText}
                    onChange={(e) =>
                      setDraft((prev) => ({
                        ...prev,
                        promoBanner: { ...prev.promoBanner, buttonText: e.target.value },
                      }))
                    }
                    placeholder="Ex: Ver Peças em Promoção"
                    className="w-full px-3 py-2 rounded-xl border border-[#E2D9C8] bg-white text-xs text-texto"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="sf-banner-title" className="block text-xs font-semibold text-oliva-escuro mb-1">
                  Título da Promoção
                </label>
                <input
                  id="sf-banner-title"
                  type="text"
                  maxLength={140}
                  value={draft.promoBanner.title}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      promoBanner: { ...prev.promoBanner, title: e.target.value },
                    }))
                  }
                  placeholder="Ex: Liquidação de Verão · Peças selecionadas com desconto"
                  className="w-full px-3 py-2 rounded-xl border border-[#E2D9C8] bg-white text-sm text-texto"
                />
              </div>

              <div>
                <label htmlFor="sf-banner-subtitle" className="block text-xs font-semibold text-oliva-escuro mb-1">
                  Descrição / Regras da Promoção
                </label>
                <textarea
                  id="sf-banner-subtitle"
                  rows={2}
                  maxLength={350}
                  value={draft.promoBanner.subtitle}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      promoBanner: { ...prev.promoBanner, subtitle: e.target.value },
                    }))
                  }
                  placeholder="Ex: Válido enquanto durar o estoque. Chame no WhatsApp para reservar."
                  className="w-full px-3 py-2 rounded-xl border border-[#E2D9C8] bg-white text-xs text-texto resize-none"
                />
              </div>

              <div>
                <label htmlFor="sf-banner-target" className="block text-xs font-semibold text-oliva-escuro mb-1">
                  Para onde o botão do banner leva?
                </label>
                <select
                  id="sf-banner-target"
                  value={draft.promoBanner.target}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      promoBanner: {
                        ...prev.promoBanner,
                        target: e.target.value as PromoBannerTarget,
                      },
                    }))
                  }
                  className="w-full px-3 py-2 rounded-xl border border-[#E2D9C8] bg-white text-xs text-texto"
                >
                  {TARGET_OPTIONS.map((opt) => (
                    <option key={opt.id} value={opt.id}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          )}

          {activeTab === 'hero' && (
            <div className="space-y-3.5">
              <div className="p-3.5 rounded-xl bg-[#FBF5F6] border border-[#F4D0D6] space-y-2.5">
                <p className="text-xs font-bold text-oliva-escuro">
                  Faixa de Promoção (ex: &quot;4 peças e leve 1&quot; / Loja do 10)
                </p>
                <p className="text-[11px] text-[#666B62]">
                  Edite livremente ou apague o texto se quiser ocultar algum lado dessa faixa.
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div>
                    <label htmlFor="sf-promo-left" className="block text-[11px] font-semibold text-oliva-escuro mb-1">
                      Texto 1 (ex: Preço inicial)
                    </label>
                    <input
                      id="sf-promo-left"
                      type="text"
                      maxLength={100}
                      value={draft.promoHighlightLeft}
                      onChange={(e) =>
                        setDraft((prev) => ({ ...prev, promoHighlightLeft: e.target.value }))
                      }
                      placeholder="Ex: Peças Únicas a partir de R$ 10,00"
                      className="w-full px-3 py-2 rounded-lg border border-[#E2D9C8] bg-white text-xs text-texto"
                    />
                  </div>
                  <div>
                    <label htmlFor="sf-promo-right" className="block text-[11px] font-semibold text-oliva-escuro mb-1">
                      Texto 2 (4 peças e leve 1)
                    </label>
                    <input
                      id="sf-promo-right"
                      type="text"
                      maxLength={100}
                      value={draft.promoHighlightRight}
                      onChange={(e) =>
                        setDraft((prev) => ({ ...prev, promoHighlightRight: e.target.value }))
                      }
                      placeholder="Ex: Kit 4 Peças = Leve 1 de Brinde"
                      className="w-full px-3 py-2 rounded-lg border border-[#E2D9C8] bg-white text-xs text-texto"
                    />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="sf-brand" className="block text-xs font-semibold text-oliva-escuro mb-1">
                    Nome no Menu Superior *
                  </label>
                  <input
                    id="sf-brand"
                    type="text"
                    maxLength={60}
                    value={draft.brandName}
                    onChange={(e) => setDraft((prev) => ({ ...prev, brandName: e.target.value }))}
                    className="w-full px-3 py-2 rounded-xl border border-[#E2D9C8] bg-white text-xs text-texto"
                  />
                </div>
                <div>
                  <label htmlFor="sf-eyebrow" className="block text-xs font-semibold text-oliva-escuro mb-1">
                    Texto acima da localização
                  </label>
                  <input
                    id="sf-eyebrow"
                    type="text"
                    maxLength={100}
                    value={draft.heroEyebrow}
                    onChange={(e) => setDraft((prev) => ({ ...prev, heroEyebrow: e.target.value }))}
                    className="w-full px-3 py-2 rounded-xl border border-[#E2D9C8] bg-white text-xs text-texto"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="sf-location" className="block text-xs font-semibold text-oliva-escuro mb-1">
                  Subtítulo ao lado da logo
                </label>
                <input
                  id="sf-location"
                  type="text"
                  maxLength={100}
                  value={draft.heroLocation}
                  onChange={(e) => setDraft((prev) => ({ ...prev, heroLocation: e.target.value }))}
                  className="w-full px-3 py-2 rounded-xl border border-[#E2D9C8] bg-white text-xs text-texto"
                />
              </div>

              <div>
                <label htmlFor="sf-hero-title" className="block text-xs font-semibold text-oliva-escuro mb-1">
                  Título Grande da Capa *
                </label>
                <input
                  id="sf-hero-title"
                  type="text"
                  maxLength={160}
                  value={draft.heroTitle}
                  onChange={(e) => setDraft((prev) => ({ ...prev, heroTitle: e.target.value }))}
                  className="w-full px-3 py-2 rounded-xl border border-[#E2D9C8] bg-white text-sm text-texto"
                />
              </div>

              <div>
                <label htmlFor="sf-hero-sub" className="block text-xs font-semibold text-oliva-escuro mb-1">
                  Descrição da Capa
                </label>
                <textarea
                  id="sf-hero-sub"
                  rows={2}
                  maxLength={400}
                  value={draft.heroSubtitle}
                  onChange={(e) => setDraft((prev) => ({ ...prev, heroSubtitle: e.target.value }))}
                  className="w-full px-3 py-2 rounded-xl border border-[#E2D9C8] bg-white text-xs text-texto resize-none"
                />
              </div>
            </div>
          )}

          {activeTab === 'categorias' && (
            <div className="space-y-3.5">
              <div className="p-3.5 rounded-xl bg-linho border border-dourado space-y-2.5">
                <p className="text-xs font-bold text-oliva-escuro">
                  Título da 1ª Aba &amp; Vitrine (Novidades da Semana)
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <input
                    type="text"
                    maxLength={100}
                    value={draft.vitrineEyebrow}
                    onChange={(e) =>
                      setDraft((prev) => ({ ...prev, vitrineEyebrow: e.target.value }))
                    }
                    placeholder="Subtítulo acima (ex: Somente disponíveis)"
                    aria-label="Subtítulo da Vitrine"
                    className="w-full px-3 py-2 rounded-lg border border-[#E2D9C8] bg-white text-xs text-texto"
                  />
                  <input
                    type="text"
                    maxLength={100}
                    value={draft.vitrineTitle}
                    onChange={(e) =>
                      setDraft((prev) => ({ ...prev, vitrineTitle: e.target.value }))
                    }
                    placeholder="Ex: Novidades da Semana"
                    aria-label="Título da Vitrine"
                    className="w-full px-3 py-2 rounded-lg border border-[#E2D9C8] bg-white text-xs text-texto"
                  />
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-linho border border-[#E2D9C8] space-y-2.5">
                <p className="text-xs font-bold text-oliva-escuro">Título da Seção Achadinhos Raros</p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <input
                    type="text"
                    maxLength={100}
                    value={draft.achadinhosEyebrow}
                    onChange={(e) =>
                      setDraft((prev) => ({ ...prev, achadinhosEyebrow: e.target.value }))
                    }
                    placeholder="Subtítulo acima"
                    aria-label="Subtítulo Achadinhos"
                    className="w-full px-3 py-2 rounded-lg border border-[#E2D9C8] bg-white text-xs text-texto"
                  />
                  <input
                    type="text"
                    maxLength={100}
                    value={draft.achadinhosTitle}
                    onChange={(e) =>
                      setDraft((prev) => ({ ...prev, achadinhosTitle: e.target.value }))
                    }
                    placeholder="Título da seção"
                    aria-label="Título Achadinhos"
                    className="w-full px-3 py-2 rounded-lg border border-[#E2D9C8] bg-white text-xs text-texto"
                  />
                </div>
              </div>

              {categoryRows.map(({ key, heading }) => {
                const card = draft[key];
                return (
                  <div key={key} className="p-3.5 rounded-xl bg-linho border border-[#E2D9C8] space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-oliva-escuro">{heading}</span>
                      <label className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-oliva cursor-pointer">
                        <input
                          type="checkbox"
                          checked={card.visible}
                          onChange={(e) =>
                            setDraft((prev) => ({
                              ...prev,
                              [key]: { ...prev[key], visible: e.target.checked },
                            }))
                          }
                          className="w-4 h-4 accent-oliva"
                        />
                        <span>Mostrar card</span>
                      </label>
                    </div>
                    <input
                      type="text"
                      maxLength={60}
                      value={card.title}
                      onChange={(e) =>
                        setDraft((prev) => ({
                          ...prev,
                          [key]: { ...prev[key], title: e.target.value },
                        }))
                      }
                      placeholder="Título do card"
                      className="w-full px-3 py-1.5 rounded-lg border border-[#E2D9C8] bg-white text-xs font-semibold text-texto"
                    />
                    <input
                      type="text"
                      maxLength={160}
                      value={card.subtitle}
                      onChange={(e) =>
                        setDraft((prev) => ({
                          ...prev,
                          [key]: { ...prev[key], subtitle: e.target.value },
                        }))
                      }
                      placeholder="Descrição curta do card"
                      className="w-full px-3 py-1.5 rounded-lg border border-[#E2D9C8] bg-white text-xs text-texto"
                    />
                  </div>
                );
              })}
            </div>
          )}

          {activeTab === 'loja' && (
            <div className="space-y-3.5">
              <label className="flex items-center justify-between gap-3 p-3.5 rounded-xl bg-linho border border-dourado cursor-pointer">
                <div>
                  <p className="text-xs font-bold text-oliva-escuro">
                    Exibir seção Loja Fixa &amp; Agenda de Atendimento
                  </p>
                  <p className="text-[11px] text-[#666B62]">
                    Mostra o endereço fixo, regras de responsabilidade e o calendário de dia e horário.
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={draft.fixedStore.enabled}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      fixedStore: { ...prev.fixedStore, enabled: e.target.checked },
                    }))
                  }
                  className="w-5 h-5 accent-oliva rounded shrink-0"
                />
              </label>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="sf-fs-eye" className="block text-xs font-semibold text-oliva-escuro mb-1">
                    Etiqueta da Seção
                  </label>
                  <input
                    id="sf-fs-eye"
                    type="text"
                    maxLength={100}
                    value={draft.fixedStore.eyebrow}
                    onChange={(e) =>
                      setDraft((prev) => ({
                        ...prev,
                        fixedStore: { ...prev.fixedStore, eyebrow: e.target.value },
                      }))
                    }
                    className="w-full px-3 py-2 rounded-xl border border-[#E2D9C8] bg-white text-xs text-texto"
                  />
                </div>
                <div>
                  <label htmlFor="sf-fs-title" className="block text-xs font-semibold text-oliva-escuro mb-1">
                    Título Principal
                  </label>
                  <input
                    id="sf-fs-title"
                    type="text"
                    maxLength={140}
                    value={draft.fixedStore.title}
                    onChange={(e) =>
                      setDraft((prev) => ({
                        ...prev,
                        fixedStore: { ...prev.fixedStore, title: e.target.value },
                      }))
                    }
                    className="w-full px-3 py-2 rounded-xl border border-[#E2D9C8] bg-white text-xs text-texto"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="sf-fs-addr-lbl" className="block text-xs font-semibold text-oliva-escuro mb-1">
                  Título do Endereço Fixo
                </label>
                <input
                  id="sf-fs-addr-lbl"
                  type="text"
                  maxLength={100}
                  value={draft.fixedStore.addressLabel}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      fixedStore: { ...prev.fixedStore, addressLabel: e.target.value },
                    }))
                  }
                  className="w-full px-3 py-2 rounded-xl border border-[#E2D9C8] bg-white text-xs text-texto"
                />
              </div>

              <div>
                <label htmlFor="sf-fs-addr" className="block text-xs font-semibold text-oliva-escuro mb-1">
                  Endereço Fixo da Loja (ou instrução de envio após confirmar)
                </label>
                <textarea
                  id="sf-fs-addr"
                  rows={2}
                  maxLength={300}
                  value={draft.fixedStore.addressText}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      fixedStore: { ...prev.fixedStore, addressText: e.target.value },
                    }))
                  }
                  placeholder="Ex: Rua Exemplo, 123 - Bairro, Rio de Janeiro (atendimento somente com hora marcada)"
                  className="w-full px-3 py-2 rounded-xl border border-[#E2D9C8] bg-white text-xs text-texto resize-none"
                />
              </div>

              <div>
                <label htmlFor="sf-fs-hours" className="block text-xs font-semibold text-oliva-escuro mb-1">
                  Resumo de Dias e Horários
                </label>
                <input
                  id="sf-fs-hours"
                  type="text"
                  maxLength={160}
                  value={draft.fixedStore.hoursSummary}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      fixedStore: { ...prev.fixedStore, hoursSummary: e.target.value },
                    }))
                  }
                  className="w-full px-3 py-2 rounded-xl border border-[#E2D9C8] bg-white text-xs text-texto"
                />
              </div>

              <div>
                <label htmlFor="sf-fs-slots" className="block text-xs font-semibold text-oliva-escuro mb-1">
                  Horários Disponíveis no Calendário (formato HH:MM separados por vírgula, máx. 16)
                </label>
                <input
                  id="sf-fs-slots"
                  type="text"
                  value={slotsText}
                  onChange={(e) => setSlotsText(e.target.value)}
                  placeholder="09:00, 10:00, 11:00, 13:00, 14:00, 15:00, 16:00, 17:00"
                  className="w-full px-3 py-2 rounded-xl border border-[#E2D9C8] bg-white text-xs text-texto font-mono"
                />
              </div>

              <div className="p-3.5 rounded-xl bg-[#FEF2F2] border border-[#FECACA] space-y-2.5">
                <div>
                  <label htmlFor="sf-fs-com-head" className="block text-xs font-bold text-[#991B1B] mb-1">
                    Título do Aviso de Responsabilidade
                  </label>
                  <input
                    id="sf-fs-com-head"
                    type="text"
                    maxLength={100}
                    value={draft.fixedStore.commitmentHeadline}
                    onChange={(e) =>
                      setDraft((prev) => ({
                        ...prev,
                        fixedStore: { ...prev.fixedStore, commitmentHeadline: e.target.value },
                      }))
                    }
                    className="w-full px-3 py-2 rounded-lg border border-[#FCA5A5] bg-white text-xs font-bold text-[#991B1B]"
                  />
                </div>
                <div>
                  <label htmlFor="sf-fs-com-pol" className="block text-xs font-bold text-[#991B1B] mb-1">
                    Regras de Compromisso e Bloqueio
                  </label>
                  <textarea
                    id="sf-fs-com-pol"
                    rows={4}
                    maxLength={800}
                    value={draft.fixedStore.commitmentPolicy}
                    onChange={(e) =>
                      setDraft((prev) => ({
                        ...prev,
                        fixedStore: { ...prev.fixedStore, commitmentPolicy: e.target.value },
                      }))
                    }
                    className="w-full px-3 py-2 rounded-lg border border-[#FCA5A5] bg-white text-xs text-texto resize-y"
                  />
                </div>
              </div>
            </div>
          )}

          {activeTab === 'comunidade' && (
            <div className="space-y-3.5">
              <label className="flex items-center justify-between gap-3 p-3.5 rounded-xl bg-linho border border-dourado cursor-pointer">
                <div>
                  <p className="text-xs font-bold text-oliva-escuro">
                    Exibir seção Grupo VIP WhatsApp, Facebook &amp; Push
                  </p>
                  <p className="text-[11px] text-[#666B62]">
                    Mostra os links oficiais do seu Grupo VIP, Página no Facebook e botão de Notificações Push.
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={draft.community.enabled}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      community: { ...prev.community, enabled: e.target.checked },
                    }))
                  }
                  className="w-5 h-5 accent-oliva rounded shrink-0"
                />
              </label>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="sf-com-eye" className="block text-xs font-semibold text-oliva-escuro mb-1">
                    Etiqueta acima do título
                  </label>
                  <input
                    id="sf-com-eye"
                    type="text"
                    maxLength={100}
                    value={draft.community.eyebrow}
                    onChange={(e) =>
                      setDraft((prev) => ({
                        ...prev,
                        community: { ...prev.community, eyebrow: e.target.value },
                      }))
                    }
                    className="w-full px-3 py-2 rounded-xl border border-[#E2D9C8] bg-white text-xs text-texto"
                  />
                </div>
                <div>
                  <label htmlFor="sf-com-title" className="block text-xs font-semibold text-oliva-escuro mb-1">
                    Título da Seção VIP
                  </label>
                  <input
                    id="sf-com-title"
                    type="text"
                    maxLength={140}
                    value={draft.community.title}
                    onChange={(e) =>
                      setDraft((prev) => ({
                        ...prev,
                        community: { ...prev.community, title: e.target.value },
                      }))
                    }
                    className="w-full px-3 py-2 rounded-xl border border-[#E2D9C8] bg-white text-xs text-texto"
                  />
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-[#F0FDF4] border border-[#BBF7D0] space-y-2.5">
                <p className="text-xs font-bold text-[#166534]">Grupo do WhatsApp VIP</p>
                <div>
                  <label htmlFor="sf-com-wa-title" className="block text-[11px] font-semibold text-oliva-escuro mb-1">
                    Título do Cartão WhatsApp VIP
                  </label>
                  <input
                    id="sf-com-wa-title"
                    type="text"
                    maxLength={100}
                    value={draft.community.whatsappGroupTitle}
                    onChange={(e) =>
                      setDraft((prev) => ({
                        ...prev,
                        community: { ...prev.community, whatsappGroupTitle: e.target.value },
                      }))
                    }
                    className="w-full px-3 py-1.5 rounded-lg border border-[#E2D9C8] bg-white text-xs text-texto"
                  />
                </div>
                <div>
                  <label htmlFor="sf-com-wa-url" className="block text-[11px] font-semibold text-oliva-escuro mb-1">
                    Link do Grupo WhatsApp VIP (https://...)
                  </label>
                  <input
                    id="sf-com-wa-url"
                    type="url"
                    maxLength={300}
                    value={draft.community.whatsappGroupUrl}
                    onChange={(e) =>
                      setDraft((prev) => ({
                        ...prev,
                        community: { ...prev.community, whatsappGroupUrl: e.target.value },
                      }))
                    }
                    placeholder="https://chat.whatsapp.com/..."
                    className="w-full px-3 py-1.5 rounded-lg border border-[#E2D9C8] bg-white text-xs text-texto font-mono"
                  />
                </div>
                <div>
                  <label htmlFor="sf-com-wa-desc" className="block text-[11px] font-semibold text-oliva-escuro mb-1">
                    Descrição do Grupo VIP
                  </label>
                  <textarea
                    id="sf-com-wa-desc"
                    rows={2}
                    maxLength={300}
                    value={draft.community.whatsappGroupDesc}
                    onChange={(e) =>
                      setDraft((prev) => ({
                        ...prev,
                        community: { ...prev.community, whatsappGroupDesc: e.target.value },
                      }))
                    }
                    className="w-full px-3 py-1.5 rounded-lg border border-[#E2D9C8] bg-white text-xs text-texto resize-none"
                  />
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-[#EFF6FF] border border-[#BFDBFE] space-y-2.5">
                <p className="text-xs font-bold text-[#1D4ED8]">Página no Facebook · Denise Jesus Brechó DJ</p>
                <div>
                  <label htmlFor="sf-com-fb-title" className="block text-[11px] font-semibold text-oliva-escuro mb-1">
                    Título do Cartão Facebook
                  </label>
                  <input
                    id="sf-com-fb-title"
                    type="text"
                    maxLength={100}
                    value={draft.community.facebookPageTitle}
                    onChange={(e) =>
                      setDraft((prev) => ({
                        ...prev,
                        community: { ...prev.community, facebookPageTitle: e.target.value },
                      }))
                    }
                    className="w-full px-3 py-1.5 rounded-lg border border-[#E2D9C8] bg-white text-xs text-texto"
                  />
                </div>
                <div>
                  <label htmlFor="sf-com-fb-url" className="block text-[11px] font-semibold text-oliva-escuro mb-1">
                    Link da Página no Facebook (https://...)
                  </label>
                  <input
                    id="sf-com-fb-url"
                    type="url"
                    maxLength={300}
                    value={draft.community.facebookPageUrl}
                    onChange={(e) =>
                      setDraft((prev) => ({
                        ...prev,
                        community: { ...prev.community, facebookPageUrl: e.target.value },
                      }))
                    }
                    placeholder="https://www.facebook.com/share/..."
                    className="w-full px-3 py-1.5 rounded-lg border border-[#E2D9C8] bg-white text-xs text-texto font-mono"
                  />
                </div>
                <div>
                  <label htmlFor="sf-com-fb-desc" className="block text-[11px] font-semibold text-oliva-escuro mb-1">
                    Descrição da Página no Facebook
                  </label>
                  <textarea
                    id="sf-com-fb-desc"
                    rows={2}
                    maxLength={300}
                    value={draft.community.facebookPageDesc}
                    onChange={(e) =>
                      setDraft((prev) => ({
                        ...prev,
                        community: { ...prev.community, facebookPageDesc: e.target.value },
                      }))
                    }
                    className="w-full px-3 py-1.5 rounded-lg border border-[#E2D9C8] bg-white text-xs text-texto resize-none"
                  />
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-linho border border-[#E2D9C8] space-y-2.5">
                <p className="text-xs font-bold text-oliva">Cartão de Notificações Push</p>
                <div>
                  <label htmlFor="sf-com-push-title" className="block text-[11px] font-semibold text-oliva-escuro mb-1">
                    Título das Notificações
                  </label>
                  <input
                    id="sf-com-push-title"
                    type="text"
                    maxLength={100}
                    value={draft.community.pushTitle}
                    onChange={(e) =>
                      setDraft((prev) => ({
                        ...prev,
                        community: { ...prev.community, pushTitle: e.target.value },
                      }))
                    }
                    className="w-full px-3 py-1.5 rounded-lg border border-[#E2D9C8] bg-white text-xs text-texto"
                  />
                </div>
                <div>
                  <label htmlFor="sf-com-push-desc" className="block text-[11px] font-semibold text-oliva-escuro mb-1">
                    Descrição das Notificações
                  </label>
                  <textarea
                    id="sf-com-push-desc"
                    rows={2}
                    maxLength={300}
                    value={draft.community.pushDesc}
                    onChange={(e) =>
                      setDraft((prev) => ({
                        ...prev,
                        community: { ...prev.community, pushDesc: e.target.value },
                      }))
                    }
                    className="w-full px-3 py-1.5 rounded-lg border border-[#E2D9C8] bg-white text-xs text-texto resize-none"
                  />
                </div>
              </div>
            </div>
          )}

          {activeTab === 'entrega' && (
            <div className="space-y-3.5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="sf-info-eye" className="block text-xs font-semibold text-oliva-escuro mb-1">
                    Etiqueta da Seção
                  </label>
                  <input
                    id="sf-info-eye"
                    type="text"
                    maxLength={80}
                    value={draft.infoSection.eyebrow}
                    onChange={(e) =>
                      setDraft((prev) => ({
                        ...prev,
                        infoSection: { ...prev.infoSection, eyebrow: e.target.value },
                      }))
                    }
                    className="w-full px-3 py-2 rounded-xl border border-[#E2D9C8] bg-white text-xs text-texto"
                  />
                </div>
                <div>
                  <label htmlFor="sf-info-title" className="block text-xs font-semibold text-oliva-escuro mb-1">
                    Título da Seção
                  </label>
                  <input
                    id="sf-info-title"
                    type="text"
                    maxLength={120}
                    value={draft.infoSection.title}
                    onChange={(e) =>
                      setDraft((prev) => ({
                        ...prev,
                        infoSection: { ...prev.infoSection, title: e.target.value },
                      }))
                    }
                    className="w-full px-3 py-2 rounded-xl border border-[#E2D9C8] bg-white text-xs text-texto"
                  />
                </div>
              </div>

              {(
                [
                  { t: 'card1Title', b: 'card1Text', label: 'Quadro 1 (Retirada)' },
                  { t: 'card2Title', b: 'card2Text', label: 'Quadro 2 (Entrega Local)' },
                  { t: 'card3Title', b: 'card3Text', label: 'Quadro 3 (Envio Brasil)' },
                  { t: 'card4Title', b: 'card4Text', label: 'Quadro 4 (Varejo, Kits & Lotes)' },
                ] as const
              ).map(({ t, b, label }) => (
                <div key={t} className="p-3 rounded-xl bg-linho border border-[#E2D9C8] space-y-2">
                  <span className="block text-[11px] font-bold text-oliva">{label}</span>
                  <input
                    type="text"
                    maxLength={80}
                    value={draft.infoSection[t]}
                    onChange={(e) =>
                      setDraft((prev) => ({
                        ...prev,
                        infoSection: { ...prev.infoSection, [t]: e.target.value },
                      }))
                    }
                    className="w-full px-3 py-1.5 rounded-lg border border-[#E2D9C8] bg-white text-xs font-semibold text-texto"
                  />
                  <textarea
                    rows={2}
                    maxLength={300}
                    value={draft.infoSection[b]}
                    onChange={(e) =>
                      setDraft((prev) => ({
                        ...prev,
                        infoSection: { ...prev.infoSection, [b]: e.target.value },
                      }))
                    }
                    className="w-full px-3 py-1.5 rounded-lg border border-[#E2D9C8] bg-white text-xs text-texto resize-none"
                  />
                </div>
              ))}
            </div>
          )}

          {activeTab === 'tema' && (
            <div className="space-y-5">
              {/* Business Mode Quick Presets */}
              <div className="p-3.5 rounded-xl bg-linho border border-[#E2D9C8] space-y-2.5">
                <div className="flex items-center gap-2 text-oliva-escuro">
                  <Store className="w-4 h-4 text-oliva shrink-0" aria-hidden="true" />
                  <span className="text-xs font-bold">Modelo Rápido de Textos</span>
                </div>
                <p className="text-[11px] text-[#666B62] leading-relaxed">
                  Adapte os títulos da vitrine para o seu tipo de negócio com 1 toque — suas fotos e peças cadastradas nunca são apagadas. Depois você pode editar qualquer texto à vontade e salvar.
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => applyBusinessPreset('brecho')}
                    className="px-3 py-2.5 rounded-xl border border-oliva/40 bg-white text-left hover:bg-[#EAE2D3] transition-colors cursor-pointer"
                  >
                    <span className="block text-xs font-bold text-oliva">Brechó / Moda Sustentável</span>
                    <span className="block text-[10px] text-[#666B62]">
                      Garimpos, Loja do 10, Kit 4+1, Achadinhos Raros
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => applyBusinessPreset('loja-roupa')}
                    className="px-3 py-2.5 rounded-xl border border-oliva/40 bg-white text-left hover:bg-[#EAE2D3] transition-colors cursor-pointer"
                  >
                    <span className="block text-xs font-bold text-oliva">Loja de Roupa Tradicional</span>
                    <span className="block text-[10px] text-[#666B62]">
                      Coleção, Lançamentos, Plus Size, Estoque por Tamanho
                    </span>
                  </button>
                </div>
              </div>

              {/* Theme Color Presets */}
              <div className="space-y-2.5">
                <span className="block text-xs font-bold text-oliva-escuro">
                  Paleta de Cores da Loja
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {THEME_PRESETS.map((preset) => {
                    const isSelected =
                      activeTheme.primary === preset.theme.primary &&
                      activeTheme.background === preset.theme.background &&
                      activeTheme.accent === preset.theme.accent;
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => applyThemePreset(preset.theme)}
                        className={`flex items-center justify-between gap-2 px-3 py-2 rounded-xl border text-left transition-colors cursor-pointer ${
                          isSelected
                            ? 'border-oliva bg-linho ring-2 ring-dourado/50'
                            : 'border-[#E2D9C8] bg-white hover:bg-linho'
                        }`}
                      >
                        <span className="text-xs font-semibold text-texto truncate">{preset.label}</span>
                        <span className="flex items-center gap-1 shrink-0" aria-hidden="true">
                          <span className="w-4 h-4 rounded-full border border-black/10" style={{ backgroundColor: preset.theme.primary }} />
                          <span className="w-4 h-4 rounded-full border border-black/10" style={{ backgroundColor: preset.theme.accent }} />
                          <span className="w-4 h-4 rounded-full border border-black/10" style={{ backgroundColor: preset.theme.background }} />
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Custom Color Pickers */}
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                {(
                  [
                    { key: 'primary', label: 'Cor Principal' },
                    { key: 'primaryDark', label: 'Cor Escura' },
                    { key: 'accent', label: 'Destaque / Ouro' },
                    { key: 'background', label: 'Fundo da Página' },
                    { key: 'surface', label: 'Fundo dos Cards' },
                    { key: 'text', label: 'Cor do Texto' },
                  ] as const
                ).map(({ key, label }) => (
                  <label
                    key={key}
                    className="flex items-center gap-2.5 p-2 rounded-xl border border-[#E2D9C8] bg-white cursor-pointer"
                  >
                    <input
                      type="color"
                      value={activeTheme[key]}
                      onChange={(e) => updateThemeField(key, e.target.value)}
                      className="w-8 h-8 rounded-lg border-0 bg-transparent cursor-pointer shrink-0"
                    />
                    <span className="min-w-0">
                      <span className="block text-[11px] font-semibold text-texto truncate">{label}</span>
                      <span className="block text-[10px] text-[#666B62] uppercase tabular-nums">
                        {activeTheme[key]}
                      </span>
                    </span>
                  </label>
                ))}
              </div>

              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => applyThemePreset(DEFAULT_THEME_CONFIG)}
                  className="text-[11px] font-semibold text-oliva underline cursor-pointer"
                >
                  Voltar para cores padrão (Oliva &amp; Dourado)
                </button>
              </div>

              {/* Store Contact & Default Texts */}
              <div className="p-3.5 rounded-xl bg-linho border border-[#E2D9C8] space-y-3">
                <span className="block text-xs font-bold text-oliva-escuro">
                  Contato da Loja &amp; Textos Padrão
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div>
                    <label htmlFor="sf-wa-number" className="block text-[11px] font-semibold text-oliva-escuro mb-1">
                      WhatsApp (só números, com 55 + DDD)
                    </label>
                    <input
                      id="sf-wa-number"
                      type="tel"
                      maxLength={20}
                      value={activeContact.whatsappNumber}
                      onChange={(e) =>
                        setDraft((prev) => ({
                          ...prev,
                          contact: {
                            ...activeContact,
                            whatsappNumber: e.target.value.replace(/\D+/g, ''),
                          },
                        }))
                      }
                      placeholder="5521966713263"
                      className="w-full px-3 py-2 rounded-xl border border-[#E2D9C8] bg-white text-xs text-texto tabular-nums"
                    />
                  </div>
                  <div>
                    <label htmlFor="sf-wa-display" className="block text-[11px] font-semibold text-oliva-escuro mb-1">
                      Telefone exibido no site
                    </label>
                    <input
                      id="sf-wa-display"
                      type="text"
                      maxLength={30}
                      value={activeContact.whatsappDisplay}
                      onChange={(e) =>
                        setDraft((prev) => ({
                          ...prev,
                          contact: { ...activeContact, whatsappDisplay: e.target.value },
                        }))
                      }
                      placeholder="(21) 96671-3263"
                      className="w-full px-3 py-2 rounded-xl border border-[#E2D9C8] bg-white text-xs text-texto"
                    />
                  </div>
                </div>
                <div>
                  <label htmlFor="sf-ig" className="block text-[11px] font-semibold text-oliva-escuro mb-1">
                    Instagram (opcional, ex: @sualoja)
                  </label>
                  <input
                    id="sf-ig"
                    type="text"
                    maxLength={60}
                    value={activeContact.instagramHandle || ''}
                    onChange={(e) =>
                      setDraft((prev) => ({
                        ...prev,
                        contact: { ...activeContact, instagramHandle: e.target.value },
                      }))
                    }
                    placeholder="@sualoja"
                    className="w-full px-3 py-2 rounded-xl border border-[#E2D9C8] bg-white text-xs text-texto"
                  />
                </div>
                <div>
                  <label htmlFor="sf-fallback-desc" className="block text-[11px] font-semibold text-oliva-escuro mb-1">
                    Descrição padrão (quando a peça não tem descrição)
                  </label>
                  <input
                    id="sf-fallback-desc"
                    type="text"
                    maxLength={180}
                    value={draft.productFallbackDesc ?? DEFAULT_STOREFRONT_CONFIG.productFallbackDesc ?? ''}
                    onChange={(e) =>
                      setDraft((prev) => ({ ...prev, productFallbackDesc: e.target.value }))
                    }
                    className="w-full px-3 py-2 rounded-xl border border-[#E2D9C8] bg-white text-xs text-texto"
                  />
                </div>
                <div>
                  <label htmlFor="sf-avail-note" className="block text-[11px] font-semibold text-oliva-escuro mb-1">
                    Aviso curto dentro de cada produto (promoção / retirada / troca)
                  </label>
                  <input
                    id="sf-avail-note"
                    type="text"
                    maxLength={180}
                    value={draft.availabilityNote ?? DEFAULT_STOREFRONT_CONFIG.availabilityNote ?? ''}
                    onChange={(e) =>
                      setDraft((prev) => ({ ...prev, availabilityNote: e.target.value }))
                    }
                    className="w-full px-3 py-2 rounded-xl border border-[#E2D9C8] bg-white text-xs text-texto"
                  />
                </div>
                <div>
                  <label htmlFor="sf-footer-note" className="block text-[11px] font-semibold text-oliva-escuro mb-1">
                    Frase do rodapé do site
                  </label>
                  <input
                    id="sf-footer-note"
                    type="text"
                    maxLength={180}
                    value={activeContact.footerNote || ''}
                    onChange={(e) =>
                      setDraft((prev) => ({
                        ...prev,
                        contact: { ...activeContact, footerNote: e.target.value },
                      }))
                    }
                    className="w-full px-3 py-2 rounded-xl border border-[#E2D9C8] bg-white text-xs text-texto"
                  />
                </div>
              </div>
            </div>
          )}

          {errorMsg && (
            <div role="alert" className="p-3 rounded-xl bg-[#FEE2E2] border border-[#FCA5A5] text-[#991B1B] text-xs font-medium">
              {errorMsg}
            </div>
          )}
        </form>

        <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 sm:px-6 border-t border-[#E2D9C8] bg-linho-card shrink-0">
          <button
            type="button"
            onClick={handleResetDefaults}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[#E2D9C8] text-[#666B62] text-xs font-semibold hover:bg-linho cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Restaurar Padrão</span>
          </button>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-[#EAE2D3] text-texto text-xs font-semibold hover:bg-[#E2D9C8] cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              form="storefront-editor-form"
              disabled={isSaving || isProcessingImg}
              className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-oliva text-white text-xs font-semibold hover:bg-oliva-escuro disabled:opacity-60 cursor-pointer"
            >
              <Save className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{isSaving ? 'Salvando...' : 'Salvar Alterações no Site'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
