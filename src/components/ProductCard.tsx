import React, { useEffect, useState } from 'react';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Image as ImageIcon,
  Layers,
  MessageCircle,
  Pencil,
  RotateCcw,
  Ruler,
  Scale,
  ShoppingBag,
  Trash2,
} from 'lucide-react';
import { CATEGORY_LABELS, Peca, STORE_INFO } from '../types';
import { MediaVideo } from './MediaVideo';
import {
  buildPecaWhatsAppMessage,
  buildWhatsAppLink,
  formatWeightDisplay,
  getPecaAvailability,
  hasMeasurements,
  shareImagesWithText,
  sumPartsPrice,
} from '../utils/media';
import { getPecaTotalMediaCount } from '../utils/pecaMediaStore';

interface ProductCardProps {
  item: Peca;
  isAdminMode: boolean;
  inBag: boolean;
  whatsappNumber?: string;
  storeName?: string;
  onToggleBag: (item: Peca) => void;
  onOpenDetail: (item: Peca) => void;
  onToggleSold: (item: Peca) => void;
  onTogglePartSold: (item: Peca, partId: string) => void;
  onEdit: (item: Peca) => void;
  onRequestDelete: (item: Peca) => void;
  onShareFeedback: (type: 'success' | 'error', text: string) => void;
}

