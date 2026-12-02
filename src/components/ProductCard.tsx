import React, { useState } from 'react';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  MessageCircle,
  Pencil,
  RotateCcw,
  ShoppingBag,
  Trash2,
} from 'lucide-react';
import { CATEGORY_LABELS, Peca, STORE_INFO } from '../types';
import { buildWhatsAppLink } from '../utils/media';

interface ProductCardProps {
  item: Peca;
  isAdminMode: boolean;
  inBag: boolean;
  onToggleBag: (item: Peca) => void;
  onOpenDetail: (item: Peca) => void;
  onToggleSold: (item: Peca) => void;
  onEdit: (item: Peca) => void;
  onRequestDelete: (item: Peca) => void;
}

export const ProductCard: React.FC<ProductCardProps> = ({
  item,
  isAdminMode,
  inBag,
  onToggleBag,
  onOpenDetail,
  onToggleSold,
  onEdit,
  onRequestDelete,
}) => {
  const mediaList =
    item.media && item.media.length > 0
      ? item.media
      : [{ type: 'image' as const, src: STORE_INFO.defaultLogo }];

  const [slideIdx, setSlideIdx] = useState(0);
  const [imgBroken, setImgBroken] = useState<Record<number, boolean>>({});

  const safeIdx = slideIdx % mediaList.length;
  const currentMedia = mediaList[safeIdx];

  const firstPhotoIdx = mediaList.findIndex((m) => m.type === 'image');
  const firstVideoIdx = mediaList.findIndex((m) => m.type === 'video');

  const waLink = buildWhatsAppLink(
    STORE_INFO.whatsappNumber,
    `Olá Denise! Tenho interesse na peça: *${item.title}* (${item.size}) - ${item.price}. Ainda está disponível?`,
  );

  return (
    <article
      className={`bg-[#FFFDF9] border border-[#E2D9C8] rounded-2xl overflow-hidden flex flex-col transition-transform duration-200 hover:-translate-y-0.5 ${
        item.sold ? 'opacity-85' : ''
      }`}
    >
      {/* Media Box */}
      <div className="relative w-full aspect-[3/4] bg-[#EAE2D3] overflow-hidden group">
        <button
          type="button"
          onClick={() => onOpenDetail(item)}
          className="w-full h-full block text-left cursor-pointer focus-visible:outline-2 focus-visible:outline-[#3B4A38]"
          aria-label={`Ver detalhes de ${item.title}`}
        >
          {currentMedia.type === 'video' ? (
            <video
              src={currentMedia.src}
              controls
              playsInline
              preload="metadata"
              onClick={(e) => e.stopPropagation()}
              className="w-full h-full object-cover"
            />
          ) : !imgBroken[safeIdx] ? (
            <img
              src={currentMedia.src}
              alt={item.title}
              loading="lazy"
              referrerPolicy="no-referrer"
              onError={() => setImgBroken((prev) => ({ ...prev, [safeIdx]: true }))}
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center p-4 text-center bg-[#EAE2D3] text-[#3B4A38]">
              <ShoppingBag className="w-8 h-8 mb-2 opacity-50" aria-hidden="true" />
              <span className="font-serif text-base font-semibold line-clamp-2">{item.title}</span>
            </div>
          )}
        </button>

        {item.badgeText && item.badgeText.trim().length > 0 && (
          <span className="absolute top-2.5 left-2.5 z-10 px-2.5 py-1 rounded-lg bg-[#293527]/90 text-[#F7E7C4] border border-[#C5A059] text-[11px] font-bold tracking-wide pointer-events-none">
            {item.badgeText}
          </span>
        )}

        {mediaList.length > 1 && (
          <>
            <span className="absolute top-2.5 right-2.5 z-10 px-2 py-0.5 rounded-md bg-black/65 text-white text-[10px] font-semibold tabular-nums pointer-events-none">
              {safeIdx + 1}/{mediaList.length}
            </span>

            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setSlideIdx((prev) => (prev - 1 + mediaList.length) % mediaList.length);
              }}
              aria-label="Mídia anterior"
              className="absolute left-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-[#293527]/80 text-white flex items-center justify-center hover:bg-[#293527] transition-colors cursor-pointer z-10"
            >
              <ChevronLeft className="w-4 h-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setSlideIdx((prev) => (prev + 1) % mediaList.length);
              }}
              aria-label="Próxima mídia"
              className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-[#293527]/80 text-white flex items-center justify-center hover:bg-[#293527] transition-colors cursor-pointer z-10"
            >
              <ChevronRight className="w-4 h-4" aria-hidden="true" />
            </button>

            {firstPhotoIdx !== -1 && firstVideoIdx !== -1 && (
              <div className="absolute bottom-2.5 left-1/2 -translate-x-1/2 flex items-center gap-1 bg-black/70 p-1 rounded-lg z-10">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setSlideIdx(firstPhotoIdx);
                  }}
                  className={`px-2 py-0.5 rounded text-[11px] font-semibold transition-colors cursor-pointer ${
                    currentMedia.type === 'image'
                      ? 'bg-white text-[#293527]'
                      : 'text-white/85 hover:text-white'
                  }`}
                >
                  Foto
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setSlideIdx(firstVideoIdx);
                  }}
                  className={`px-2 py-0.5 rounded text-[11px] font-semibold transition-colors cursor-pointer ${
                    currentMedia.type === 'video'
                      ? 'bg-white text-[#293527]'
                      : 'text-white/85 hover:text-white'
                  }`}
                >
                  Vídeo
                </button>
              </div>
            )}
          </>
        )}

        {item.sold && (
          <div className="absolute inset-0 bg-[#293527]/55 flex items-center justify-center pointer-events-none z-20">
            <span className="bg-[#991B1B] text-white font-bold text-sm tracking-[0.16em] px-4 py-1.5 rounded-lg border-2 border-white -rotate-6">
              VENDIDO
            </span>
          </div>
        )}
      </div>

      {/* Card Body */}
      <div className="p-3.5 sm:p-4 flex flex-col flex-1 justify-between gap-3">
        <div>
          <p className="text-xs text-[#666B62] truncate mb-1">
            <span>{item.size}</span>
            <span aria-hidden="true"> · </span>
            <span>{CATEGORY_LABELS[item.category]}</span>
          </p>
          <button
            type="button"
            onClick={() => onOpenDetail(item)}
            className="text-left w-full cursor-pointer"
          >
            <h3 className="font-sans text-[15px] font-semibold text-[#293527] leading-snug line-clamp-2 hover:text-[#3B4A38] transition-colors">
              {item.title}
            </h3>
          </button>
          {item.desc && (
            <p className="text-xs text-[#666B62] mt-1 line-clamp-2 leading-relaxed">{item.desc}</p>
          )}
        </div>

        <div className="space-y-2.5">
          <div className="text-lg font-bold text-[#3B4A38] tabular-nums">{item.price}</div>

          <div className="flex items-center gap-2">
            {item.sold ? (
              <span className="flex-1 text-center py-2.5 px-3 rounded-xl bg-[#EAE2D3] text-[#666B62] text-xs font-semibold select-none">
                Peça Vendida
              </span>
            ) : (
              <>
                <a
                  href={waLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-[#25D366] text-white text-xs font-semibold hover:bg-[#1EBE5B] transition-colors whitespace-nowrap"
                >
                  <MessageCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>Comprar</span>
                </a>
                <button
                  type="button"
                  onClick={() => onToggleBag(item)}
                  aria-label={inBag ? 'Remover da sacola' : 'Adicionar à sacola'}
                  title={inBag ? 'Na sacola (clique para remover)' : 'Adicionar ao Kit / Sacola'}
                  className={`inline-flex items-center justify-center w-10 h-10 rounded-xl border transition-colors shrink-0 cursor-pointer ${
                    inBag
                      ? 'bg-[#3B4A38] border-[#3B4A38] text-white'
                      : 'bg-[#F7F3EB] border-[#E2D9C8] text-[#3B4A38] hover:bg-[#EAE2D3]'
                  }`}
                >
                  {inBag ? (
                    <Check className="w-4 h-4" aria-hidden="true" />
                  ) : (
                    <ShoppingBag className="w-4 h-4" aria-hidden="true" />
                  )}
                </button>
              </>
            )}
          </div>

          {isAdminMode && (
            <div className="pt-2.5 border-t border-dashed border-[#E2D9C8] flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => onToggleSold(item)}
                className={`flex-1 inline-flex items-center justify-center gap-1 py-1.5 px-2 rounded-lg text-[11px] font-semibold border cursor-pointer transition-colors ${
                  item.sold
                    ? 'bg-[#DCFCE7] text-[#166534] border-[#22C55E] hover:bg-[#BBF7D0]'
                    : 'bg-[#FEF3C7] text-[#92400E] border-[#F59E0B] hover:bg-[#FDE68A]'
                }`}
              >
                {item.sold ? (
                  <>
                    <RotateCcw className="w-3 h-3" aria-hidden="true" />
                    <span>Disponível</span>
                  </>
                ) : (
                  <>
                    <Check className="w-3 h-3" aria-hidden="true" />
                    <span>Vendido</span>
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={() => onEdit(item)}
                aria-label={`Editar ${item.title}`}
                className="inline-flex items-center justify-center p-1.5 rounded-lg bg-[#F7F3EB] text-[#3B4A38] border border-[#E2D9C8] hover:bg-[#EAE2D3] cursor-pointer"
              >
                <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => onRequestDelete(item)}
                aria-label={`Excluir ${item.title}`}
                className="inline-flex items-center justify-center p-1.5 rounded-lg bg-[#FEE2E2] text-[#991B1B] border border-[#FCA5A5] hover:bg-[#FECACA] cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
          )}
        </div>
      </div>
    </article>
  );
};
