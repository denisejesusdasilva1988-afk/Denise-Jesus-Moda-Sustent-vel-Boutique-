import React, { useEffect, useState } from 'react';
import { doc, getDoc } from 'firebase/firestore';
import {
  Camera,
  Check,
  Copy,
  CreditCard,
  ExternalLink,
  Film,
  Loader2,
  MessageCircle,
  QrCode,
  ShieldCheck,
  Store,
  X,
} from 'lucide-react';
import { db } from '../firebase';
import {
  DEFAULT_PAYMENT_LINKS_CONFIG,
  PaymentLinksConfig,
  STORE_INFO,
} from '../types';
import { buildWhatsAppLink } from '../utils/media';

export type CheckoutTab = 'site' | 'fotos' | 'videos';

interface PlansCheckoutModalProps {
  isOpen: boolean;
  initialTab?: CheckoutTab;
  storeSlug?: string | null;
  whatsappNumber?: string;
  onClose: () => void;
  onToast: (type: 'success' | 'error', text: string) => void;
}

interface CheckoutOption {
  id: string;
  title: string;
  priceLabel: string;
  subtitle: string;
  badge?: string;
  urlKey: keyof Pick<
    PaymentLinksConfig,
    | 'siteMonthlyUrl'
    | 'photoUnitUrl'
    | 'photoPack5Url'
    | 'photoPack30Url'
    | 'video8sUnitUrl'
    | 'video8sPack5Url'
  >;
}

const SITE_OPTIONS: CheckoutOption[] = [
  {
    id: 'site-mensal',
    title: 'Site Inteligente para Lojista',
    priceLabel: 'R$ 39,90 / mês',
    subtitle:
      'Vitrine profissional editável, link próprio, medidas em cm (incluindo braço), grade de tamanhos, resumo de estoque, agenda e pedidos no WhatsApp.',
    badge: 'Plano principal',
    urlKey: 'siteMonthlyUrl',
  },
];

const PHOTO_OPTIONS: CheckoutOption[] = [
  {
    id: 'foto-1',
    title: '1 Foto com IA (Avulso)',
    priceLabel: 'R$ 1,00',
    subtitle: 'Ideal para testar 1 peça na modelo virtual ou provador. Melhor custo via Pix.',
    urlKey: 'photoUnitUrl',
  },
  {
    id: 'foto-5',
    title: 'Pacote 5 Fotos com IA',
    priceLabel: 'R$ 5,00',
    subtitle: 'Ótimo para pagar no cartão ou montar looks da semana.',
    badge: 'Ideal p/ cartão',
    urlKey: 'photoPack5Url',
  },
  {
    id: 'foto-30',
    title: 'Pacote 30 Fotos com IA',
    priceLabel: 'R$ 29,00',
    subtitle: 'Perfeito para renovar a vitrine inteira do mês.',
    urlKey: 'photoPack30Url',
  },
];

const VIDEO_OPTIONS: CheckoutOption[] = [
  {
    id: 'video-8s-1',
    title: '1 Vídeo 8s com Fala (Lite)',
    priceLabel: 'R$ 4,00',
    subtitle: 'Modelo virtual se movimentando com áudio/fala sincronizada por 8 segundos.',
    badge: 'Mais pedido',
    urlKey: 'video8sUnitUrl',
  },
  {
    id: 'video-8s-5',
    title: 'Pacote 5 Vídeos 8s com Fala',
    priceLabel: 'R$ 18,00',
    subtitle: 'Economize R$ 2,00 no pacote para Reels, Stories e vitrine.',
    urlKey: 'video8sPack5Url',
  },
];

function safeHttpsHref(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed.startsWith('https://')) return null;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' ? parsed.toString() : null;
  } catch {
    return null;
  }
}

