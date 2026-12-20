import React from 'react';
import { ArrowRight, Megaphone, Pencil, Sparkles } from 'lucide-react';
import { PromoBannerConfig, PromoBannerTarget, STORE_INFO } from '../types';
import { buildWhatsAppLink } from '../utils/media';

interface PromoBannerProps {
  banner: PromoBannerConfig;
  isAdminMode: boolean;
  whatsappNumber?: string;
  storeName?: string;
  onAction: (target: PromoBannerTarget) => void;
  onOpenEditor: () => void;
}

export const PromoBanner: React.FC<PromoBannerProps> = ({
  banner,
  isAdminMode,
  whatsappNumber = STORE_INFO.whatsappNumber,
  storeName,
  onAction,
  onOpenEditor,
}) => {
  if (!banner.enabled) {
    if (!isAdminMode) return null;
    return (
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 pt-4">
        <div className="rounded-xl border border-dashed border-dourado bg-linho-card px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 text-xs text-oliva-escuro">
            <Megaphone className="w-4 h-4 text-oliva shrink-0" aria-hidden="true" />
            <span>
              <strong>Banner de Promoção</strong> está oculto para as clientes. Adicione uma foto e
              texto promocional quando quiser exibir no topo da loja.
            </span>
          </div>
          <button
            type="button"
            onClick={onOpenEditor}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-oliva text-white text-xs font-semibold hover:bg-oliva-escuro transition-colors cursor-pointer whitespace-nowrap"
          >
            <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Colocar Banner de Promoção</span>
          </button>
        </div>
      </div>
    );
  }

  const isWhatsApp = banner.target === 'whatsapp';
  const brandLabel = (storeName || STORE_INFO.brandName).trim();
  const isDeniseBrand = brandLabel.toLowerCase().includes('denise');
  const whatsHref = buildWhatsAppLink(
    whatsappNumber,
    isDeniseBrand
      ? `Olá Denise! Vi a promoção "${banner.title}" no site e quero aproveitar!`
      : `Olá! Vi a promoção "${banner.title}" na vitrine da *${brandLabel}* e quero aproveitar!`,
  );

  return (
    <section
      aria-label="Banner de Promoção"
      className="max-w-[1200px] mx-auto px-4 sm:px-6 pt-4 sm:pt-5"
    >
      <div className="relative rounded-2xl border border-dourado bg-oliva-escuro text-white overflow-hidden">
        <div className="grid grid-cols-1 md:grid-cols-12 items-center">
          <div
            className={`${
              banner.imageUrl ? 'md:col-span-7 lg:col-span-8' : 'md:col-span-12'
            } p-5 sm:p-7 flex flex-col gap-3`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              {banner.badge.trim() ? (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md bg-dourado text-oliva-escuro text-[11px] font-bold uppercase tracking-wider">
                  <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{banner.badge}</span>
                </span>
              ) : (
                <span />
              )}

              {isAdminMode && (
                <button
                  type="button"
                  onClick={onOpenEditor}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-linho-card text-oliva-escuro text-xs font-semibold hover:bg-[#EAE2D3] transition-colors cursor-pointer"
                >
                  <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Editar Banner</span>
                </button>
              )}
            </div>

            {banner.title.trim() && (
              <h2 className="font-serif text-2xl sm:text-3xl font-bold leading-tight text-linho-card text-balance">
                {banner.title}
              </h2>
            )}

            {banner.subtitle.trim() && (
              <p className="text-xs sm:text-sm text-linho/90 leading-relaxed max-w-2xl">
                {banner.subtitle}
              </p>
            )}

            {banner.buttonText.trim() && (
              <div className="pt-1">
                {isWhatsApp ? (
                  <a
                    href={whatsHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#25D366] text-white text-xs sm:text-sm font-bold hover:bg-[#1EBE5B] transition-colors"
                  >
                    <span>{banner.buttonText}</span>
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </a>
                ) : (
                  <button
                    type="button"
                    onClick={() => onAction(banner.target)}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-dourado text-oliva-escuro text-xs sm:text-sm font-bold hover:bg-[#D4B26E] transition-colors cursor-pointer"
                  >
                    <span>{banner.buttonText}</span>
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </button>
                )}
              </div>
            )}
          </div>

          {banner.imageUrl && (
            <div className="md:col-span-5 lg:col-span-4 h-48 sm:h-56 md:h-full md:min-h-[210px] bg-[#1E271D] overflow-hidden">
              <img
                src={banner.imageUrl}
                alt={banner.title || 'Banner promocional Denise Jesus Brechó'}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