export const ProductCard: React.FC<ProductCardProps> = ({
  item,
  isAdminMode,
  inBag,
  whatsappNumber = STORE_INFO.whatsappNumber,
  storeName,
  onToggleBag,
  onOpenDetail,
  onToggleSold,
  onTogglePartSold,
  onEdit,
  onRequestDelete,
  onShareFeedback,
}) => {
  const mediaList =
    item.media && item.media.length > 0
      ? item.media
      : [{ type: 'image' as const, src: STORE_INFO.defaultLogo }];
  const totalMediaCount = getPecaTotalMediaCount(item);
  const hasExtraMedia = Boolean(item.extraMediaCount && item.extraMediaCount > 0);

  const [slideIdx, setSlideIdx] = useState(0);
  const [imgBroken, setImgBroken] = useState<Record<number, boolean>>({});
  const [isSharingPhoto, setIsSharingPhoto] = useState(false);

  useEffect(() => {
    setImgBroken({});
    setSlideIdx(0);
  }, [item.id, item.media]);

  const safeIdx = slideIdx % mediaList.length;
  const currentMedia = mediaList[safeIdx];

  const firstPhotoIdx = mediaList.findIndex((m) => m.type === 'image');
  const firstVideoIdx = mediaList.findIndex((m) => m.type === 'video');

  const availability = getPecaAvailability(item);
  const remainingPartsSum = availability.isPartiallySold
    ? sumPartsPrice(availability.availableParts)
    : null;
  const currentMediaPart =
    currentMedia.partId && availability.isSet
      ? availability.parts.find((p) => p.id === currentMedia.partId)
      : undefined;
  const isCurrentMediaPartSold = Boolean(currentMediaPart?.sold);

  const waMessage = buildPecaWhatsAppMessage(item, { storeName });

  const waLink = buildWhatsAppLink(whatsappNumber, waMessage);

  const handleSharePhoto = async () => {
    if (isSharingPhoto) return;
    setIsSharingPhoto(true);
    try {
      const coverSrc =
        (currentMedia.type === 'image' ? currentMedia.src : undefined) ||
        mediaList.find((m) => m.type === 'image')?.src ||
        STORE_INFO.defaultLogo;
      const result = await shareImagesWithText([{ title: item.title, imageSrc: coverSrc }], waMessage);
      if (result === 'downloaded') {
        onShareFeedback(
          'success',
          'Foto salva no aparelho! Agora toque em Comprar para abrir o WhatsApp e anexar a imagem.',
        );
      } else if (result === 'unsupported') {
        onShareFeedback('error', 'Não foi possível carregar a foto desta peça para compartilhar.');
      }
    } finally {
      setIsSharingPhoto(false);
    }
  };

  return (
    <article
      className={`bg-linho-card border border-[#E2D9C8] rounded-2xl overflow-hidden flex flex-col transition-transform duration-200 hover:-translate-y-0.5 ${
        availability.isFullySold ? 'opacity-85' : ''
      }`}
    >
      {/* Media Box */}
      <div className="relative w-full aspect-[3/4] bg-[#EAE2D3] overflow-hidden group">
        {currentMedia.type === 'video' ? (
          <MediaVideo
            src={currentMedia.src}
            title={item.title}
            variant="card"
            onOpenDetail={() => onOpenDetail(item)}
          />
        ) : (
          <button
            type="button"
            onClick={() => onOpenDetail(item)}
            className="w-full h-full block text-left cursor-pointer focus-visible:outline-2 focus-visible:outline-oliva"
            aria-label={`Ver detalhes de ${item.title}`}
          >
            {!imgBroken[safeIdx] ? (
              <img
                src={currentMedia.src}
                alt={item.title}
                loading={currentMedia.src.startsWith('data:') ? 'eager' : 'lazy'}
                referrerPolicy="no-referrer"
                onError={() => setImgBroken((prev) => ({ ...prev, [safeIdx]: true }))}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center p-4 text-center bg-[#EAE2D3] text-oliva">
                <ShoppingBag className="w-8 h-8 mb-2 opacity-50" aria-hidden="true" />
                <span className="font-serif text-base font-semibold line-clamp-2">{item.title}</span>
              </div>
            )}
          </button>
        )}

        {item.badgeText && item.badgeText.trim().length > 0 && (
          <span className="absolute top-2.5 left-2.5 z-10 px-2.5 py-1 rounded-lg bg-oliva-escuro/90 text-[#F7E7C4] border border-dourado text-[11px] font-bold tracking-wide pointer-events-none">
            {item.badgeText}
          </span>
        )}

        {currentMedia.label && currentMedia.label.trim().length > 0 && (
          <span
            className={`absolute left-2.5 z-10 px-2 py-0.5 rounded-md bg-black/75 text-white text-[10px] font-semibold pointer-events-none ${
              availability.isSet && !availability.isFullySold ? 'bottom-9' : 'bottom-2.5'
            }`}
          >
            {currentMedia.label}
          </span>
        )}

        {availability.isSet && !availability.isFullySold && (
          <span className="absolute bottom-2.5 left-2.5 z-10 inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-linho-card/95 text-oliva-escuro border border-[#E2D9C8] text-[10px] font-bold pointer-events-none">
            <Layers className="w-3 h-3 text-oliva" aria-hidden="true" />
            <span>
              {availability.isPartiallySold
                ? `Conjunto · ${availability.availableParts.length}/${availability.parts.length} disp.`
                : `Conjunto · ${availability.parts.length} partes`}
            </span>
          </span>
        )}

        {totalMediaCount > 1 && (
          <>
            <span className="absolute top-2.5 right-2.5 z-10 px-2 py-0.5 rounded-md bg-black/65 text-white text-[10px] font-semibold tabular-nums pointer-events-none">
              {safeIdx + 1}/{totalMediaCount}
            </span>

            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                if (hasExtraMedia && mediaList.length <= 1) {
                  onOpenDetail(item);
                  return;
                }
                setSlideIdx((prev) => (prev - 1 + mediaList.length) % mediaList.length);
              }}
              aria-label="Mídia anterior"
              className="absolute left-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-oliva-escuro/80 text-white flex items-center justify-center hover:bg-oliva-escuro transition-colors cursor-pointer z-10"
            >
              <ChevronLeft className="w-4 h-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                if (hasExtraMedia && safeIdx + 1 >= mediaList.length) {
                  onOpenDetail(item);
                  return;
                }
                setSlideIdx((prev) => (prev + 1) % mediaList.length);
              }}
              aria-label="Próxima mídia"
              className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-oliva-escuro/80 text-white flex items-center justify-center hover:bg-oliva-escuro transition-colors cursor-pointer z-10"
            >
              <ChevronRight className="w-4 h-4" aria-hidden="true" />
            </button>

            {firstPhotoIdx !== -1 && firstVideoIdx !== -1 && (
              <div className="absolute bottom-2.5 right-2.5 flex items-center gap-1 bg-black/70 p-1 rounded-lg z-10">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setSlideIdx(firstPhotoIdx);
                  }}
                  className={`px-2 py-0.5 rounded text-[11px] font-semibold transition-colors cursor-pointer ${
                    currentMedia.type === 'image'
                      ? 'bg-white text-oliva-escuro'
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
                      ? 'bg-white text-oliva-escuro'
                      : 'text-white/85 hover:text-white'
                  }`}
                >
                  Vídeo
                </button>
              </div>
            )}
          </>
        )}

        {availability.isFullySold ? (
          <div className="absolute inset-0 bg-oliva-escuro/55 flex items-center justify-center pointer-events-none z-20">
            <span className="bg-[#991B1B] text-white font-bold text-sm tracking-[0.16em] px-4 py-1.5 rounded-lg border-2 border-white -rotate-6">
              VENDIDO
            </span>
          </div>
        ) : isCurrentMediaPartSold ? (
          <div className="absolute inset-x-3 top-1/2 -translate-y-1/2 flex items-center justify-center pointer-events-none z-20">
            <span className="bg-[#991B1B]/95 text-white font-bold text-[11px] tracking-[0.12em] px-3 py-1 rounded-lg border border-white/90 text-center shadow-sm">
              PARTE VENDIDA
            </span>
          </div>
        ) : null}
      </div>

      {/* Card Body */}
      <div className="p-3 sm:p-4 flex flex-col flex-1 justify-between gap-3">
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
            <h3 className="font-sans text-[15px] font-semibold text-oliva-escuro leading-snug line-clamp-2 hover:text-oliva transition-colors">
              {item.title}
            </h3>
          </button>
          {item.desc && (
            <p className="text-xs text-[#666B62] mt-1 line-clamp-2 leading-relaxed">{item.desc}</p>
          )}
          {(hasMeasurements(item.measurements) || formatWeightDisplay(item.measurements?.peso)) && (
            <div className="mt-1.5 flex flex-wrap items-center gap-1">
              {hasMeasurements(item.measurements) && (
                <p className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-linho border border-[#E2D9C8] text-[10px] font-semibold text-oliva">
                  <Ruler className="w-3 h-3 shrink-0" aria-hidden="true" />
                  <span>Medidas em cm</span>
                </p>
              )}
              {formatWeightDisplay(item.measurements?.peso) && (
                <p className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-linho border border-[#E2D9C8] text-[10px] font-semibold text-oliva tabular-nums">
                  <Scale className="w-3 h-3 shrink-0" aria-hidden="true" />
                  <span>{formatWeightDisplay(item.measurements?.peso)}</span>
                </p>
              )}
            </div>
          )}

          {/* Size Stock Summary (Traditional Clothing Store Mode) */}
          {availability.hasStockBySize && (
            <div className="mt-2 bg-linho border border-[#E2D9C8] rounded-xl p-2 space-y-1">
              <div className="flex items-center justify-between gap-1 text-[10px] font-bold text-oliva-escuro">
                <span>Tamanhos em estoque</span>
                <span className="tabular-nums text-oliva">
                  {availability.totalStockQty} {availability.totalStockQty === 1 ? 'un.' : 'unid.'}
                </span>
              </div>
              <div className="flex flex-wrap gap-1">
                {availability.stockBySize.map((s) => (
                  <span
                    key={s.size}
                    className={`inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-md text-[10px] font-semibold tabular-nums border ${
                      s.qty > 0
                        ? 'bg-white border-oliva/30 text-oliva-escuro'
                        : 'bg-[#EAE2D3]/60 border-[#E2D9C8] text-[#666B62] line-through'
                    }`}
                  >
                    <span>{s.size}</span>
                    {isAdminMode && <span className="opacity-75">({s.qty})</span>}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Set Parts Summary */}
          {availability.isSet && (
            <div className="mt-2.5 bg-linho border border-[#E2D9C8] rounded-xl p-2 space-y-1.5">
              {availability.parts.map((part) => (
                <div
                  key={part.id}
                  className="text-[11px] leading-tight space-y-1 pb-1.5 last:pb-0 border-b last:border-b-0 border-[#E2D9C8]/70"
                >
                  <div className="flex items-start justify-between gap-1.5">
                    <div className="min-w-0">
                      <span
                        className={`block truncate ${
                          part.sold ? 'line-through text-[#666B62]' : 'text-oliva-escuro font-medium'
                        }`}
                      >
                        {part.name}
                        {part.size ? ` (${part.size})` : ''}
                      </span>
                      {part.desc && (
                        <span className="block text-[10px] text-[#666B62] truncate">
                          {part.desc}
                        </span>
                      )}
                    </div>
                    <div className="shrink-0">
                      {part.sold ? (
                        <span className="text-[10px] font-bold uppercase text-[#991B1B]">
                          Vendido
                        </span>
                      ) : (
                        <span className="font-semibold text-oliva tabular-nums">
                          {part.price}
                        </span>
                      )}
                    </div>
                  </div>
                  {isAdminMode && (
                    <button
                      type="button"
                      onClick={() => onTogglePartSold(item, part.id)}
                      title={
                        part.sold
                          ? `Reativar "${part.name}"`
                          : `Marcar só "${part.name}" como vendido`
                      }
                      className={`w-full inline-flex items-center justify-center gap-1 px-2 py-1 rounded-md text-[10px] font-bold border cursor-pointer transition-colors ${
                        part.sold
                          ? 'bg-[#DCFCE7] text-[#166534] border-[#22C55E] hover:bg-[#BBF7D0]'
                          : 'bg-[#FEF3C7] text-[#92400E] border-[#F59E0B] hover:bg-[#FDE68A]'
                      }`}
                    >
                      {part.sold ? (
                        <>
                          <RotateCcw className="w-2.5 h-2.5 shrink-0" aria-hidden="true" />
                          <span>Reabrir parte</span>
                        </>
                      ) : (
                        <>
                          <Check className="w-2.5 h-2.5 shrink-0" aria-hidden="true" />
                          <span>Vendido nesta parte</span>
                        </>
                      )}
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="space-y-2.5">
          <div>
            {availability.isSet && !availability.isPartiallySold && (
              <p className="text-[10px] font-semibold uppercase tracking-wide text-[#666B62]">
                Conjunto completo
              </p>
            )}
            {availability.isPartiallySold && (
              <p className="text-[10px] font-semibold uppercase tracking-wide text-[#92400E]">
                Partes restantes ({availability.availableParts.length})
              </p>
            )}
            <div className="text-lg font-bold text-oliva tabular-nums">
              {remainingPartsSum || item.price}
            </div>
          </div>

          <div className="space-y-1.5">
            {availability.isFullySold ? (
              <span className="block w-full text-center py-2.5 px-3 rounded-xl bg-[#EAE2D3] text-[#666B62] text-xs font-semibold select-none">
                {availability.isSet ? 'Conjunto Vendido' : 'Peça Vendida'}
              </span>
            ) : (
              <>
                <div className="flex items-center gap-1.5">
                  <a
                    href={waLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex-1 min-w-0 inline-flex items-center justify-center gap-1.5 py-2.5 px-2 rounded-xl bg-[#25D366] text-white text-xs font-semibold hover:bg-[#1EBE5B] transition-colors whitespace-nowrap"
                  >
                    <MessageCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span className="truncate">
                      {availability.isSet && !availability.isPartiallySold ? 'Completo' : 'Comprar'}
                    </span>
                  </a>
                  <button
                    type="button"
                    onClick={() => onToggleBag(item)}
                    aria-label={inBag ? 'Remover da sacola' : 'Adicionar à sacola'}
                    title={inBag ? 'Na sacola (clique para remover)' : 'Adicionar ao Kit / Sacola'}
                    className={`inline-flex items-center justify-center w-9 h-9 sm:w-10 sm:h-10 rounded-xl border transition-colors shrink-0 cursor-pointer ${
                      inBag
                        ? 'bg-oliva border-oliva text-white'
                        : 'bg-linho border-[#E2D9C8] text-oliva hover:bg-[#EAE2D3]'
                    }`}
                  >
                    {inBag ? (
                      <Check className="w-4 h-4" aria-hidden="true" />
                    ) : (
                      <ShoppingBag className="w-4 h-4" aria-hidden="true" />
                    )}
                  </button>
                </div>

                <button
                  type="button"
                  onClick={handleSharePhoto}
                  disabled={isSharingPhoto}
                  aria-label={`Enviar foto de ${item.title}`}
                  className="w-full inline-flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-xl border border-[#E2D9C8] bg-linho text-oliva-escuro text-[11px] font-semibold hover:bg-[#EAE2D3] transition-colors cursor-pointer disabled:opacity-60"
                >
                  <ImageIcon className="w-3.5 h-3.5 text-oliva shrink-0" aria-hidden="true" />
                  <span>{isSharingPhoto ? 'Preparando...' : 'Enviar Foto'}</span>
                </button>

                {availability.isSet && (
                  <button
                    type="button"
                    onClick={() => onOpenDetail(item)}
                    className="w-full py-2 px-2.5 rounded-xl border border-oliva bg-linho-card text-oliva text-[11px] font-semibold hover:bg-[#EAE2D3] transition-colors cursor-pointer"
                  >
                    Escolher Partes Separadas
                  </button>
                )}
              </>
            )}
          </div>

          {isAdminMode && (
            <div className="pt-2.5 border-t border-dashed border-[#E2D9C8] space-y-1.5">
              <button
                type="button"
                onClick={() => onToggleSold(item)}
                className={`w-full inline-flex items-center justify-center gap-1 py-1.5 px-2 rounded-lg text-[11px] font-semibold border cursor-pointer transition-colors ${
                  availability.isFullySold
                    ? 'bg-[#DCFCE7] text-[#166534] border-[#22C55E] hover:bg-[#BBF7D0]'
                    : 'bg-[#FEF3C7] text-[#92400E] border-[#F59E0B] hover:bg-[#FDE68A]'
                }`}
              >
                {availability.isFullySold ? (
                  <>
                    <RotateCcw className="w-3 h-3" aria-hidden="true" />
                    <span>{availability.isSet ? 'Reabrir Conjunto' : 'Disponível'}</span>
                  </>
                ) : (
                  <>
                    <Check className="w-3 h-3" aria-hidden="true" />
                    <span>{availability.isSet ? 'Vender Todo Conjunto' : 'Vendido'}</span>
                  </>
                )}
              </button>
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => onEdit(item)}
                  aria-label={`Editar ${item.title}`}
                  className="inline-flex items-center justify-center gap-1 py-1.5 px-2 rounded-lg bg-linho text-oliva text-[11px] font-semibold border border-[#E2D9C8] hover:bg-[#EAE2D3] cursor-pointer"
                >
                  <Pencil className="w-3 h-3" aria-hidden="true" />
                  <span>Editar</span>
                </button>
                <button
                  type="button"
                  onClick={() => onRequestDelete(item)}
                  aria-label={`Excluir ${item.title}`}
                  className="inline-flex items-center justify-center gap-1 py-1.5 px-2 rounded-lg bg-[#FEE2E2] text-[#991B1B] text-[11px] font-semibold border border-[#FCA5A5] hover:bg-[#FECACA] cursor-pointer"
                >
                  <Trash2 className="w-3 h-3" aria-hidden="true" />
                  <span>Excluir</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </article>
  );
};