export const PlansCheckoutModal: React.FC<PlansCheckoutModalProps> = ({
  isOpen,
  initialTab = 'site',
  storeSlug,
  whatsappNumber = STORE_INFO.whatsappNumber,
  onClose,
  onToast,
}) => {
  const [activeTab, setActiveTab] = useState<CheckoutTab>(initialTab);
  const [selectedId, setSelectedId] = useState<string>('site-mensal');
  const [config, setConfig] = useState<PaymentLinksConfig>(DEFAULT_PAYMENT_LINKS_CONFIG);
  const [isLoading, setIsLoading] = useState(false);
  const [copiedPix, setCopiedPix] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setActiveTab(initialTab);
    if (initialTab === 'site') setSelectedId('site-mensal');
    if (initialTab === 'fotos') setSelectedId('foto-5');
    if (initialTab === 'videos') setSelectedId('video-8s-1');
    setCopiedPix(false);

    let cancelled = false;
    setIsLoading(true);
    void getDoc(doc(db, 'config', 'pagamentos'))
      .then((snap) => {
        if (cancelled || !snap.exists()) return;
        const data = snap.data() as Partial<PaymentLinksConfig>;
        setConfig({
          pixKey: typeof data.pixKey === 'string' ? data.pixKey : '',
          pixReceiverName:
            typeof data.pixReceiverName === 'string' && data.pixReceiverName.trim()
              ? data.pixReceiverName
              : DEFAULT_PAYMENT_LINKS_CONFIG.pixReceiverName,
          siteMonthlyUrl: typeof data.siteMonthlyUrl === 'string' ? data.siteMonthlyUrl : '',
          photoUnitUrl: typeof data.photoUnitUrl === 'string' ? data.photoUnitUrl : '',
          photoPack5Url: typeof data.photoPack5Url === 'string' ? data.photoPack5Url : '',
          photoPack30Url: typeof data.photoPack30Url === 'string' ? data.photoPack30Url : '',
          video8sUnitUrl: typeof data.video8sUnitUrl === 'string' ? data.video8sUnitUrl : '',
          video8sPack5Url: typeof data.video8sPack5Url === 'string' ? data.video8sPack5Url : '',
        });
      })
      .catch(() => {
        // Keep defaults quietly if doc is not created yet
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [isOpen, initialTab]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const currentOptions =
    activeTab === 'site' ? SITE_OPTIONS : activeTab === 'fotos' ? PHOTO_OPTIONS : VIDEO_OPTIONS;
  const selectedOption =
    currentOptions.find((opt) => opt.id === selectedId) || currentOptions[0];
  const paymentHref = safeHttpsHref(config[selectedOption.urlKey] || '');
  const hasPixKey = config.pixKey.trim().length > 0;

  const supportWhatsLink = buildWhatsAppLink(
    whatsappNumber,
    `Olá! Já escolhi "${selectedOption.title}" (${selectedOption.priceLabel})${
      storeSlug ? ` para minha loja (?loja=${storeSlug})` : ''
    } e gostaria de confirmar/enviar o comprovante.`,
  );

  const handleTabChange = (tab: CheckoutTab) => {
    setActiveTab(tab);
    setCopiedPix(false);
    if (tab === 'site') setSelectedId('site-mensal');
    if (tab === 'fotos') setSelectedId('foto-5');
    if (tab === 'videos') setSelectedId('video-8s-1');
  };

  const handleCopyPix = async () => {
    const key = config.pixKey.trim();
    if (!key) return;
    try {
      await navigator.clipboard.writeText(key);
      setCopiedPix(true);
      onToast('success', 'Chave Pix copiada! Agora pague pelo app do seu banco.');
      window.setTimeout(() => setCopiedPix(false), 3000);
    } catch {
      onToast('error', `Copie manualmente a chave Pix: ${key}`);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-[2px] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="plans-checkout-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl bg-linho-card border border-[#E2D9C8] rounded-2xl overflow-hidden shadow-xl max-h-[90vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="bg-oliva-escuro text-white px-6 py-4 border-b-2 border-dourado flex items-center justify-between gap-3 shrink-0">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#F7E7C4] flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Pagamento Seguro · Direto no Site</span>
            </p>
            <h2 id="plans-checkout-title" className="font-serif text-xl sm:text-2xl font-bold mt-0.5">
              Planos &amp; Pacotes IA
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar planos e pagamento"
            className="p-1.5 rounded-lg text-white/80 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        <div className="px-5 pt-4 flex flex-wrap gap-2 border-b border-[#E2D9C8] pb-3 shrink-0 bg-linho-card">
          <button
            type="button"
            onClick={() => handleTabChange('site')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
              activeTab === 'site'
                ? 'bg-oliva border-oliva text-white'
                : 'bg-linho border-[#E2D9C8] text-oliva-escuro hover:bg-[#EAE2D3]'
            }`}
          >
            <Store className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Site R$ 39,90/mês</span>
          </button>
          <button
            type="button"
            onClick={() => handleTabChange('fotos')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
              activeTab === 'fotos'
                ? 'bg-oliva border-oliva text-white'
                : 'bg-linho border-[#E2D9C8] text-oliva-escuro hover:bg-[#EAE2D3]'
            }`}
          >
            <Camera className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Fotos IA (R$ 1,00)</span>
          </button>
          <button
            type="button"
            onClick={() => handleTabChange('videos')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
              activeTab === 'videos'
                ? 'bg-oliva border-oliva text-white'
                : 'bg-linho border-[#E2D9C8] text-oliva-escuro hover:bg-[#EAE2D3]'
            }`}
          >
            <Film className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Vídeos 8s (R$ 4,00)</span>
          </button>
        </div>

        <div className="p-5 overflow-y-auto space-y-4 flex-1">
          {isLoading ? (
            <div className="py-10 flex flex-col items-center justify-center gap-2 text-xs text-[#5E635A]">
              <Loader2 className="w-5 h-5 animate-spin text-oliva" aria-hidden="true" />
              <span>Carregando opções de pagamento...</span>
            </div>
          ) : (
            <>
              <div className="space-y-2.5">
                {currentOptions.map((opt) => {
                  const isSelected = opt.id === selectedOption.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => {
                        setSelectedId(opt.id);
                        setCopiedPix(false);
                      }}
                      className={`w-full text-left p-4 rounded-xl border transition-colors cursor-pointer ${
                        isSelected
                          ? 'bg-white border-2 border-oliva shadow-sm'
                          : 'bg-linho border-[#E2D9C8] hover:border-oliva/50'
                      }`}
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="space-y-1 min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-serif text-base font-bold text-oliva-escuro">
                              {opt.title}
                            </span>
                            {opt.badge && (
                              <span className="px-2 py-0.5 rounded-md bg-dourado/30 text-oliva-escuro text-[10px] font-bold uppercase tracking-wide">
                                {opt.badge}
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-[#5E635A] leading-relaxed">{opt.subtitle}</p>
                        </div>
                        <span className="text-base font-bold text-oliva tabular-nums shrink-0">
                          {opt.priceLabel}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Payment Action Box */}
              <div className="bg-linho border border-dourado rounded-xl p-4 space-y-3">
                <p className="text-xs font-bold text-oliva-escuro">
                  Como pagar agora: <span className="text-oliva">{selectedOption.title}</span> —{' '}
                  <span className="tabular-nums">{selectedOption.priceLabel}</span>
                </p>

                {paymentHref && (
                  <a
                    href={paymentHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-oliva text-white text-sm font-bold hover:bg-oliva-escuro transition-colors"
                  >
                    <CreditCard className="w-4 h-4" aria-hidden="true" />
                    <span>Pagar com Cartão / Link Seguro</span>
                    <ExternalLink className="w-3.5 h-3.5 opacity-85" aria-hidden="true" />
                  </a>
                )}

                {hasPixKey && (
                  <div className="bg-white border border-[#E2D9C8] rounded-xl p-3 space-y-2">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-bold text-oliva-escuro flex items-center gap-1.5">
                        <QrCode className="w-4 h-4 text-oliva" aria-hidden="true" />
                        <span>Pix direto</span>
                      </span>
                      <span className="text-[11px] text-[#5E635A] truncate">
                        Favorecido: <strong>{config.pixReceiverName}</strong>
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <code className="flex-1 min-w-0 px-3 py-2 rounded-lg bg-linho border border-[#E2D9C8] text-xs text-oliva-escuro truncate select-all">
                        {config.pixKey}
                      </code>
                      <button
                        type="button"
                        onClick={() => void handleCopyPix()}
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-dourado text-oliva-escuro text-xs font-bold hover:bg-[#D4B26E] transition-colors cursor-pointer shrink-0"
                      >
                        {copiedPix ? (
                          <>
                            <Check className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Copiado!</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Copiar</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                )}

                {!paymentHref && !hasPixKey && (
                  <div className="bg-white border border-[#E2D9C8] rounded-xl p-3 text-xs text-[#5E635A] leading-relaxed">
                    Os links automáticos de cartão e a chave Pix deste painel ainda estão sendo
                    ativados pela administração. Use o suporte abaixo para concluir sua ativação.
                  </div>
                )}

                <p className="text-[11px] text-[#5E635A] leading-relaxed flex items-start gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5 text-oliva shrink-0 mt-0.5" aria-hidden="true" />
                  <span>
                    Nenhum dado de cartão fica salvo neste site. O pagamento online é processado
                    diretamente em ambiente criptografado (Stripe / banco).
                  </span>
                </p>

                <div className="pt-1 text-center">
                  <a
                    href={supportWhatsLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#5E635A] hover:text-oliva-escuro underline"
                  >
                    <MessageCircle className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Precisa de ajuda ou enviar comprovante? Suporte opcional no WhatsApp</span>
                  </a>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
