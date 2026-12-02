import React, { useEffect, useState } from 'react';
import { Check, ChevronLeft, ChevronRight, MessageCircle, ShoppingBag, X } from 'lucide-react';
import { CATEGORY_LABELS, Peca, STORE_INFO } from '../types';
import { buildWhatsAppLink } from '../utils/media';

interface ProductDetailModalProps {
  item: Peca | null;
  inBag: boolean;
  onClose: () => void;
  onToggleBag: (item: Peca) => void;
}

export const ProductDetailModal: React.FC<ProductDetailModalProps> = ({
  item,
  inBag,
  onClose,
  onToggleBag,
}) => {
  const [idx, setIdx] = useState(0);

  useEffect(() => {
    setIdx(0);
  }, [item?.id]);

  if (!item) return null;

  const mediaList =
    item.media && item.media.length > 0
      ? item.media
      : [{ type: 'image' as const, src: STORE_INFO.defaultLogo }];

  const safeIdx = idx % mediaList.length;
  const current = mediaList[safeIdx];

  const waLink = buildWhatsAppLink(
    STORE_INFO.whatsappNumber,
    `Olá Denise! Tenho interesse na peça: *${item.title}* (${item.size}) - ${item.price}. Ainda está disponível?`,
  );

  return (
    <div
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-[2px] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="detail-modal-title"
      onClick={onClose}
    >
      <div
        className="bg-[#FFFDF9] border border-[#E2D9C8] rounded-2xl max-w-3xl w-full max-h-[90vh] overflow-y-auto grid grid-cols-1 md:grid-cols-12"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Left Gallery */}
        <div className="md:col-span-6 bg-[#EAE2D3] relative aspect-[3/4] md:aspect-auto md:min-h-[420px]">
          {current.type === 'video' ? (
            <video src={current.src} controls playsInline className="w-full h-full object-cover" />
          ) : (
            <img
              src={current.src}
              alt={item.title}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          )}

          {item.badgeText && item.badgeText.trim().length > 0 && (
            <span className="absolute top-3 left-3 z-10 px-3 py-1 rounded-lg bg-[#293527]/90 text-[#F7E7C4] border border-[#C5A059] text-xs font-bold tracking-wide">
              {item.badgeText}
            </span>
          )}

          {mediaList.length > 1 && (
            <>
              <span className="absolute top-3 right-3 z-10 px-2.5 py-1 rounded-lg bg-black/65 text-white text-xs font-semibold tabular-nums">
                {safeIdx + 1}/{mediaList.length}
              </span>
              <button
                type="button"
                onClick={() => setIdx((prev) => (prev - 1 + mediaList.length) % mediaList.length)}
                aria-label="Mídia anterior"
                className="absolute left-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-[#293527]/80 text-white flex items-center justify-center hover:bg-[#293527] cursor-pointer"
              >
                <ChevronLeft className="w-5 h-5" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => setIdx((prev) => (prev + 1) % mediaList.length)}
                aria-label="Próxima mídia"
                className="absolute right-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-[#293527]/80 text-white flex items-center justify-center hover:bg-[#293527] cursor-pointer"
              >
                <ChevronRight className="w-5 h-5" aria-hidden="true" />
              </button>
            </>
          )}

          {item.sold && (
            <div className="absolute inset-0 bg-[#293527]/55 flex items-center justify-center pointer-events-none">
              <span className="bg-[#991B1B] text-white font-bold text-base tracking-[0.16em] px-5 py-2 rounded-lg border-2 border-white -rotate-6">
                VENDIDO
              </span>
            </div>
          )}
        </div>

        {/* Right Contiguous Purchase Module */}
        <div className="md:col-span-6 p-6 sm:p-7 flex flex-col justify-between gap-6">
          <div>
            <div className="flex items-start justify-between gap-4 mb-3">
              <p className="text-xs font-medium text-[#666B62]">
                {CATEGORY_LABELS[item.category]} · {item.size}
              </p>
              <button
                type="button"
                onClick={onClose}
                aria-label="Fechar detalhes"
                className="p-1.5 rounded-lg text-[#666B62] hover:text-[#293527] hover:bg-[#F7F3EB] cursor-pointer -mt-1 -mr-1"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>

            <h2
              id="detail-modal-title"
              className="font-serif text-2xl sm:text-3xl font-bold text-[#293527] text-balance mb-3"
            >
              {item.title}
            </h2>

            <div className="text-2xl font-bold text-[#3B4A38] tabular-nums mb-4">{item.price}</div>

            {item.desc ? (
              <p className="text-sm text-[#666B62] leading-relaxed mb-5">{item.desc}</p>
            ) : (
              <p className="text-sm text-[#666B62] leading-relaxed mb-5">
                Peça única higienizada e selecionada pela curadoria Denise Jesus.
              </p>
            )}

            <div className="bg-[#F7F3EB] border border-[#E2D9C8] rounded-xl p-3.5 text-xs text-[#666B62] space-y-1">
              <p className="font-semibold text-[#293527]">
                Disponibilidade: {item.sold ? 'Peça já vendida' : 'Disponível para reserva'}
              </p>
              <p>Kit 4 Peças = Leve 1 de Brinde · Retirada em Madureira ou envio para todo Brasil.</p>
            </div>
          </div>

          {!item.sold && (
            <div className="space-y-2.5">
              <a
                href={waLink}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full inline-flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-[#25D366] text-white text-sm font-semibold hover:bg-[#1EBE5B] transition-colors"
              >
                <MessageCircle className="w-4 h-4" aria-hidden="true" />
                <span>Comprar no WhatsApp</span>
              </a>

              <button
                type="button"
                onClick={() => onToggleBag(item)}
                className={`w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl border text-sm font-semibold transition-colors cursor-pointer ${
                  inBag
                    ? 'bg-[#3B4A38] border-[#3B4A38] text-white'
                    : 'bg-[#FFFDF9] border-[#3B4A38] text-[#3B4A38] hover:bg-[#F7F3EB]'
                }`}
              >
                {inBag ? (
                  <>
                    <Check className="w-4 h-4" aria-hidden="true" />
                    <span>Na Sacola (Remover)</span>
                  </>
                ) : (
                  <>
                    <ShoppingBag className="w-4 h-4" aria-hidden="true" />
                    <span>Adicionar à Sacola (Kit 4+1)</span>
                  </>
                )}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
