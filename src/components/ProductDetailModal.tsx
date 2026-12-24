import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Image as ImageIcon,
  Info,
  Layers,
  Loader2,
  MessageCircle,
  Minus,
  Pencil,
  Plus,
  RotateCcw,
  Ruler,
  Scale,
  ShoppingBag,
  Truck,
  X,
} from 'lucide-react';
import { CATEGORY_LABELS, Peca, STORE_INFO } from '../types';
import { MediaVideo } from './MediaVideo';
import {
  buildPecaWhatsAppMessage,
  buildWhatsAppLink,
  formatPackageDimensionsLabel,
  formatWeightDisplay,
  getMeasurementEntries,
  getPecaAvailability,
  getPecaPackageDimensions,
  getPecaWeightKg,
  hasMeasurements,
  normalizeMeasurements,
  shareImagesWithText,
  sumPartsPrice,
} from '../utils/media';
import {
  calculateSuperFrete,
  formatBrlCurrency,
  formatCep,
  normalizeCepDigits,
  ShippingQuote,
} from '../utils/shipping';
import { fetchFullPecaMedia, getPecaTotalMediaCount } from '../utils/pecaMediaStore';

interface ProductDetailModalProps {
  item: Peca | null;
  isAdminMode: boolean;
  inBag: boolean;
  initialSelectedPartIds?: string[];
  whatsappNumber?: string;
  storeName?: string;
  productFallbackDesc?: string;
  availabilityNote?: string;
  showShippingCalculator?: boolean;
  isFlagship?: boolean;
  originCep?: string;
  proxyUrl?: string;
  onClose: () => void;
  onSaveBagSelection: (item: Peca, selectedPartIds?: string[]) => void;
  onRemoveFromBag: (pecaId: string) => void;
  onTogglePartSold: (item: Peca, partId: string) => void;
  onAdjustStockSize?: (item: Peca, sizeLabel: string, delta: number) => void;
  onEdit?: (item: Peca) => void;
  onShareFeedback: (type: 'success' | 'error', text: string) => void;
}

