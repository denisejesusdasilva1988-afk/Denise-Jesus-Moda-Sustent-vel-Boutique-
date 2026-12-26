import React, { useEffect, useState } from 'react';
import {
  Gift,
  Image as ImageIcon,
  Loader2,
  MessageCircle,
  Trash2,
  Truck,
  X,
} from 'lucide-react';
import { Peca, PecaPart, STORE_INFO } from '../types';
import {
  buildPecaShareUrl,
  buildWhatsAppLink,
  combineBagPackageDimensions,
  formatKgLabel,
  formatPackageDimensionsLabel,
  formatWeightDisplay,
  PackageDimensions,
  shareImagesWithText,
} from '../utils/media';
import {
  calculateSuperFrete,
  formatBrlCurrency,
  formatCep,
  normalizeCepDigits,
  ShippingQuote,
} from '../utils/shipping';

export interface ResolvedBagItem {
  peca: Peca;
  isSet: boolean;
  isFullSet: boolean;
  selectedParts: PecaPart[];
  displaySize: string;
  displayPrice: string;
  pieceCount: number;
  weightKg: number;
  packageDims?: PackageDimensions;
}

interface BagDrawerProps {
  isOpen: boolean;
  items: ResolvedBagItem[];
  whatsappNumber?: string;
  storeName?: string;
  showShippingCalculator?: boolean;
  isFlagship?: boolean;
  originCep?: string;
  proxyUrl?: string;
  onClose: () => void;
  onRemoveItem: (pecaId: string) => void;
  onClearBag: () => void;
  onShareFeedback: (type: 'success' | 'error', text: string) => void;
}

