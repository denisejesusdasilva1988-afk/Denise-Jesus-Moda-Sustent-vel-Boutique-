import React, { useEffect, useState } from 'react';
import {
  Check,
  Copy,
  ExternalLink,
  Instagram,
  MessageCircle,
  Share2,
  Smartphone,
  Store,
  X,
} from 'lucide-react';
import { buildCreateStoreUrl, buildLojaShareUrl } from '../utils/tenantPaths';

interface ShareStoreModalProps {
  isOpen: boolean;
  storeSlug: string | null;
  storeName: string;
  isOwnerView?: boolean;
  onClose: () => void;
  onToast?: (type: 'success' | 'error', text: string) => void;
}

export const ShareStoreModal: React.FC<ShareStoreModalProps> = ({
  isOpen,
  storeSlug,
  storeName,
  isOwnerView = true,
  onClose,
  onToast,
}) => {
  const [copiedStore, setCopiedStore] = useState(false);
  const [copiedApp, setCopiedApp] = useState(false);
  const [instagramTip, setInstagramTip] = useState(false);

  useEffect(() => {
    if (!isOpen) {
      setCopiedStore(false);
      setCopiedApp(false);
      setInstagramTip(false);
      return;
    }
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const cleanName = (storeName || 'Minha Loja').trim();
  const storeUrl = buildLojaShareUrl(storeSlug);
  const createStoreUrl = buildCreateStoreUrl();
  const createStoreWhatsUrl = `https://wa.me/?text=${encodeURIComponent(
    `Monte sua própria loja online com link exclusivo e pedidos pelo WhatsApp! É só clicar aqui para criar a sua: ${createStoreUrl}`,
  )}`;
  const shareMessage = `Confira a vitrine da loja ${cleanName}! Entre direto para ver as peças e novidades (não precisa de cadastro): ${storeUrl}`;

  const whatsappShareUrl = `https://wa.me/?text=${encodeURIComponent(shareMessage)}`;
  const facebookShareUrl = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(storeUrl)}&quote=${encodeURIComponent(`Confira a vitrine da loja ${cleanName}!`)}`;

  const canNativeShare = typeof navigator !== 'undefined' && typeof navigator.share === 'function';

  const copyText = async (text: string): Promise<boolean> => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
        return true;
      }
    } catch {
      // Fallback below
    }
    try {
      const textarea = document.createElement('textarea');
      textarea.value = text;
      textarea.setAttribute('readonly', 'true');
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      const ok = document.execCommand('copy');
      document.body.removeChild(textarea);
      return ok;
    } catch {
      return false;
    }
  };

  const handleCopyStoreLink = async () => {
    const ok = await copyText(storeUrl);
    if (ok) {
      setCopiedStore(true);
      setInstagramTip(false);
      onToast?.('success', 'Link da loja copiado! Pode colar onde quiser.');
      setTimeout(() => setCopiedStore(false), 3000);
    } else {
      onToast?.('error', `Copie o link manualmente: ${storeUrl}`);
    }
  };

  const handleCopyForInstagram = async () => {
    const ok = await copyText(storeUrl);
    if (ok) {
      setCopiedStore(true);
      setInstagramTip(true);
      onToast?.(
        'success',
        'Link copiado! Cole na bio, nos Stories (figurinha de Link) ou no Direct do Instagram.',
      );
      setTimeout(() => setCopiedStore(false), 3500);
    } else {
      onToast?.('error', `Copie o link manualmente: ${storeUrl}`);
    }
  };

  const handleCopyCreateStoreLink = async () => {
    const ok = await copyText(createStoreUrl);
    if (ok) {
      setCopiedApp(true);
      onToast?.('success', 'Link "Criar Minha Loja" copiado para enviar às amigas!');
      setTimeout(() => setCopiedApp(false), 3000);
    } else {
      onToast?.('error', `Copie o link: ${createStoreUrl}`);
    }
  };

  const handleNativeShare = async () => {
    if (!canNativeShare) {
      await handleCopyStoreLink();
      return;
    }
    try {
      await navigator.share({
        title: cleanName,
        text: `Confira a vitrine da loja ${cleanName}! Entre direto sem precisar de cadastro.`,
        url: storeUrl,
      });
    } catch (err) {
      const msg = err instanceof Error ? err.name : '';
      if (msg !== 'AbortError') {
        await handleCopyStoreLink();
      }
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-[2px] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="share-store-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md bg-linho-card border border-[#E2D9C8] rounded-2xl overflow-hidden shadow-2xl max-h-[92vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="bg-[#121212] text-white px-5 py-4 border-b-2 border-dourado relative shrink-0">
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar janela de compartilhamento"
            className="absolute right-3.5 top-3.5 p-1.5 rounded-lg text-white/80 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>

          <div className="flex items-center gap-3 pr-8">
            <div className="w-10 h-10 rounded-xl bg-dourado/15 border border-dourado/70 flex items-center justify-center shrink-0">
              <Share2 className="w-5 h-5 text-dourado" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#F7E7C4]">
                Link Direto da Vitrine
              </p>
              <h2
                id="share-store-modal-title"
                className="font-serif text-lg font-bold leading-tight truncate"
              >
                {cleanName}
              </h2>
            </div>
          </div>
        </div>

        {/* Body */}
        <div className="p-5 space-y-4 overflow-y-auto">
          <div className="p-3.5 rounded-xl bg-[#DCFCE7] border border-[#86EFAC] text-[#166534] text-xs leading-relaxed">
            <strong>Clientes entram direto na vitrine!</strong> Quem clicar neste link vê as peças
            e compra pelo WhatsApp <strong>sem precisar fazer cadastro ou login</strong>.
          </div>

          {/* Link display + Copy */}
          <div className="space-y-2">
            <label
              htmlFor="share-store-url-input"
              className="block text-xs font-bold text-oliva-escuro"
            >
              Link exclusivo da loja
            </label>
            <div className="flex gap-2">
              <input
                id="share-store-url-input"
                type="text"
                readOnly
                value={storeUrl}
                onFocus={(e) => e.currentTarget.select()}
                className="flex-1 min-w-0 px-3 py-2.5 rounded-xl border border-[#D8CEBB] bg-white text-xs text-texto font-medium select-all focus:outline-none focus:border-oliva"
              />
              <button
                type="button"
                onClick={() => void handleCopyStoreLink()}
                className={`inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl text-xs font-bold transition-colors cursor-pointer shrink-0 ${
                  copiedStore
                    ? 'bg-[#166534] text-white'
                    : 'bg-oliva text-white hover:bg-oliva-escuro'
                }`}
              >
                {copiedStore ? (
                  <>
                    <Check className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Copiado</span>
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

          {/* Social Share Grid */}
          <div className="space-y-2.5">
            <p className="text-xs font-bold text-oliva-escuro">Compartilhar agora em:</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <a
                href={whatsappShareUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-[#25D366] text-white text-xs font-bold hover:bg-[#1EBE5B] transition-colors"
              >
                <MessageCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>WhatsApp</span>
              </a>

              <a
                href={facebookShareUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-[#1877F2] text-white text-xs font-bold hover:opacity-95 transition-opacity"
              >
                <Share2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Facebook</span>
              </a>

              <button
                type="button"
                onClick={() => void handleCopyForInstagram()}
                className="inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-[#C13584] text-white text-xs font-bold hover:opacity-95 transition-opacity cursor-pointer"
              >
                <Instagram className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Instagram (copiar)</span>
              </button>

              {canNativeShare ? (
                <button
                  type="button"
                  onClick={() => void handleNativeShare()}
                  className="inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-oliva-escuro text-[#F7E7C4] text-xs font-bold hover:opacity-95 transition-opacity cursor-pointer"
                >
                  <Share2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Mais apps do celular</span>
                </button>
              ) : (
                <a
                  href={storeUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl border border-dourado bg-linho text-oliva-escuro text-xs font-bold hover:bg-[#EAE2D3] transition-colors"
                >
                  <ExternalLink className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Abrir vitrine</span>
                </a>
              )}
            </div>

            {instagramTip && (
              <p className="text-[11px] bg-[#FDF2F8] border border-[#FBCFE8] text-[#9D174D] rounded-xl px-3 py-2 leading-relaxed">
                <strong>Dica para Instagram:</strong> cole o link copiado na{' '}
                <strong>Bio do perfil</strong>, na figurinha de <strong>Link dos Stories</strong>{' '}
                ou direto no <strong>Direct</strong> de uma cliente!
              </p>
            )}
          </div>

          {canNativeShare && (
            <a
              href={storeUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-[#D8CEBB] bg-white text-oliva-escuro text-xs font-bold hover:bg-linho transition-colors"
            >
              <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Abrir vitrine como cliente vê</span>
            </a>
          )}

          {isOwnerView && (
            <>
              <div className="p-3 rounded-xl bg-linho border border-[#E2D9C8] text-[11px] text-[#5E635A] leading-relaxed flex items-start gap-2">
                <Store className="w-4 h-4 text-oliva shrink-0 mt-0.5" aria-hidden="true" />
                <span>
                  Se você mudar o nome, logo, cores ou tipo da loja no painel,{' '}
                  <strong className="text-oliva-escuro">este mesmo link continua valendo</strong>{' '}
                  com tudo atualizado automaticamente.
                </span>
              </div>

              <div className="pt-3 border-t border-[#E2D9C8] space-y-2">
                <div className="min-w-0">
                  <p className="text-[11px] font-bold text-oliva-escuro flex items-center gap-1.5">
                    <Smartphone className="w-3.5 h-3.5 text-oliva shrink-0" aria-hidden="true" />
                    <span>Convidar amigas para criar a loja delas</span>
                  </p>
                  <p className="text-[11px] text-[#5E635A] leading-snug">
                    Link que abre direto em <strong>Criar Minha Loja</strong> (sem suas roupas).
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => void handleCopyCreateStoreLink()}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border border-dourado bg-linho text-oliva-escuro text-[11px] font-bold hover:bg-[#EAE2D3] transition-colors cursor-pointer"
                  >
                    <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{copiedApp ? 'Copiado!' : 'Copiar "Criar Loja"'}</span>
                  </button>
                  <a
                    href={createStoreWhatsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-[#25D366] text-white text-[11px] font-bold hover:bg-[#1EBE5B] transition-colors"
                  >
                    <MessageCircle className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>WhatsApp</span>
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