export const ProductDetailModal: React.FC<ProductDetailModalProps> = ({
  item,
  isAdminMode,
  inBag,
  initialSelectedPartIds,
  whatsappNumber = STORE_INFO.whatsappNumber,
  storeName,
  productFallbackDesc,
  availabilityNote,
  showShippingCalculator = true,
  isFlagship = true,
  originCep,
  proxyUrl,
  onClose,
  onSaveBagSelection,
  onRemoveFromBag,
  onTogglePartSold,
  onAdjustStockSize,
  onEdit,
  onShareFeedback,
}) => {
  const [idx, setIdx] = useState(0);
  const [buyMode, setBuyMode] = useState<'full' | 'parts'>('full');
  const [selectedPartIds, setSelectedPartIds] = useState<string[]>([]);
  const [selectedSize, setSelectedSize] = useState<string>('');
  const [isSharingPhoto, setIsSharingPhoto] = useState(false);
  const [imgBroken, setImgBroken] = useState<Record<number, boolean>>({});
  const [fullMedia, setFullMedia] = useState<Peca['media'] | null>(null);
  const [isLoadingGallery, setIsLoadingGallery] = useState(false);
  const [confirmedMeasures, setConfirmedMeasures] = useState(false);
  const [cepInput, setCepInput] = useState('');
  const [isCalcShipping, setIsCalcShipping] = useState(false);
  const [shippingQuotes, setShippingQuotes] = useState<ShippingQuote[]>([]);
  const [selectedQuoteId, setSelectedQuoteId] = useState<string | null>(null);
  const [shippingError, setShippingError] = useState<string | null>(null);
  const [quotedCep, setQuotedCep] = useState<string | null>(null);

  useEffect(() => {
    setIdx(0);
    setImgBroken({});
    setFullMedia(null);
    setIsLoadingGallery(false);
    setConfirmedMeasures(false);
    setShippingQuotes([]);
    setSelectedQuoteId(null);
    setShippingError(null);
    setQuotedCep(null);
    if (!item) return;

    let cancelled = false;
    if (item.extraMediaCount && item.extraMediaCount > 0) {
      setIsLoadingGallery(true);
      void fetchFullPecaMedia(item)
        .then((list) => {
          if (!cancelled) setFullMedia(list);
        })
        .catch(() => {
          if (!cancelled) setFullMedia(null);
        })
        .finally(() => {
          if (!cancelled) setIsLoadingGallery(false);
        });
    }
    const availability = getPecaAvailability(item);
    if (availability.isSet) {
      if (initialSelectedPartIds && initialSelectedPartIds.length > 0) {
        const validIds = initialSelectedPartIds.filter((id) =>
          availability.availableParts.some((p) => p.id === id),
        );
        if (validIds.length > 0 && validIds.length < availability.parts.length) {
          setBuyMode('parts');
          setSelectedPartIds(validIds);
          return;
        }
      }
      if (availability.isPartiallySold) {
        setBuyMode('parts');
        setSelectedPartIds(availability.availableParts.map((p) => p.id));
      } else {
        setBuyMode('full');
        setSelectedPartIds(availability.availableParts.map((p) => p.id));
      }
    } else {
      setBuyMode('full');
      setSelectedPartIds([]);
      setSelectedSize(
        availability.availableSizes.length > 0 ? availability.availableSizes[0].size : '',
      );
    }
    return () => {
      cancelled = true;
    };
  }, [item, initialSelectedPartIds]);

  const availability = useMemo(() => (item ? getPecaAvailability(item) : null), [item]);

  if (!item || !availability) return null;

  const baseMediaList =
    item.media && item.media.length > 0
      ? item.media
      : [{ type: 'image' as const, src: STORE_INFO.defaultLogo }];
  const mediaList = fullMedia && fullMedia.length > 0 ? fullMedia : baseMediaList;
  const displayTotalCount = Math.max(mediaList.length, getPecaTotalMediaCount(item));

  const safeIdx = idx % mediaList.length;
  const current = mediaList[safeIdx];

  const currentMediaPart =
    current.partId && availability.isSet
      ? availability.parts.find((p) => p.id === current.partId)
      : undefined;
  const isCurrentMediaPartSold = Boolean(currentMediaPart?.sold);

  const chosenParts = availability.availableParts.filter((p) => selectedPartIds.includes(p.id));
  const chosenPartsSum = sumPartsPrice(chosenParts);
  const remainingPartsSum = sumPartsPrice(availability.availableParts);

  const togglePartSelection = (partId: string) => {
    setSelectedPartIds((prev) => {
      const adding = !prev.includes(partId);
      if (adding) {
        const partMediaIdx = mediaList.findIndex((m) => m.partId === partId);
        if (partMediaIdx !== -1) {
          setIdx(partMediaIdx);
        }
      }
      return adding ? [...prev, partId] : prev.filter((id) => id !== partId);
    });
  };

  const canBuySelection =
    !availability.isFullySold &&
    (!availability.isSet || buyMode === 'full' || chosenParts.length > 0);

  const normMeasures = normalizeMeasurements(item.measurements);
  const measureEntries = getMeasurementEntries(normMeasures);
  const itemHasMeasures = hasMeasurements(normMeasures);
  const weightDisplay = formatWeightDisplay(normMeasures.peso);
  const isPartialSetSelected =
    availability.isSet && buyMode === 'parts' && chosenParts.length > 0 && chosenParts.length < availability.parts.length;
  const effectivePieceCount = isPartialSetSelected ? chosenParts.length : 1;
  const effectiveWeight = isPartialSetSelected
    ? { kg: Number((chosenParts.length * 0.35).toFixed(2)), isEstimated: true }
    : getPecaWeightKg(item, 1);
  const packageDims = isPartialSetSelected ? {} : getPecaPackageDimensions(item);
  const packageDimsLabel = formatPackageDimensionsLabel(packageDims);

  const selectedQuote = shippingQuotes.find((q) => q.id === selectedQuoteId) || null;
  const shippingSuffix =
    selectedQuote && quotedCep
      ? `\n\nFrete estimado (SuperFrete) para CEP ${formatCep(quotedCep)}: *${selectedQuote.company} - ${selectedQuote.name}* — ${formatBrlCurrency(selectedQuote.price)}${
          selectedQuote.deliveryTime
            ? ` (até ${selectedQuote.deliveryTime} dia${selectedQuote.deliveryTime === 1 ? '' : 's'} úteis)`
            : ''
        }`
      : '';

  const waMessage =
    buildPecaWhatsAppMessage(item, {
      mode: buyMode,
      chosenParts,
      selectedSize: availability.hasStockBySize ? selectedSize : undefined,
      storeName,
      confirmedMeasurements: confirmedMeasures,
    }) + shippingSuffix;

  const waLink = buildWhatsAppLink(whatsappNumber, waMessage);

  const handleCalculateItemShipping = async (e: React.FormEvent) => {
    e.preventDefault();
    setShippingError(null);
    const digits = normalizeCepDigits(cepInput);
    if (!/^\d{8}$/.test(digits)) {
      setShippingError('Digite um CEP válido com 8 números.');
      return;
    }

    setIsCalcShipping(true);
    setShippingQuotes([]);
    setSelectedQuoteId(null);
    setQuotedCep(digits);
    try {
      const result = await calculateSuperFrete({
        cepDestino: digits,
        pieceCount: effectivePieceCount,
        weightKg: effectiveWeight.kg,
        lengthCm: packageDims.length,
        widthCm: packageDims.width,
        heightCm: packageDims.height,
        originCep,
        proxyUrl,
        isFlagship,
      });
      if (!result.ok) {
        setShippingError(
          result.message || 'Não foi possível calcular o frete agora. Confirme pelo WhatsApp.',
        );
        return;
      }
      if (result.quotes.length === 0) {
        setShippingError(
          result.message || 'Nenhuma transportadora disponível para este CEP. Confirme no WhatsApp.',
        );
        return;
      }
      setShippingQuotes(result.quotes);
      setSelectedQuoteId(result.quotes[0].id);
    } finally {
      setIsCalcShipping(false);
    }
  };

  const handleSharePhoto = async () => {
    if (isSharingPhoto) return;
    setIsSharingPhoto(true);
    try {
      const selectedImages =
        availability.isSet && buyMode === 'parts' && chosenParts.length > 0
          ? chosenParts
              .map((part) => mediaList.find((m) => m.type === 'image' && m.partId === part.id))
              .filter((m): m is (typeof mediaList)[number] => Boolean(m))
          : [];

      const coverSrc =
        (current.type === 'image' ? current.src : undefined) ||
        mediaList.find((m) => m.type === 'image')?.src ||
        STORE_INFO.defaultLogo;

      const photosToShare =
        selectedImages.length > 0
          ? selectedImages.map((m, i) => ({
              title: m.label || `${item.title}-${i + 1}`,
              imageSrc: m.src,
            }))
          : [{ title: item.title, imageSrc: coverSrc }];

      const result = await shareImagesWithText(photosToShare, waMessage);
      if (result === 'downloaded') {
        onShareFeedback(
          'success',
          'Foto salva no aparelho! Agora toque em Comprar no WhatsApp acima e anexe a imagem.',
        );
      } else if (result === 'unsupported') {
        onShareFeedback('error', 'Não foi possível carregar a foto desta peça para compartilhar.');
      }
    } finally {
      setIsSharingPhoto(false);
    }
  };

  const handleBagAction = () => {
    if (!availability.isSet) {
      if (inBag) {
        onRemoveFromBag(item.id);
      } else {
        onSaveBagSelection(item);
      }
      return;
    }

    if (buyMode === 'full' && !availability.isPartiallySold) {
      onSaveBagSelection(item);
      return;
    }

    if (chosenParts.length > 0) {
      onSaveBagSelection(
        item,
        chosenParts.map((p) => p.id),
      );
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-[2px] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="detail-modal-title"
      onClick={onClose}
    >
      <div
        className="bg-linho-card border border-[#E2D9C8] rounded-2xl max-w-3xl w-full max-h-[90vh] overflow-y-auto grid grid-cols-1 md:grid-cols-12"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Left Gallery */}
        <div className="md:col-span-6 bg-[#EAE2D3] flex flex-col">
          <div className="relative aspect-[3/4] md:aspect-auto md:flex-1 md:min-h-[380px]">
            {current.type === 'video' ? (
              <MediaVideo src={current.src} title={item.title} variant="detail" />
            ) : !imgBroken[safeIdx] ? (
              <img
                src={current.src}
                alt={item.title}
                referrerPolicy="no-referrer"
                onError={() => setImgBroken((prev) => ({ ...prev, [safeIdx]: true }))}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center bg-[#EAE2D3] text-oliva">
                <ShoppingBag className="w-10 h-10 mb-2 opacity-50" aria-hidden="true" />
                <span className="font-serif text-lg font-semibold">{item.title}</span>
              </div>
            )}

            {item.badgeText && item.badgeText.trim().length > 0 && (
              <span className="absolute top-3 left-3 z-10 px-3 py-1 rounded-lg bg-oliva-escuro/90 text-[#F7E7C4] border border-dourado text-xs font-bold tracking-wide">
                {item.badgeText}
              </span>
            )}

            {current.label && current.label.trim().length > 0 && (
              <span className="absolute bottom-3 left-3 z-10 px-2.5 py-1 rounded-lg bg-black/75 text-white text-xs font-semibold">
                {current.label}
              </span>
            )}

            {(mediaList.length > 1 || isLoadingGallery) && (
              <span className="absolute top-3 right-3 z-10 px-2.5 py-1 rounded-lg bg-black/65 text-white text-xs font-semibold tabular-nums">
                {isLoadingGallery ? `${safeIdx + 1}/${displayTotalCount}...` : `${safeIdx + 1}/${mediaList.length}`}
              </span>
            )}

            {mediaList.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={() => setIdx((prev) => (prev - 1 + mediaList.length) % mediaList.length)}
                  aria-label="Mídia anterior"
                  className="absolute left-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-oliva-escuro/80 text-white flex items-center justify-center hover:bg-oliva-escuro cursor-pointer"
                >
                  <ChevronLeft className="w-5 h-5" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => setIdx((prev) => (prev + 1) % mediaList.length)}
                  aria-label="Próxima mídia"
                  className="absolute right-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-oliva-escuro/80 text-white flex items-center justify-center hover:bg-oliva-escuro cursor-pointer"
                >
                  <ChevronRight className="w-5 h-5" aria-hidden="true" />
                </button>
              </>
            )}

            {availability.isFullySold ? (
              <div className="absolute inset-0 bg-oliva-escuro/55 flex items-center justify-center pointer-events-none">
                <span className="bg-[#991B1B] text-white font-bold text-base tracking-[0.16em] px-5 py-2 rounded-lg border-2 border-white -rotate-6">
                  VENDIDO
                </span>
              </div>
            ) : isCurrentMediaPartSold ? (
              <div className="absolute inset-x-4 top-1/2 -translate-y-1/2 flex items-center justify-center pointer-events-none">
                <span className="bg-[#991B1B]/95 text-white font-bold text-xs tracking-[0.14em] px-4 py-1.5 rounded-lg border border-white shadow-sm">
                  PARTE VENDIDA
                </span>
              </div>
            ) : null}
          </div>

          {mediaList.length > 1 && (
            <div className="flex items-center gap-2 overflow-x-auto px-3 py-2.5 bg-[#DFD6C4]/80 border-t border-[#D3C7B2]">
              {mediaList.map((m, mIdx) => {
                const isActive = mIdx === safeIdx;
                return (
                  <button
                    key={`thumb-${mIdx}`}
                    type="button"
                    onClick={() => setIdx(mIdx)}
                    aria-label={`Ver mídia ${mIdx + 1}`}
                    className={`relative w-12 h-14 rounded-lg overflow-hidden shrink-0 border-2 cursor-pointer transition-all ${
                      isActive ? 'border-dourado ring-1 ring-oliva-escuro/30' : 'border-white/80 opacity-80 hover:opacity-100'
                    }`}
                  >
                    {m.type === 'video' ? (
                      <div className="w-full h-full bg-oliva-escuro text-white flex items-center justify-center text-[10px] font-bold">
                        Vídeo
                      </div>
                    ) : (
                      <img
                        src={m.src}
                        alt={`Miniatura ${mIdx + 1}`}
                        className="w-full h-full object-cover"
                      />
                    )}
                  </button>
                );
              })}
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
                className="p-1.5 rounded-lg text-[#666B62] hover:text-oliva-escuro hover:bg-linho cursor-pointer -mt-1 -mr-1"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>

            <h2
              id="detail-modal-title"
              className="font-serif text-2xl sm:text-3xl font-bold text-oliva-escuro text-balance mb-2"
            >
              {item.title}
            </h2>

            {isAdminMode && onEdit && (
              <div className="mb-3">
                <button
                  type="button"
                  onClick={() => onEdit(item)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-linho border border-oliva text-oliva text-xs font-semibold hover:bg-[#EAE2D3] transition-colors cursor-pointer"
                >
                  <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{availability.isSet ? 'Editar Conjunto / Textos' : 'Editar Peça / Textos'}</span>
                </button>
              </div>
            )}

            {!availability.isSet ? (
              <div className="text-2xl font-bold text-oliva tabular-nums mb-4">{item.price}</div>
            ) : (
              <div className="mb-4">
                <p className="text-xs font-semibold text-[#666B62]">
                  {availability.isPartiallySold
                    ? 'Valor das partes ainda disponíveis:'
                    : 'Valor do conjunto completo:'}
                </p>
                <div className="text-2xl font-bold text-oliva tabular-nums">
                  {buyMode === 'parts' && chosenPartsSum
                    ? chosenPartsSum
                    : remainingPartsSum || item.price}
                </div>
              </div>
            )}

            {item.desc ? (
              <p className="text-sm text-[#666B62] leading-relaxed mb-3">{item.desc}</p>
            ) : (
              <p className="text-sm text-[#666B62] leading-relaxed mb-3">
                {productFallbackDesc || 'Peça selecionada, higienizada e pronta para você.'}
              </p>
            )}

            {(weightDisplay || packageDimsLabel) && (
              <div className="flex flex-wrap items-center gap-2 mb-3">
                {weightDisplay && (
                  <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-linho border border-[#E2D9C8] text-xs font-semibold text-oliva-escuro tabular-nums">
                    <Scale className="w-3.5 h-3.5 text-oliva shrink-0" aria-hidden="true" />
                    <span>Peso aproximado: {weightDisplay}</span>
                  </div>
                )}
                {packageDimsLabel && (
                  <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-linho border border-[#E2D9C8] text-xs font-semibold text-oliva-escuro tabular-nums">
                    <Truck className="w-3.5 h-3.5 text-oliva shrink-0" aria-hidden="true" />
                    <span>Pacote: {packageDimsLabel}</span>
                  </div>
                )}
              </div>
            )}

            {/* Garment Measurements in cm */}
            {itemHasMeasures && (
              <div className="bg-linho border border-[#E2D9C8] rounded-xl p-3.5 mb-3 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-bold text-oliva-escuro flex items-center gap-1.5">
                    <Ruler className="w-3.5 h-3.5 text-oliva shrink-0" aria-hidden="true" />
                    <span>Medidas da Peça (em centímetros)</span>
                  </p>
                </div>
                {measureEntries.length > 0 && (
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    {measureEntries.map((entry) => (
                      <div
                        key={entry.label}
                        className="rounded-lg bg-white border border-[#E2D9C8] px-2.5 py-2 text-center"
                      >
                        <p className="text-[10px] font-semibold uppercase tracking-wide text-[#666B62] truncate">
                          {entry.label}
                        </p>
                        <p className="text-xs font-bold text-oliva-escuro tabular-nums mt-0.5">
                          {entry.value}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
                {normMeasures.nota && (
                  <p className="text-[11px] text-[#666B62] leading-snug pt-0.5">
                    <strong className="font-semibold text-oliva-escuro">Observação:</strong>{' '}
                    {normMeasures.nota}
                  </p>
                )}
              </div>
            )}

            {/* Respectful "Compre com consciência" Measuring Tape Guide */}
            <div className="bg-[#FAF6EC] border border-[#E5D3A8] rounded-xl p-3 mb-4 flex items-start gap-2.5">
              <Info className="w-4 h-4 text-[#9A6E1C] shrink-0 mt-0.5" aria-hidden="true" />
              <div className="text-[11px] text-[#5C4B2A] leading-relaxed space-y-0.5">
                <p className="font-bold text-[#4A3B1D]">Compre com consciência</p>
                <p>
                  Cada marca, fábrica e país tem uma modelagem própria — a numeração da etiqueta pode variar bastante (um M pode vestir G ou um 42 pode vestir 44). Recomendamos ter uma fita métrica em mãos e comparar com suas medidas ou com uma peça que você já veste bem.
                </p>
              </div>
            </div>

            {/* Size Stock Selector & Quick Admin Stepper */}
            {availability.hasStockBySize && (
              <div className="bg-linho border border-[#E2D9C8] rounded-xl p-3.5 mb-4 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-oliva-escuro">
                    {isAdminMode ? 'Estoque por tamanho (ajuste rápido)' : 'Escolha o seu tamanho:'}
                  </span>
                  <span className="text-[11px] font-semibold text-oliva tabular-nums">
                    {availability.totalStockQty} {availability.totalStockQty === 1 ? 'unidade' : 'unidades'}
                  </span>
                </div>

                <div className="flex flex-wrap gap-2">
                  {availability.stockBySize.map((entry) => {
                    const outOfStock = entry.qty <= 0;
                    const isSelected = selectedSize === entry.size && !outOfStock;
                    return (
                      <div key={entry.size} className="flex items-center gap-1">
                        <button
                          type="button"
                          disabled={outOfStock && !isAdminMode}
                          onClick={() => {
                            if (!outOfStock) setSelectedSize(entry.size);
                          }}
                          className={`px-3 py-1.5 rounded-lg border text-xs font-semibold tabular-nums transition-colors cursor-pointer disabled:cursor-not-allowed ${
                            outOfStock
                              ? 'bg-[#EAE2D3]/60 border-[#E2D9C8] text-[#666B62] line-through opacity-75'
                              : isSelected
                                ? 'bg-oliva border-oliva text-white'
                                : 'bg-white border-[#E2D9C8] text-oliva-escuro hover:border-oliva'
                          }`}
                        >
                          {entry.size}
                          <span className="ml-1 text-[10px] opacity-80">
                            ({entry.qty})
                          </span>
                        </button>
                        {isAdminMode && onAdjustStockSize && (
                          <div className="flex items-center gap-0.5">
                            <button
                              type="button"
                              onClick={() => onAdjustStockSize(item, entry.size, -1)}
                              disabled={entry.qty <= 0}
                              aria-label={`Diminuir 1 unidade do tamanho ${entry.size}`}
                              className="w-6 h-6 rounded-md bg-white border border-[#E2D9C8] text-oliva-escuro flex items-center justify-center hover:bg-[#FEE2E2] disabled:opacity-40 cursor-pointer"
                            >
                              <Minus className="w-3 h-3" aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              onClick={() => onAdjustStockSize(item, entry.size, 1)}
                              aria-label={`Adicionar 1 unidade do tamanho ${entry.size}`}
                              className="w-6 h-6 rounded-md bg-white border border-[#E2D9C8] text-oliva-escuro flex items-center justify-center hover:bg-[#DCFCE7] cursor-pointer"
                            >
                              <Plus className="w-3 h-3" aria-hidden="true" />
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Set Purchase Selector: Completo vs Partes Separadas */}
            {availability.isSet && (
              <div className="bg-linho border border-[#E2D9C8] rounded-xl p-3.5 mb-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-oliva-escuro flex items-center gap-1.5">
                    <Layers className="w-3.5 h-3.5 text-oliva" aria-hidden="true" />
                    <span>Como deseja comprar?</span>
                  </span>
                  <span className="text-[11px] font-semibold text-[#666B62] tabular-nums">
                    {availability.availableParts.length}/{availability.parts.length} disponíveis
                  </span>
                </div>

                {isAdminMode && (
                  <p className="text-[11px] font-medium text-[#92400E] bg-[#FEF3C7] border border-[#F59E0B] rounded-lg px-2.5 py-1.5 leading-snug">
                    Modo loja: toque em <strong>Marcar Vendido</strong> só nas partes que já saíram
                    (parte de cima, debaixo, acessórios, etc.).
                  </p>
                )}

                {!availability.isFullySold && !availability.isPartiallySold && (
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setBuyMode('full');
                        setSelectedPartIds(availability.availableParts.map((p) => p.id));
                      }}
                      className={`py-2 px-2.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                        buyMode === 'full'
                          ? 'bg-oliva border-oliva text-white'
                          : 'bg-white border-[#E2D9C8] text-oliva-escuro hover:bg-[#EAE2D3]'
                      }`}
                    >
                      Conjunto Completo
                    </button>
                    <button
                      type="button"
                      onClick={() => setBuyMode('parts')}
                      className={`py-2 px-2.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                        buyMode === 'parts'
                          ? 'bg-oliva border-oliva text-white'
                          : 'bg-white border-[#E2D9C8] text-oliva-escuro hover:bg-[#EAE2D3]'
                      }`}
                    >
                      Escolher Partes
                    </button>
                  </div>
                )}

                <div className="space-y-2">
                  {availability.parts.map((part) => {
                    const isChecked =
                      !part.sold &&
                      (buyMode === 'full' ? true : selectedPartIds.includes(part.id));

                    return (
                      <div
                        key={part.id}
                        className={`flex items-center justify-between gap-2 p-2.5 rounded-lg border transition-colors ${
                          part.sold
                            ? 'bg-[#EAE2D3]/60 border-[#E2D9C8] opacity-75'
                            : isChecked
                              ? 'bg-white border-oliva'
                              : 'bg-white/75 border-[#E2D9C8]'
                        }`}
                      >
                        <button
                          type="button"
                          disabled={part.sold || (buyMode === 'full' && !availability.isPartiallySold)}
                          onClick={() => togglePartSelection(part.id)}
                          className="flex-1 flex items-center gap-2.5 text-left min-w-0 cursor-pointer disabled:cursor-default"
                        >
                          <span
                            className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 ${
                              part.sold
                                ? 'bg-[#E2D9C8] border-[#C7BDA9]'
                                : isChecked
                                  ? 'bg-oliva border-oliva text-white'
                                  : 'bg-white border-oliva'
                            }`}
                          >
                            {isChecked && <Check className="w-3 h-3" aria-hidden="true" />}
                          </span>
                          <div className="min-w-0">
                            <p
                              className={`text-xs font-semibold truncate ${
                                part.sold ? 'line-through text-[#666B62]' : 'text-oliva-escuro'
                              }`}
                            >
                              {part.name}
                            </p>
                            {(part.size || part.desc) && (
                              <p className="text-[11px] text-[#666B62] leading-snug">
                                {part.size ? `Tam. ${part.size}` : ''}
                                {part.size && part.desc ? ' · ' : ''}
                                {part.desc || ''}
                              </p>
                            )}
                          </div>
                        </button>

                        <div className="flex items-center gap-2 shrink-0">
                          {part.sold ? (
                            <span className="px-2 py-0.5 rounded bg-[#FEE2E2] text-[#991B1B] text-[10px] font-bold uppercase">
                              Vendido
                            </span>
                          ) : (
                            <span className="text-xs font-bold text-oliva tabular-nums">
                              {part.price}
                            </span>
                          )}

                          {isAdminMode && (
                            <button
                              type="button"
                              onClick={() => onTogglePartSold(item, part.id)}
                              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[10px] font-bold border cursor-pointer ${
                                part.sold
                                  ? 'bg-[#DCFCE7] text-[#166534] border-[#22C55E]'
                                  : 'bg-[#FEF3C7] text-[#92400E] border-[#F59E0B]'
                              }`}
                            >
                              {part.sold ? (
                                <>
                                  <RotateCcw className="w-2.5 h-2.5" aria-hidden="true" />
                                  <span>Reabrir</span>
                                </>
                              ) : (
                                <>
                                  <Check className="w-2.5 h-2.5" aria-hidden="true" />
                                  <span>Marcar Vendido</span>
                                </>
                              )}
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>

                {buyMode === 'parts' && !availability.isFullySold && (
                  <p className="text-[11px] text-oliva font-medium">
                    {chosenParts.length === 0
                      ? 'Toque nas partes acima que deseja levar.'
                      : `${chosenParts.length} ${
                          chosenParts.length === 1 ? 'parte selecionada' : 'partes selecionadas'
                        }${chosenPartsSum ? ` · Total: ${chosenPartsSum}` : ''}`}
                  </p>
                )}
              </div>
            )}

            <div className="bg-linho border border-[#E2D9C8] rounded-xl p-3.5 text-xs text-[#666B62] space-y-1">
              <p className="font-semibold text-oliva-escuro">
                Disponibilidade:{' '}
                {availability.isFullySold
                  ? 'Peça já vendida'
                  : availability.isPartiallySold
                    ? 'Partes restantes disponíveis'
                    : 'Disponível para reserva'}
              </p>
              <p>
                {availabilityNote ||
                  'Kit 4 Peças = Leve 1 de Brinde · Retirada em Madureira ou envio para todo Brasil.'}
              </p>
            </div>

            {showShippingCalculator && !availability.isFullySold && (
              <div className="mt-3 bg-white border border-dourado rounded-xl p-3.5 space-y-2">
                <p className="text-xs font-bold text-oliva-escuro flex items-center gap-1.5">
                  <Truck className="w-3.5 h-3.5 text-oliva shrink-0" aria-hidden="true" />
                  <span>Calcular frete (SuperFrete)</span>
                </p>
                <p className="text-[11px] text-[#666B62]">
                  {!effectiveWeight.isEstimated && weightDisplay
                    ? `Calculando com peso ${weightDisplay}${packageDimsLabel ? ` · pacote ${packageDimsLabel}` : ''}${originCep ? ` saindo de ${formatCep(originCep)}` : ''}.`
                    : `Simulação estimada (${Math.round(effectiveWeight.kg * 1000)} g)${packageDimsLabel ? ` · pacote ${packageDimsLabel}` : ''}${originCep ? ` saindo de ${formatCep(originCep)}` : ''}.`}
                </p>
                <form onSubmit={(e) => void handleCalculateItemShipping(e)} className="flex gap-2">
                  <input
                    type="text"
                    inputMode="numeric"
                    value={cepInput}
                    onChange={(e) => setCepInput(formatCep(e.target.value))}
                    placeholder="00000-000"
                    maxLength={9}
                    aria-label="Digite seu CEP para calcular o frete deste item"
                    className="flex-1 min-w-0 px-3 py-2 rounded-lg border border-[#D8CEBB] bg-linho text-xs text-texto focus:outline-none focus:border-oliva"
                  />
                  <button
                    type="submit"
                    disabled={isCalcShipping}
                    className="px-3.5 py-2 rounded-lg bg-oliva text-white text-xs font-bold hover:bg-oliva-escuro transition-colors disabled:opacity-60 cursor-pointer shrink-0 inline-flex items-center gap-1.5"
                  >
                    {isCalcShipping ? (
                      <>
                        <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                        <span>Buscando</span>
                      </>
                    ) : (
                      <span>Calcular</span>
                    )}
                  </button>
                </form>

                {shippingError && (
                  <p className="text-[11px] text-[#92400E] bg-[#FEF3C7] border border-[#FCD34D] rounded-lg px-2.5 py-2 leading-relaxed">
                    {shippingError}
                  </p>
                )}

                {shippingQuotes.length > 0 && (
                  <div className="space-y-1.5">
                    {shippingQuotes.map((quote) => {
                      const isSelected = quote.id === selectedQuoteId;
                      return (
                        <button
                          key={quote.id}
                          type="button"
                          onClick={() => setSelectedQuoteId(quote.id)}
                          className={`w-full text-left px-3 py-2 rounded-lg border text-xs flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                            isSelected
                              ? 'bg-linho border-2 border-oliva text-oliva-escuro font-semibold'
                              : 'bg-linho/50 border-[#E2D9C8] text-[#5E635A] hover:border-oliva/50'
                          }`}
                        >
                          <div className="min-w-0">
                            <p className="truncate font-semibold text-oliva-escuro">
                              {quote.company} · {quote.name}
                            </p>
                            {quote.deliveryTime && (
                              <p className="text-[11px] text-[#666B62]">
                                Até {quote.deliveryTime}{' '}
                                {quote.deliveryTime === 1 ? 'dia útil' : 'dias úteis'}
                              </p>
                            )}
                          </div>
                          <span className="font-bold text-oliva tabular-nums shrink-0">
                            {formatBrlCurrency(quote.price)}
                          </span>
                        </button>
                      );
                    })}
                    <p className="text-[10px] text-[#666B62]">
                      O frete escolhido vai junto na mensagem do WhatsApp.
                    </p>
                  </div>
                )}
              </div>
            )}
          </div>

          {!availability.isFullySold && (
            <div className="space-y-2.5">
              {canBuySelection ? (
                <>
                  {itemHasMeasures && (
                    <label className="flex items-start gap-2.5 p-2.5 rounded-xl bg-linho border border-[#E2D9C8] cursor-pointer hover:border-oliva transition-colors">
                      <input
                        type="checkbox"
                        checked={confirmedMeasures}
                        onChange={(e) => setConfirmedMeasures(e.target.checked)}
                        className="mt-0.5 w-4 h-4 rounded accent-[#4F5841] cursor-pointer shrink-0"
                      />
                      <span className="text-[11px] leading-snug text-oliva-escuro">
                        <strong className="font-semibold block">
                          Conferi as medidas em cm antes de reservar
                        </strong>
                        {!confirmedMeasures && (
                          <span className="text-[#666B62]">
                            Opcional: marque para registrar essa confirmação na mensagem do WhatsApp.
                          </span>
                        )}
                      </span>
                    </label>
                  )}
                  <a
                    href={waLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full inline-flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-[#25D366] text-white text-sm font-semibold hover:bg-[#1EBE5B] transition-colors"
                  >
                    <MessageCircle className="w-4 h-4" aria-hidden="true" />
                    <span>
                      {availability.isSet
                        ? buyMode === 'full' && !availability.isPartiallySold
                          ? 'Comprar Conjunto Completo no WhatsApp'
                          : `Comprar ${chosenParts.length} ${
                              chosenParts.length === 1 ? 'Parte' : 'Partes'
                            } no WhatsApp`
                        : 'Comprar no WhatsApp (com Link da Foto)'}
                    </span>
                  </a>

                  <button
                    type="button"
                    disabled={isSharingPhoto}
                    onClick={handleSharePhoto}
                    className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl border border-[#E2D9C8] bg-linho text-oliva-escuro text-xs font-semibold hover:bg-[#EAE2D3] transition-colors cursor-pointer disabled:opacity-60"
                  >
                    <ImageIcon className="w-4 h-4 text-oliva" aria-hidden="true" />
                    <span>
                      {isSharingPhoto
                        ? 'Preparando imagem...'
                        : 'Enviar Foto Anexada no WhatsApp (Celular)'}
                    </span>
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  disabled
                  className="w-full py-3 px-4 rounded-xl bg-[#EAE2D3] text-[#666B62] text-sm font-semibold cursor-not-allowed"
                >
                  Selecione pelo menos 1 parte acima
                </button>
              )}

              <button
                type="button"
                disabled={!canBuySelection}
                onClick={handleBagAction}
                className={`w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl border text-sm font-semibold transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
                  inBag && !availability.isSet
                    ? 'bg-oliva border-oliva text-white'
                    : 'bg-linho-card border-oliva text-oliva hover:bg-linho'
                }`}
              >
                {inBag && !availability.isSet ? (
                  <>
                    <Check className="w-4 h-4" aria-hidden="true" />
                    <span>Na Sacola (Remover)</span>
                  </>
                ) : (
                  <>
                    <ShoppingBag className="w-4 h-4" aria-hidden="true" />
                    <span>
                      {availability.isSet
                        ? inBag
                          ? 'Atualizar Partes na Sacola'
                          : buyMode === 'full' && !availability.isPartiallySold
                            ? 'Adicionar Conjunto Completo à Sacola'
                            : 'Adicionar Partes Escolhidas à Sacola'
                        : 'Adicionar à Sacola (Kit 4+1)'}
                    </span>
                  </>
                )}
              </button>

              {inBag && availability.isSet && (
                <button
                  type="button"
                  onClick={() => onRemoveFromBag(item.id)}
                  className="w-full py-1.5 text-xs font-semibold text-[#991B1B] hover:underline cursor-pointer"
                >
                  Remover conjunto da sacola
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