export const BagDrawer: React.FC<BagDrawerProps> = ({
  isOpen,
  items,
  whatsappNumber = STORE_INFO.whatsappNumber,
  storeName,
  showShippingCalculator = true,
  isFlagship = true,
  originCep,
  proxyUrl,
  onClose,
  onRemoveItem,
  onClearBag,
  onShareFeedback,
}) => {
  const [isSharingPhotos, setIsSharingPhotos] = useState(false);
  const [cepInput, setCepInput] = useState('');
  const [weightInput, setWeightInput] = useState('0,35');
  const [lengthInput, setLengthInput] = useState('25');
  const [widthInput, setWidthInput] = useState('20');
  const [heightInput, setHeightInput] = useState('5');
  const [userEditedPkg, setUserEditedPkg] = useState(false);
  const [isCalcShipping, setIsCalcShipping] = useState(false);
  const [shippingQuotes, setShippingQuotes] = useState<ShippingQuote[]>([]);
  const [selectedQuoteId, setSelectedQuoteId] = useState<string | null>(null);
  const [shippingError, setShippingError] = useState<string | null>(null);
  const [quotedCep, setQuotedCep] = useState<string | null>(null);

  const totalPieces = items.reduce((acc, entry) => acc + entry.pieceCount, 0);
  const totalWeightKg = Number(
    items.reduce((acc, entry) => acc + entry.weightKg, 0).toFixed(2),
  );
  const bagPackageDims = combineBagPackageDimensions(items);

  useEffect(() => {
    if (!isOpen || userEditedPkg) return;
    if (totalPieces > 0) {
      setWeightInput(String(totalWeightKg).replace('.', ','));
      if (bagPackageDims.length) setLengthInput(String(bagPackageDims.length));
      if (bagPackageDims.width) setWidthInput(String(bagPackageDims.width));
      if (bagPackageDims.height) setHeightInput(String(bagPackageDims.height));
    }
  }, [isOpen, totalPieces, totalWeightKg, bagPackageDims.length, bagPackageDims.width, bagPackageDims.height, userEditedPkg]);

  if (!isOpen) return null;

  const parseBrNum = (raw: string): number | undefined => {
    const cleaned = raw.trim().replace(',', '.');
    if (!cleaned) return undefined;
    const n = Number.parseFloat(cleaned);
    return Number.isFinite(n) && n > 0 ? n : undefined;
  };
  const effectiveWeightKg = parseBrNum(weightInput) ?? (totalPieces > 0 ? totalWeightKg : 0.35);
  const effectiveLengthCm = parseBrNum(lengthInput) ?? bagPackageDims.length;
  const effectiveWidthCm = parseBrNum(widthInput) ?? bagPackageDims.width;
  const effectiveHeightCm = parseBrNum(heightInput) ?? bagPackageDims.height;
  const bagDimsLabel = formatPackageDimensionsLabel({
    length: effectiveLengthCm,
    width: effectiveWidthCm,
    height: effectiveHeightCm,
  });
  const remainingForGift = Math.max(0, 4 - totalPieces);
  const giftEarned = totalPieces >= 4;

  const selectedQuote =
    shippingQuotes.find((q) => q.id === selectedQuoteId) || null;

  const lines = items
    .map((entry, idx) => {
      const pieceUrl = buildPecaShareUrl(entry.peca.id);
      const itemDescTxt = entry.peca.desc?.trim()
        ? `\n   Descrição: ${entry.peca.desc.trim()}`
        : '';
      const itemWeightLabel =
        !entry.isSet || entry.isFullSet ? formatWeightDisplay(entry.peca.measurements?.peso) : null;
      const itemDimsLabel =
        !entry.isSet || entry.isFullSet ? formatPackageDimensionsLabel(entry.packageDims) : null;
      const itemWeightTxt = `${itemWeightLabel ? ` · Peso: ${itemWeightLabel}` : ''}${
        itemDimsLabel ? ` · Pacote: ${itemDimsLabel}` : ''
      }`;

      if (entry.isSet) {
        const partsDetail = entry.selectedParts
          .map((p) => {
            const sizeTxt = p.size?.trim() ? ` (Tam. ${p.size.trim()})` : '';
            const descTxt = p.desc?.trim() ? ` — ${p.desc.trim()}` : '';
            return `     • ${p.name}${sizeTxt} [${p.price}]${descTxt}`;
          })
          .join('\n');

        if (entry.isFullSet) {
          return `${idx + 1}. CONJUNTO COMPLETO: *${entry.peca.title}* (${entry.displaySize}) — ${entry.displayPrice}${itemWeightTxt}${itemDescTxt}\n${partsDetail}\n   Foto: ${pieceUrl}`;
        }
        return `${idx + 1}. PARTES DO CONJUNTO *${entry.peca.title}* (${entry.displayPrice}):${itemDescTxt}\n${partsDetail}\n   Foto: ${pieceUrl}`;
      }
      return `${idx + 1}. *${entry.peca.title}* (${entry.displaySize}) — ${entry.displayPrice}${itemWeightTxt}${itemDescTxt}\n   Foto: ${pieceUrl}`;
    })
    .join('\n');

  const shippingLine =
    selectedQuote && quotedCep
      ? `\n\nFrete estimado (SuperFrete) para CEP ${formatCep(quotedCep)}: *${selectedQuote.company} - ${selectedQuote.name}* — ${formatBrlCurrency(selectedQuote.price)}${
          selectedQuote.deliveryTime
            ? ` (até ${selectedQuote.deliveryTime} dia${selectedQuote.deliveryTime === 1 ? '' : 's'} úteis)`
            : ''
        }`
      : quotedCep
        ? `\n\nCEP para entrega: ${formatCep(quotedCep)}`
        : '';

  const brandLabel = (storeName || STORE_INFO.brandName).trim();
  const greeting = brandLabel.toLowerCase().includes('denise')
    ? 'Olá Denise!'
    : `Olá! Vim pela vitrine da *${brandLabel}*.`;

  const message = giftEarned
    ? `${greeting} Separei ${totalPieces} peças na vitrine (com direito ao Kit 4 Peças = Leve 1 de Brinde!):\n\n${lines}${shippingLine}\n\nAinda estão disponíveis?`
    : `${greeting} Gostaria de reservar estas peças da vitrine:\n\n${lines}${shippingLine}\n\nAinda estão disponíveis?`;

  const waLink = buildWhatsAppLink(whatsappNumber, message);

  const handleCalculateShipping = async (e: React.FormEvent) => {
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
        pieceCount: Math.max(1, totalPieces),
        weightKg: effectiveWeightKg,
        lengthCm: effectiveLengthCm,
        widthCm: effectiveWidthCm,
        heightCm: effectiveHeightCm,
        originCep,
        proxyUrl,
        isFlagship,
      });
      if (!result.ok) {
        setShippingError(
          result.message ||
            'Não foi possível calcular o frete agora. Confirme pelo WhatsApp.',
        );
        return;
      }
      if (result.quotes.length === 0) {
        setShippingError(
          result.message ||
            'Nenhuma transportadora disponível para este CEP. Confirme o frete no WhatsApp.',
        );
        return;
      }
      setShippingQuotes(result.quotes);
      setSelectedQuoteId(result.quotes[0].id);
    } finally {
      setIsCalcShipping(false);
    }
  };

  const handleShareBagPhotos = async () => {
    if (isSharingPhotos || items.length === 0) return;
    setIsSharingPhotos(true);
    try {
      const imageEntries = items.map((entry) => ({
        title: entry.peca.title,
        imageSrc:
          entry.peca.media?.find((m) => m.type === 'image')?.src || STORE_INFO.defaultLogo,
      }));
      const result = await shareImagesWithText(imageEntries, message);
      if (result === 'downloaded') {
        onShareFeedback(
          'success',
          'Foto salva no aparelho! Agora toque em Enviar Pedido no WhatsApp e anexe as imagens.',
        );
      } else if (result === 'unsupported') {
        onShareFeedback('error', 'Não foi possível preparar as fotos da sacola.');
      }
    } finally {
      setIsSharingPhotos(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/50 backdrop-blur-[2px] flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-labelledby="bag-drawer-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md bg-linho-card h-full border-l border-[#E2D9C8] flex flex-col justify-between p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-4 pb-4 border-b border-[#E2D9C8]">
          <div>
            <h3 id="bag-drawer-title" className="font-serif text-2xl font-bold text-oliva-escuro">
              Minha Sacola
            </h3>
            <p className="text-xs text-[#666B62] tabular-nums">
              {totalPieces} {totalPieces === 1 ? 'peça selecionada' : 'peças selecionadas'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar sacola"
            className="p-2 rounded-lg text-[#666B62] hover:text-oliva-escuro hover:bg-linho cursor-pointer"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        {/* Promo progress */}
        <div className="my-3.5 p-3 rounded-xl bg-[#FBF5F6] border border-[#F4D0D6] flex items-start gap-2.5 text-xs text-oliva-escuro">
          <Gift className="w-4 h-4 text-oliva shrink-0 mt-0.5" aria-hidden="true" />
          <div>
            {giftEarned ? (
              <p className="font-semibold text-oliva">
                Você completou {totalPieces} peças e garantiu 1 peça de brinde do Kit 4+1!
              </p>
            ) : (
              <p>
                Adicione mais <strong className="tabular-nums">{remainingForGift}</strong>{' '}
                {remainingForGift === 1 ? 'peça' : 'peças'} para ganhar{' '}
                <strong>1 peça de brinde</strong> no Kit 4 Peças!
              </p>
            )}
          </div>
        </div>

        {/* Items */}
        <div className="flex-1 overflow-y-auto space-y-3 pr-1">
          {items.length === 0 ? (
            <div className="text-center py-6 text-sm text-[#666B62]">
              Sua sacola está vazia. Escolha suas peças na vitrine para montar seu pedido — ou já
              simule o frete abaixo.
            </div>
          ) : (
            items.map((entry) => {
              const thumb =
                entry.peca.media?.find((m) => m.type === 'image')?.src || STORE_INFO.defaultLogo;
              return (
                <div
                  key={entry.peca.id}
                  className="flex items-start gap-3 p-2.5 rounded-xl bg-linho border border-[#E2D9C8]"
                >
                  <img
                    src={thumb}
                    alt={entry.peca.title}
                    referrerPolicy="no-referrer"
                    className="w-14 h-16 rounded-lg object-cover bg-[#EAE2D3] shrink-0"
                  />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-oliva-escuro truncate">
                      {entry.peca.title}
                    </p>
                    <p className="text-xs text-[#666B62]">
                      {entry.displaySize} ·{' '}
                      <span className="font-semibold text-oliva tabular-nums">
                        {entry.displayPrice}
                      </span>
                      {(!entry.isSet || entry.isFullSet) && formatWeightDisplay(entry.peca.measurements?.peso)
                        ? ` · ${formatWeightDisplay(entry.peca.measurements?.peso)}`
                        : ''}
                    </p>
                    {entry.isSet && (
                      <p className="text-[11px] text-oliva mt-1 leading-snug">
                        {entry.isFullSet ? (
                          <span className="font-semibold">
                            Conjunto completo ({entry.selectedParts.length} partes)
                          </span>
                        ) : (
                          <span>
                            Partes:{' '}
                            {entry.selectedParts.map((p) => `${p.name} (${p.price})`).join(', ')}
                          </span>
                        )}
                      </p>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => onRemoveItem(entry.peca.id)}
                    aria-label={`Remover ${entry.peca.title}`}
                    className="p-2 rounded-lg text-[#991B1B] hover:bg-[#FEE2E2] cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>
              );
            })
          )}

          {/* SuperFrete Calculator (always visible in Minha Sacola) */}
          {showShippingCalculator && (
            <div className="p-3.5 rounded-xl bg-white border border-dourado space-y-2.5">
            <p className="text-xs font-bold text-oliva-escuro flex items-center gap-1.5">
              <Truck className="w-4 h-4 text-oliva" aria-hidden="true" />
              <span>Calcular frete (SuperFrete)</span>
            </p>
            <p className="text-[11px] text-[#666B62]">
              {totalPieces > 0
                ? `${totalPieces} ${totalPieces === 1 ? 'item' : 'itens'} · aprox. ${formatKgLabel(effectiveWeightKg)}${bagDimsLabel ? ` · ${bagDimsLabel}` : ''}${originCep ? ` saindo de ${formatCep(originCep)}` : ''}.`
                : `Simule peso, medidas e CEP${originCep ? ` saindo de ${formatCep(originCep)}` : ''}.`}
            </p>
            <form onSubmit={(e) => void handleCalculateShipping(e)} className="space-y-2">
              <div className="grid grid-cols-4 gap-1.5">
                <div>
                  <label htmlFor="bag-peso" className="block text-[10px] font-semibold text-[#5E635A] mb-0.5">
                    Peso (kg)
                  </label>
                  <input
                    id="bag-peso"
                    type="text"
                    inputMode="decimal"
                    value={weightInput}
                    onChange={(e) => {
                      setUserEditedPkg(true);
                      setWeightInput(e.target.value.replace(/[^0-9.,]/g, ''));
                    }}
                    placeholder="0,35"
                    maxLength={6}
                    className="w-full px-2 py-1.5 rounded-lg border border-[#D8CEBB] bg-linho text-xs text-texto tabular-nums focus:outline-none focus:border-oliva"
                  />
                </div>
                <div>
                  <label htmlFor="bag-comp" className="block text-[10px] font-semibold text-[#5E635A] mb-0.5">
                    Comp.
                  </label>
                  <input
                    id="bag-comp"
                    type="text"
                    inputMode="numeric"
                    value={lengthInput}
                    onChange={(e) => {
                      setUserEditedPkg(true);
                      setLengthInput(e.target.value.replace(/[^0-9.,]/g, ''));
                    }}
                    placeholder="25"
                    maxLength={4}
                    className="w-full px-2 py-1.5 rounded-lg border border-[#D8CEBB] bg-linho text-xs text-texto tabular-nums focus:outline-none focus:border-oliva"
                  />
                </div>
                <div>
                  <label htmlFor="bag-larg" className="block text-[10px] font-semibold text-[#5E635A] mb-0.5">
                    Larg.
                  </label>
                  <input
                    id="bag-larg"
                    type="text"
                    inputMode="numeric"
                    value={widthInput}
                    onChange={(e) => {
                      setUserEditedPkg(true);
                      setWidthInput(e.target.value.replace(/[^0-9.,]/g, ''));
                    }}
                    placeholder="20"
                    maxLength={4}
                    className="w-full px-2 py-1.5 rounded-lg border border-[#D8CEBB] bg-linho text-xs text-texto tabular-nums focus:outline-none focus:border-oliva"
                  />
                </div>
                <div>
                  <label htmlFor="bag-alt" className="block text-[10px] font-semibold text-[#5E635A] mb-0.5">
                    Alt.
                  </label>
                  <input
                    id="bag-alt"
                    type="text"
                    inputMode="numeric"
                    value={heightInput}
                    onChange={(e) => {
                      setUserEditedPkg(true);
                      setHeightInput(e.target.value.replace(/[^0-9.,]/g, ''));
                    }}
                    placeholder="5"
                    maxLength={4}
                    className="w-full px-2 py-1.5 rounded-lg border border-[#D8CEBB] bg-linho text-xs text-texto tabular-nums focus:outline-none focus:border-oliva"
                  />
                </div>
              </div>
              <div className="flex gap-2">
                <input
                  type="text"
                  inputMode="numeric"
                  value={cepInput}
                  onChange={(e) => setCepInput(formatCep(e.target.value))}
                  placeholder="CEP destino: 00000-000"
                  maxLength={9}
                  aria-label="Digite seu CEP para calcular frete"
                  className="flex-1 min-w-0 px-3 py-2 rounded-lg border border-[#D8CEBB] bg-linho text-xs text-texto tabular-nums focus:outline-none focus:border-oliva"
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
              </div>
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
                <p className="text-[10px] text-[#666B62] leading-snug">
                  O valor escolhido vai junto na mensagem do WhatsApp ao fechar o pedido.
                </p>
              </div>
            )}
            </div>
          )}
        </div>

        {/* Footer CTA */}
        {items.length > 0 && (
          <div className="pt-4 border-t border-[#E2D9C8] space-y-2">
            <a
              href={waLink}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full inline-flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-[#25D366] text-white text-sm font-semibold hover:bg-[#1EBE5B] transition-colors"
            >
              <MessageCircle className="w-4 h-4" aria-hidden="true" />
              <span>Enviar Pedido no WhatsApp</span>
            </a>
            <button
              type="button"
              disabled={isSharingPhotos}
              onClick={handleShareBagPhotos}
              className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl border border-[#E2D9C8] bg-linho text-oliva-escuro text-xs font-semibold hover:bg-[#EAE2D3] transition-colors cursor-pointer disabled:opacity-60"
            >
              <ImageIcon className="w-4 h-4 text-oliva" aria-hidden="true" />
              <span>
                {isSharingPhotos
                  ? 'Preparando imagens...'
                  : 'Enviar Fotos das Peças (Celular)'}
              </span>
            </button>
            <button
              type="button"
              onClick={onClearBag}
              className="w-full py-2 text-xs font-medium text-[#666B62] hover:text-oliva-escuro cursor-pointer"
            >
              Limpar Sacola
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
