import React, { useEffect, useState } from 'react';
import { User } from 'firebase/auth';
import { doc, getDoc, serverTimestamp, setDoc, Timestamp, writeBatch } from 'firebase/firestore';
import { CheckCircle2, ExternalLink, Loader2, ShieldCheck, Sparkles, Store, X } from 'lucide-react';
import { db } from '../firebase';
import {
  DEFAULT_STOREFRONT_CONFIG,
  StorefrontConfig,
  THEME_PRESETS,
} from '../types';
import {
  getConfigDoc,
  isValidLojaSlug,
  RESERVED_SLUGS,
  sanitizeLojaSlug,
  StoreBusinessType,
} from '../utils/tenantPaths';

interface CreateStoreModalProps {
  isOpen: boolean;
  signedInUser: User | null;
  existingLojaId: string | null;
  onClose: () => void;
  onCreated: (slug: string) => void;
  onSignInGoogle: () => Promise<string | null>;
}

function formatBrPhoneInput(value: string): string {
  const digits = value.replace(/\D/g, '').slice(0, 11);
  if (digits.length === 0) return '';
  if (digits.length <= 2) return `(${digits}`;
  if (digits.length <= 6) return `(${digits.slice(0, 2)}) ${digits.slice(2)}`;
  if (digits.length <= 10) {
    return `(${digits.slice(0, 2)}) ${digits.slice(2, 6)}-${digits.slice(6)}`;
  }
  return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7, 11)}`;
}

function normalizeBrWhatsApp(raw: string): { number: string; display: string } | null {
  const digits = raw.replace(/\D/g, '');
  const local =
    digits.length >= 12 && digits.startsWith('55') ? digits.slice(2, 13) : digits.slice(0, 11);
  if (local.length < 10 || local.length > 11) return null;
  return {
    number: `55${local}`,
    display: formatBrPhoneInput(local),
  };
}

function buildNeutralMonogramLogo(brandName: string, primary = '#3B4A38', accent = '#C5A059'): string {
  const words = brandName
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  const initials =
    words.length >= 2
      ? `${words[0][0]}${words[1][0]}`.toUpperCase()
      : (words[0]?.slice(0, 2) || 'LJ').toUpperCase();
  const safeInitials = initials.replace(/[^A-Z0-9]/g, '') || 'LJ';
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256"><rect width="256" height="256" rx="48" fill="${primary}"/><rect x="16" y="16" width="224" height="224" rx="36" fill="none" stroke="${accent}" stroke-width="5"/><text x="128" y="138" text-anchor="middle" dominant-baseline="central" fill="#F7F3EB" font-family="Georgia,serif" font-weight="700" font-size="96">${safeInitials}</text></svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

function buildInitialStorefront(
  brandName: string,
  businessType: StoreBusinessType,
  whatsapp: { number: string; display: string },
  instagramHandle: string,
): StorefrontConfig {
  const safeName = brandName.trim().slice(0, 60) || 'Minha Loja';
  const cleanInsta = instagramHandle.trim().replace(/^@+/, '').slice(0, 40);
  const emptyFixedStore = {
    ...DEFAULT_STOREFRONT_CONFIG.fixedStore,
    enabled: false,
    title: `Atendimento ${safeName}`,
    addressText: '',
    hoursText: '',
    extraNote: '',
  };
  const emptyCommunity = {
    ...DEFAULT_STOREFRONT_CONFIG.community,
    enabled: false,
    whatsappGroupUrl: '',
    facebookPageUrl: '',
  };

  if (businessType === 'roupa-nova') {
    const preset = THEME_PRESETS[2]?.theme || DEFAULT_STOREFRONT_CONFIG.theme;
    return {
      ...DEFAULT_STOREFRONT_CONFIG,
      brandName: safeName,
      heroEyebrow: 'Moda & Coleção Nova',
      heroLocation: 'Atendimento Online · Entrega Rápida',
      heroTitle: safeName,
      heroSubtitle:
        'Escolha suas peças favoritas, confira os tamanhos disponíveis e finalize seu pedido direto pelo WhatsApp.',
      promoHighlightLeft: 'Novidades toda semana',
      promoHighlightRight: 'Atendimento rápido pelo WhatsApp',
      achadinhosEyebrow: 'Destaques da Coleção',
      achadinhosTitle: 'Destaques da Loja',
      vitrineEyebrow: 'Catálogo Atualizado',
      vitrineTitle: 'Novidades da Coleção',
      promoBanner: {
        ...DEFAULT_STOREFRONT_CONFIG.promoBanner,
        enabled: true,
        badge: 'Nova Coleção',
        title: `Bem-vinda à ${safeName}`,
        subtitle:
          'Confira nossas peças disponíveis e reserve a sua em poucos cliques pelo WhatsApp.',
        buttonText: 'Ver Vitrine',
        target: 'disponiveis',
        imageUrl: '',
      },
      catModaSustentavel: {
        title: 'Novidades',
        subtitle: 'Peças recém-chegadas da coleção atual.',
        visible: true,
      },
      catBoutique: {
        title: 'Boutique',
        subtitle: 'Looks elegantes para ocasiões especiais.',
        visible: true,
      },
      catMadureira: {
        title: 'Linha Casual',
        subtitle: 'Conforto e estilo para o dia a dia.',
        visible: true,
      },
      catKit4: {
        title: 'Kits & Combos',
        subtitle: 'Monte seu combo com desconto especial.',
        visible: true,
      },
      catLotes: {
        title: 'Atacado / Lotes',
        subtitle: 'Opções especiais para revenda e lojistas.',
        visible: true,
      },
      catFardos: {
        title: 'Promoções',
        subtitle: 'Ofertas por tempo limitado na vitrine.',
        visible: true,
      },
      infoSection: {
        eyebrow: 'Como Comprar',
        title: 'Praticidade do clique ao WhatsApp',
        card1Title: '1. Escolha suas peças',
        card1Text: 'Navegue pela vitrine, veja fotos em detalhe e escolha seu tamanho disponível.',
        card2Title: '2. Monte sua sacola',
        card2Text: 'Adicione tudo que gostar para enviar seu pedido completo de uma só vez.',
        card3Title: '3. Combine no WhatsApp',
        card3Text: 'Confirme pagamento (Pix/Cartão) e entrega ou retirada direto com nossa equipe.',
        card4Title: '4. Receba rápido',
        card4Text: 'Preparamos seu pedido com cuidado e avisamos assim que sair para entrega.',
      },
      fixedStore: emptyFixedStore,
      community: emptyCommunity,
      theme: preset,
      contact: {
        whatsappNumber: whatsapp.number,
        whatsappDisplay: whatsapp.display,
        instagramHandle: cleanInsta,
        footerNote: `${safeName} · Moda & Atendimento Online`,
      },
      productFallbackDesc: 'Peça nova disponível na vitrine. Reserve pelo WhatsApp.',
      availabilityNote: 'Consulte tamanhos disponíveis na grade antes de finalizar.',
    };
  }

  return {
    ...DEFAULT_STOREFRONT_CONFIG,
    brandName: safeName,
    heroEyebrow: 'Brechó & Moda Sustentável',
    heroLocation: 'Peças Únicas · Garimpo Selecionado',
    heroTitle: safeName,
    heroSubtitle:
      'Garimpo selecionado peça por peça com preços incríveis. Curtiu? Reserve direto pelo WhatsApp antes que outra pessoa leve!',
    promoHighlightLeft: 'Peças únicas selecionadas',
    promoHighlightRight: 'Reserve direto pelo WhatsApp',
    achadinhosEyebrow: 'Curadoria Especial',
    achadinhosTitle: 'Achadinhos da Loja',
    vitrineEyebrow: 'Chegou Agora · Peças Disponíveis',
    vitrineTitle: 'Novidades da Semana',
    promoBanner: {
      ...DEFAULT_STOREFRONT_CONFIG.promoBanner,
      enabled: true,
      badge: 'Garimpo da Semana',
      title: `Novidades no ${safeName}`,
      subtitle: 'Peças únicas escolhidas com carinho. Reserve sua favorita direto no WhatsApp.',
      buttonText: 'Ver Garimpos',
      target: 'disponiveis',
      imageUrl: '',
    },
    catModaSustentavel: {
      title: 'Moda Sustentável',
      subtitle: 'Peças higienizadas e garimpadas com carinho.',
      visible: true,
    },
    catBoutique: {
      title: 'Boutique',
      subtitle: 'Seminovos selecionados com ótimo caimento.',
      visible: true,
    },
    catMadureira: {
      title: 'Retirada Combinada',
      subtitle: 'Combine horário e local direto pelo WhatsApp.',
      visible: true,
    },
    catKit4: {
      title: 'Kits & Combos',
      subtitle: 'Monte seu combo com condições especiais.',
      visible: true,
    },
    catLotes: {
      title: 'Lotes',
      subtitle: 'Lotes fechados e preços especiais para revenda.',
      visible: true,
    },
    catFardos: {
      title: 'Fardos',
      subtitle: 'Opções fechadas para atacado e revenda.',
      visible: true,
    },
    infoSection: {
      eyebrow: 'Envio e Retirada',
      title: 'Como Comprar, Retirar e Receber',
      card1Title: '1. Escolha suas peças',
      card1Text: 'Navegue pela vitrine, confira fotos e medidas em cm com calma.',
      card2Title: '2. Reserve pelo WhatsApp',
      card2Text: 'Monte sua sacola e envie o pedido direto para confirmar disponibilidade.',
      card3Title: '3. Retirada ou Entrega Local',
      card3Text: 'Combine retirada local ou envio por moto/app na sua região.',
      card4Title: '4. Envio para Todo o Brasil',
      card4Text: 'Despachamos via Correios ou transportadora com código de rastreio.',
    },
    fixedStore: emptyFixedStore,
    community: emptyCommunity,
    contact: {
      whatsappNumber: whatsapp.number,
      whatsappDisplay: whatsapp.display,
      instagramHandle: cleanInsta,
      footerNote: `${safeName} · Brechó & Moda Sustentável`,
    },
    productFallbackDesc: 'Peça única de garimpo em ótimo estado. Reserve pelo WhatsApp.',
    availabilityNote: 'Peça única: quem reservar primeiro leva.',
  };
}

export const CreateStoreModal: React.FC<CreateStoreModalProps> = ({
  isOpen,
  signedInUser,
  existingLojaId,
  onClose,
  onCreated,
  onSignInGoogle,
}) => {
  const [brandName, setBrandName] = useState('');
  const [slug, setSlug] = useState('');
  const [slugEdited, setSlugEdited] = useState(false);
  const [whatsappInput, setWhatsappInput] = useState('');
  const [instagramInput, setInstagramInput] = useState('');
  const [businessType, setBusinessType] = useState<StoreBusinessType>('roupa-nova');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isConnecting, setIsConnecting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setErrorMsg(null);
      setIsSubmitting(false);
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isSubmitting) onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, isSubmitting, onClose]);

  if (!isOpen) return null;

  const handleBrandNameChange = (val: string) => {
    setBrandName(val);
    if (!slugEdited) {
      setSlug(sanitizeLojaSlug(val));
    }
  };

  const handleSlugChange = (val: string) => {
    setSlugEdited(true);
    setSlug(sanitizeLojaSlug(val));
  };

  const handleConnectGoogle = async () => {
    setErrorMsg(null);
    setIsConnecting(true);
    try {
      const err = await onSignInGoogle();
      if (err) setErrorMsg(err);
    } finally {
      setIsConnecting(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!signedInUser) {
      setErrorMsg('Entre primeiro com sua conta para criar sua loja.');
      return;
    }

    const cleanName = brandName.trim();
    if (cleanName.length < 2 || cleanName.length > 60) {
      setErrorMsg('Digite o nome da sua loja (entre 2 e 60 caracteres).');
      return;
    }

    const parsedWa = normalizeBrWhatsApp(whatsappInput);
    if (!parsedWa) {
      setErrorMsg('Digite um WhatsApp válido com DDD (ex.: (21) 99999-9999).');
      return;
    }

    const cleanSlug = sanitizeLojaSlug(slug);
    if (RESERVED_SLUGS.has(cleanSlug)) {
      setErrorMsg('Esse link é reservado. Escolha outro nome para o link da sua loja.');
      return;
    }
    if (!isValidLojaSlug(cleanSlug)) {
      setErrorMsg('O link da loja precisa ter entre 3 e 48 letras, números ou hífen.');
      return;
    }

    setIsSubmitting(true);
    try {
      try {
        await signedInUser.getIdToken(true);
      } catch {
        // Proceed with cached token
      }

      if (!signedInUser.emailVerified) {
        setErrorMsg(
          'Confirme primeiro o link enviado para o seu e-mail (ou entre com o Google) antes de criar sua loja.',
        );
        return;
      }

      const existingOwnerSnap = await getDoc(doc(db, 'loja_owners', signedInUser.uid));
      if (existingOwnerSnap.exists()) {
        const owned = (existingOwnerSnap.data() as { lojaId?: string }).lojaId;
        if (owned) {
          onCreated(owned);
          return;
        }
      }

      const lojaRef = doc(db, 'lojas', cleanSlug);
      const existingStoreSnap = await getDoc(lojaRef);
      if (existingStoreSnap.exists()) {
        setErrorMsg(`O link "?loja=${cleanSlug}" já está em uso. Escolha outro código.`);
        return;
      }

      const ownerEmail = (signedInUser.email || '').toLowerCase();
      // Start locked awaiting activation by the SaaS administrator in Minhas Lojas
      const trialEndsAt = Timestamp.fromMillis(Date.now() - 60000);

      // Step 1: Commit store metadata + owner lock atomically
      const batch = writeBatch(db);
      batch.set(lojaRef, {
        brandName: cleanName,
        ownerId: signedInUser.uid,
        ownerEmail,
        businessType,
        plan: 'trial',
        status: 'trial',
        trialEndsAt,
        paidUntil: null,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      batch.set(doc(db, 'loja_owners', signedInUser.uid), {
        lojaId: cleanSlug,
        updatedAt: serverTimestamp(),
      });
      await batch.commit();

      // Step 2: Initialize clean, isolated storefront config with the merchant's own contact & neutral monogram logo
      const initialStorefront = buildInitialStorefront(
        cleanName,
        businessType,
        parsedWa,
        instagramInput,
      );
      const neutralLogo = buildNeutralMonogramLogo(
        cleanName,
        initialStorefront.theme?.primary,
        initialStorefront.theme?.accent,
      );
      await setDoc(getConfigDoc(cleanSlug, 'loja'), {
        logoUrl: neutralLogo,
        storefront: initialStorefront,
        updatedBy: signedInUser.uid,
        updatedAt: serverTimestamp(),
      });

      onCreated(cleanSlug);
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      if (msg.toLowerCase().includes('permission')) {
        setErrorMsg(
          'Não foi possível criar a loja agora. Confira se você já não possui uma loja cadastrada nesta conta.',
        );
      } else {
        setErrorMsg('Erro ao criar sua loja. Verifique a internet e tente novamente.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-[2px] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="create-store-title"
      onClick={() => !isSubmitting && onClose()}
    >
      <div
        className="w-full max-w-lg bg-linho-card border border-[#E2D9C8] rounded-2xl overflow-hidden shadow-xl max-h-[92vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="bg-oliva-escuro text-white px-6 py-5 border-b-2 border-dourado relative">
          <button
            type="button"
            disabled={isSubmitting}
            onClick={onClose}
            aria-label="Fechar janela de criação de loja"
            className="absolute right-4 top-4 p-1.5 rounded-lg text-white/80 hover:text-white hover:bg-white/10 transition-colors cursor-pointer disabled:opacity-50"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#F7E7C4] flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Vitrine Própria · 100% Independente</span>
          </p>
          <h2 id="create-store-title" className="font-serif text-xl sm:text-2xl font-bold mt-1">
            Criar Minha Loja Online
          </h2>
        </div>

        <div className="p-6 space-y-5">
          {existingLojaId ? (
            <div className="space-y-4">
              <div className="bg-[#DCFCE7] border border-[#22C55E] rounded-xl p-4 flex items-start gap-2.5 text-[#166534] text-xs">
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <p className="font-bold">Você já tem uma loja criada nesta conta!</p>
                  <p className="mt-0.5">
                    Seu link exclusivo é <strong>?loja={existingLojaId}</strong>.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => onCreated(existingLojaId)}
                className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-oliva text-white text-sm font-semibold hover:bg-oliva-escuro transition-colors cursor-pointer"
              >
                <ExternalLink className="w-4 h-4" aria-hidden="true" />
                <span>Abrir Minha Loja</span>
              </button>
            </div>
          ) : !signedInUser ? (
            <div className="space-y-4 text-center py-2">
              <p className="text-sm text-texto leading-relaxed">
                Entre com sua conta (e-mail/CPF ou Google) para criar sua vitrine própria, vazia e
                totalmente separada — sem roupas nem dados de outras lojas.
              </p>
              {errorMsg && (
                <div
                  role="alert"
                  className="p-3 rounded-xl bg-[#FEE2E2] border border-[#FCA5A5] text-[#991B1B] text-xs font-medium"
                >
                  {errorMsg}
                </div>
              )}
              <button
                type="button"
                disabled={isConnecting}
                onClick={() => void handleConnectGoogle()}
                className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-oliva text-white text-sm font-semibold hover:bg-oliva-escuro transition-colors disabled:opacity-60 cursor-pointer"
              >
                {isConnecting ? (
                  <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                ) : (
                  <Store className="w-4 h-4" aria-hidden="true" />
                )}
                <span>{isConnecting ? 'Conectando...' : 'Entrar com Google para Criar'}</span>
              </button>
            </div>
          ) : (
            <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
              <div className="bg-linho border border-[#E2D9C8] rounded-xl px-3.5 py-2.5 flex items-center gap-2 text-xs text-oliva-escuro">
                <ShieldCheck className="w-4 h-4 text-oliva shrink-0" aria-hidden="true" />
                <span className="truncate">
                  Conta proprietária: <strong>{signedInUser.email}</strong>
                </span>
              </div>

              <div>
                <label
                  htmlFor="store-brand-name"
                  className="block text-xs font-bold text-oliva-escuro mb-1.5"
                >
                  Nome da sua Loja
                </label>
                <input
                  id="store-brand-name"
                  type="text"
                  required
                  maxLength={60}
                  value={brandName}
                  onChange={(e) => handleBrandNameChange(e.target.value)}
                  placeholder="Ex: Boutique Bela Flor"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#D8CEBB] text-sm text-texto focus:outline-none focus:border-oliva"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="store-whatsapp"
                    className="block text-xs font-bold text-oliva-escuro mb-1.5"
                  >
                    WhatsApp da sua Loja *
                  </label>
                  <input
                    id="store-whatsapp"
                    type="tel"
                    inputMode="tel"
                    required
                    maxLength={15}
                    value={whatsappInput}
                    onChange={(e) => setWhatsappInput(formatBrPhoneInput(e.target.value))}
                    placeholder="(11) 99999-9999"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#D8CEBB] text-sm text-texto focus:outline-none focus:border-oliva"
                  />
                </div>
                <div>
                  <label
                    htmlFor="store-instagram"
                    className="block text-xs font-bold text-oliva-escuro mb-1.5"
                  >
                    Instagram (opcional)
                  </label>
                  <input
                    id="store-instagram"
                    type="text"
                    maxLength={40}
                    value={instagramInput}
                    onChange={(e) => setInstagramInput(e.target.value)}
                    placeholder="@sualoja"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#D8CEBB] text-sm text-texto focus:outline-none focus:border-oliva"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="store-slug"
                  className="block text-xs font-bold text-oliva-escuro mb-1.5"
                >
                  Link / Código Exclusivo da Loja
                </label>
                <div className="flex items-center rounded-xl bg-white border border-[#D8CEBB] overflow-hidden focus-within:border-oliva">
                  <span className="px-3 py-2.5 bg-linho text-xs font-semibold text-[#5E635A] border-r border-[#E2D9C8] shrink-0">
                    ?loja=
                  </span>
                  <input
                    id="store-slug"
                    type="text"
                    required
                    maxLength={48}
                    value={slug}
                    onChange={(e) => handleSlugChange(e.target.value)}
                    placeholder="boutique-bela-flor"
                    className="w-full px-3 py-2.5 text-sm text-texto bg-white focus:outline-none"
                  />
                </div>
                <p className="text-[11px] text-[#5E635A] mt-1">
                  Apenas letras minúsculas, números e hífen (3 a 48 caracteres).
                </p>
              </div>

              <div>
                <p className="text-xs font-bold text-oliva-escuro mb-1.5">Tipo de Negócio</p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => setBusinessType('roupa-nova')}
                    className={`p-3 rounded-xl border text-left transition-colors cursor-pointer ${
                      businessType === 'roupa-nova'
                        ? 'bg-oliva text-white border-oliva'
                        : 'bg-white text-texto border-[#D8CEBB] hover:bg-linho'
                    }`}
                  >
                    <p className="text-xs font-bold">Roupa Nova / Boutique</p>
                    <p
                      className={`text-[11px] mt-0.5 ${
                        businessType === 'roupa-nova' ? 'text-white/85' : 'text-[#5E635A]'
                      }`}
                    >
                      Ideal para grade P/M/G e estoque
                    </p>
                  </button>
                  <button
                    type="button"
                    onClick={() => setBusinessType('brecho')}
                    className={`p-3 rounded-xl border text-left transition-colors cursor-pointer ${
                      businessType === 'brecho'
                        ? 'bg-oliva text-white border-oliva'
                        : 'bg-white text-texto border-[#D8CEBB] hover:bg-linho'
                    }`}
                  >
                    <p className="text-xs font-bold">Brechó / Garimpo</p>
                    <p
                      className={`text-[11px] mt-0.5 ${
                        businessType === 'brecho' ? 'text-white/85' : 'text-[#5E635A]'
                      }`}
                    >
                      Ideal para peças únicas e lotes
                    </p>
                  </button>
                </div>
              </div>

              {errorMsg && (
                <div
                  role="alert"
                  className="p-3 rounded-xl bg-[#FEE2E2] border border-[#FCA5A5] text-[#991B1B] text-xs font-medium leading-relaxed"
                >
                  {errorMsg}
                </div>
              )}

              <div className="bg-linho border border-dourado/70 rounded-xl p-3 text-[11px] text-[#5E635A] leading-relaxed">
                Sua loja nasce <strong>vazia e com seu próprio WhatsApp e logo inicial</strong> —
                sem roupas, fotos ou informações de outra loja. O acesso é liberado pelo
                administrador em seguida.
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-oliva text-white text-sm font-semibold hover:bg-oliva-escuro transition-colors disabled:opacity-60 cursor-pointer"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                    <span>Criando sua loja...</span>
                  </>
                ) : (
                  <>
                    <Store className="w-4 h-4" aria-hidden="true" />
                    <span>Criar Minha Loja</span>
                  </>
                )}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
