import React, { useEffect, useState } from 'react';
import {
  Loader2,
  MapPin,
  MessageCircle,
  Package,
  Pencil,
  ShoppingBag,
  Truck,
} from 'lucide-react';
import { StorefrontInfoSectionConfig } from '../types';
import {
  buildWhatsAppLink,
  formatKgLabel,
  PackageDimensions,
} from '../utils/media';
import {
  calculateSuperFrete,
  DEFAULT_STORE_ORIGIN_CEP,
  formatBrlCurrency,
  formatCep,
  normalizeCepDigits,
  ShippingQuote,
} from '../utils/shipping';

interface InfoSectionProps {
  info: StorefrontInfoSectionConfig;
  isAdminMode: boolean;
  onOpenEditor: () => void;
  showShippingCalculator?: boolean;
  isFlagship?: boolean;
  originCep?: string;
  proxyUrl?: string;
  bagTotalPieces?: number;
  bagTotalWeightKg?: number;
  bagPackageDims?: PackageDimensions;
  whatsappNumber?: string;
  storeName?: string;
}

function parseBrNumber(raw: string): number | undefined {
  const cleaned = raw.trim().replace(',', '.');
  if (!cleaned) return undefined;
  const num = Number.parseFloat(cleaned);
  return Number.isFinite(num) && num > 0 ? num : undefined;
}

export const InfoSection: React.FC<InfoSectionProps> = ({
  info,
  isAdminMode,
  onOpenEditor,
  showShippingCalculator = true,
  isFlagship = true,
  originCep,
  proxyUrl,
  bagTotalPieces = 0,
  bagTotalWeightKg,
  bagPackageDims,
  whatsappNumber,
  storeName,
}) => {
  const defaultOrigin = normalizeCepDigits(originCep || (isFlagship ? DEFAULT_STORE_ORIGIN_CEP : ''));
  const [originInput, setOriginInput] = useState(() => (defaultOrigin ? formatCep(defaultOrigin) : ''));
  const [cepInput, setCepInput] = useState('');
  const [weightInput, setWeightInput] = useState('0,35');
  const [lengthInput, setLengthInput] = useState('25');
  const [widthInput, setWidthInput] = useState('20');
  const [heightInput, setHeightInput] = useState('5');
  const [userEditedPkg, setUserEditedPkg] = useState(false);

  const [isCalc, setIsCalc] = useState(false);
  const [quotes, setQuotes] = useState<ShippingQuote[]>([]);
  const [selectedQuoteId, setSelectedQuoteId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [quotedCep, setQuotedCep] = useState<string | null>(null);
  const [quotedOriginCep, setQuotedOriginCep] = useState<string | null>(null);

  useEffect(() => {
    if (defaultOrigin) {
      setOriginInput((prev) => (prev.trim() ? prev : formatCep(defaultOrigin)));
    }
  }, [defaultOrigin]);

  // Sync package defaults from the bag unless the user typed custom values
  useEffect(() => {
    if (userEditedPkg) return;
    if (bagTotalPieces > 0) {
      if (typeof bagTotalWeightKg === 'number' && bagTotalWeightKg > 0) {
        setWeightInput(String(bagTotalWeightKg).replace('.', ','));
      }
      if (bagPackageDims?.length) setLengthInput(String(bagPackageDims.length));
      if (bagPackageDims?.width) setWidthInput(String(bagPackageDims.width));
      if (bagPackageDims?.height) setHeightInput(String(bagPackageDims.height));
    }
  }, [bagTotalPieces, bagTotalWeightKg, bagPackageDims, userEditedPkg]);

  const pieceCount = Math.max(1, bagTotalPieces || 1);
  const parsedWeightKg = parseBrNumber(weightInput);
  const parsedLength = parseBrNumber(lengthInput);
  const parsedWidth = parseBrNumber(widthInput);
  const parsedHeight = parseBrNumber(heightInput);
  const dimsSum =
    parsedLength && parsedWidth && parsedHeight
      ? Math.round(parsedLength + parsedWidth + parsedHeight)
      : null;
  const isOverWeight = Boolean(parsedWeightKg && parsedWeightKg > 30);
  const isOverSized = Boolean(dimsSum && dimsSum > 200);

  const selectedQuote = quotes.find((q) => q.id === selectedQuoteId) || null;

  const handleCalculate = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    const destDigits = normalizeCepDigits(cepInput);
    if (!/^\d{8}$/.test(destDigits)) {
      setErrorMsg('Digite um CEP de destino válido com 8 números.');
      return;
    }
    const origDigits = normalizeCepDigits(originInput) || defaultOrigin;
    if (!/^\d{8}$/.test(origDigits)) {
      setErrorMsg('Digite um CEP de origem válido com 8 números.');
      return;
    }
    if (isOverWeight) {
      setErrorMsg(
        'O peso passa de 30 kg (limite por envio nos Correios/SuperFrete). Chame no WhatsApp para combinar o frete.',
      );
      return;
    }
    if (isOverSized) {
      setErrorMsg(
        `A soma de comprimento + largura + altura (${dimsSum} cm) passa de 200 cm (limite dos Correios/SuperFrete).`,
      );
      return;
    }

    setIsCalc(true);
    setQuotes([]);
    setSelectedQuoteId(null);
    setQuotedCep(destDigits);
    setQuotedOriginCep(origDigits);
    try {
      const result = await calculateSuperFrete({
        cepDestino: destDigits,
        pieceCount,
        weightKg: parsedWeightKg,
        lengthCm: parsedLength,
        widthCm: parsedWidth,
        heightCm: parsedHeight,
        originCep: origDigits,
        proxyUrl,
        isFlagship,
      });
      if (!result.ok) {
        setErrorMsg(
          result.message ||
            'Não foi possível calcular o frete agora. Confirme o valor pelo WhatsApp.',
        );
        return;
      }
      if (result.quotes.length === 0) {
        setErrorMsg(
          result.message ||
            'Nenhuma transportadora disponível para este CEP. Confirme pelo WhatsApp.',
        );
        return;
      }
      setQuotes(result.quotes);
      setSelectedQuoteId(result.quotes[0].id);
    } finally {
      setIsCalc(false);
    }
  };

  const dimsLabel =
    parsedLength && parsedWidth && parsedHeight
      ? `${Math.round(parsedLength)} × ${Math.round(parsedWidth)} × ${Math.round(parsedHeight)} cm`
      : null;

  const waQuoteLink =
    whatsappNumber && selectedQuote && quotedCep
      ? buildWhatsAppLink(
          whatsappNumber,
          `Olá${storeName ? ` (${storeName})` : ''}! Calculei o frete pelo site (${
            quotedOriginCep ? `de ${formatCep(quotedOriginCep)} ` : ''
          }para ${formatCep(quotedCep)}): *${selectedQuote.company} - ${
            selectedQuote.name
          }* por ${formatBrlCurrency(selectedQuote.price)}${
            selectedQuote.deliveryTime
              ? ` (até ${selectedQuote.deliveryTime} dia${selectedQuote.deliveryTime === 1 ? '' : 's'} úteis)`
              : ''
          }${parsedWeightKg ? ` · peso ${formatKgLabel(parsedWeightKg)}` : ''}${
            dimsLabel ? ` · caixa ${dimsLabel}` : ''
          }. Pode confirmar para mim?`,
        )
      : null;

  const matchesShippingCard = (title: string, text: string) => {
    const combined = `${title} ${text}`.toLowerCase();
    return (
      combined.includes('super frete') ||
      combined.includes('superfrete') ||
      combined.includes('correio') ||
      combined.includes('todo o brasil')
    );
  };

  const calcOnCard2 =
    matchesShippingCard(info.card2Title, info.card2Text) &&
    !matchesShippingCard(info.card3Title, info.card3Text);

  const shippingCalculatorBlock = showShippingCalculator ? (
    <div className="pt-3 border-t border-[#E2D9C8] space-y-2.5">
      <p className="text-xs font-bold text-oliva-escuro">
        Calcular frete agora (Correios &amp; SuperFrete)
      </p>

      <form onSubmit={(e) => void handleCalculate(e)} className="space-y-2.5">
        <div className="grid grid-cols-2 gap-2">
          <div>
            <label
              htmlFor="frete-origin-cep"
              className="block text-[10px] font-semibold text-[#5E635A] mb-0.5"
            >
              CEP de origem
            </label>
            <input
              id="frete-origin-cep"
              type="text"
              inputMode="numeric"
              value={originInput}
              onChange={(e) => setOriginInput(formatCep(e.target.value))}
              placeholder="23510-405"
              maxLength={9}
              className="w-full px-2.5 py-2 rounded-lg border border-[#D8CEBB] bg-white text-xs text-texto tabular-nums focus:outline-none focus:border-oliva"
            />
          </div>
          <div>
            <label
              htmlFor="frete-dest-cep"
              className="block text-[10px] font-semibold text-[#5E635A] mb-0.5"
            >
              CEP de destino *
            </label>
            <input
              id="frete-dest-cep"
              type="text"
              inputMode="numeric"
              value={cepInput}
              onChange={(e) => setCepInput(formatCep(e.target.value))}
              placeholder="00000-000"
              maxLength={9}
              className="w-full px-2.5 py-2 rounded-lg border border-[#D8CEBB] bg-white text-xs text-texto tabular-nums focus:outline-none focus:border-oliva"
            />
          </div>
        </div>

        {isFlagship && (
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[10px] text-[#666B62]">Atalho:</span>
            <button
              type="button"
              onClick={() => {
                setOriginInput('23510-405');
                setCepInput('21351-050');
              }}
              className="px-2 py-0.5 rounded-md border border-dourado bg-white text-[10px] font-semibold text-oliva-escuro hover:bg-[#EAE2D3] cursor-pointer"
            >
              Santa Cruz → Madureira (21351-050)
            </button>
          </div>
        )}

        <div className="grid grid-cols-4 gap-1.5">
          <div>
            <label
              htmlFor="frete-peso-kg"
              className="block text-[10px] font-semibold text-[#5E635A] mb-0.5"
            >
              Peso (kg)
            </label>
            <input
              id="frete-peso-kg"
              type="text"
              inputMode="decimal"
              value={weightInput}
              onChange={(e) => {
                setUserEditedPkg(true);
                setWeightInput(e.target.value.replace(/[^0-9.,]/g, ''));
              }}
              placeholder="0,35"
              maxLength={6}
              className="w-full px-2 py-1.5 rounded-lg border border-[#D8CEBB] bg-white text-xs text-texto tabular-nums focus:outline-none focus:border-oliva"
            />
          </div>
          <div>
            <label
              htmlFor="frete-comp-cm"
              className="block text-[10px] font-semibold text-[#5E635A] mb-0.5"
            >
              Comp. (cm)
            </label>
            <input
              id="frete-comp-cm"
              type="text"
              inputMode="numeric"
              value={lengthInput}
              onChange={(e) => {
                setUserEditedPkg(true);
                setLengthInput(e.target.value.replace(/[^0-9.,]/g, ''));
              }}
              placeholder="25"
              maxLength={4}
              className="w-full px-2 py-1.5 rounded-lg border border-[#D8CEBB] bg-white text-xs text-texto tabular-nums focus:outline-none focus:border-oliva"
            />
          </div>
          <div>
            <label
              htmlFor="frete-larg-cm"
              className="block text-[10px] font-semibold text-[#5E635A] mb-0.5"
            >
              Larg. (cm)
            </label>
            <input
              id="frete-larg-cm"
              type="text"
              inputMode="numeric"
              value={widthInput}
              onChange={(e) => {
                setUserEditedPkg(true);
                setWidthInput(e.target.value.replace(/[^0-9.,]/g, ''));
              }}
              placeholder="20"
              maxLength={4}
              className="w-full px-2 py-1.5 rounded-lg border border-[#D8CEBB] bg-white text-xs text-texto tabular-nums focus:outline-none focus:border-oliva"
            />
          </div>
          <div>
            <label
              htmlFor="frete-alt-cm"
              className="block text-[10px] font-semibold text-[#5E635A] mb-0.5"
            >
              Alt. (cm)
            </label>
            <input
              id="frete-alt-cm"
              type="text"
              inputMode="numeric"
              value={heightInput}
              onChange={(e) => {
                setUserEditedPkg(true);
                setHeightInput(e.target.value.replace(/[^0-9.,]/g, ''));
              }}
              placeholder="5"
              maxLength={4}
              className="w-full px-2 py-1.5 rounded-lg border border-[#D8CEBB] bg-white text-xs text-texto tabular-nums focus:outline-none focus:border-oliva"
            />
          </div>
        </div>

        <p
          className={`text-[10px] tabular-nums ${
            isOverWeight || isOverSized ? 'text-[#991B1B] font-semibold' : 'text-[#666B62]'
          }`}
        >
          {isOverWeight
            ? 'Limite dos Correios/SuperFrete: até 30 kg por envio.'
            : isOverSized
              ? `Soma C+L+A (${dimsSum} cm) acima do limite de 200 cm.`
              : `Limite: até 30 kg${dimsSum ? ` · soma C+L+A: ${dimsSum}/200 cm` : ' · soma C+L+A até 200 cm'}.`}
        </p>

        <button
          type="submit"
          disabled={isCalc}
          className="w-full py-2.5 px-4 rounded-lg bg-oliva text-white text-xs font-bold hover:bg-oliva-escuro transition-colors disabled:opacity-60 cursor-pointer inline-flex items-center justify-center gap-1.5"
        >
          {isCalc ? (
            <>
              <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
              <span>Calculando frete...</span>
            </>
          ) : (
            <>
              <Truck className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Calcular Frete (SuperFrete)</span>
            </>
          )}
        </button>
      </form>

      {errorMsg && (
        <p className="text-[11px] text-[#92400E] bg-[#FEF3C7] border border-[#FCD34D] rounded-lg px-3 py-2 leading-relaxed">
          {errorMsg}
        </p>
      )}

      {quotes.length > 0 && (
        <div className="space-y-1.5">
          {quotes.map((quote) => {
            const isSelected = quote.id === selectedQuoteId;
            return (
              <button
                key={quote.id}
                type="button"
                onClick={() => setSelectedQuoteId(quote.id)}
                className={`w-full text-left px-3 py-2 rounded-lg border text-xs flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                  isSelected
                    ? 'bg-white border-2 border-oliva text-oliva-escuro font-semibold'
                    : 'bg-white/75 border-[#E2D9C8] text-[#5E635A] hover:border-oliva/50'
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

          {waQuoteLink && (
            <a
              href={waQuoteLink}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full inline-flex items-center justify-center gap-2 py-2 px-3 rounded-lg bg-[#25D366] text-white text-xs font-bold hover:bg-[#1EBE5B] transition-colors mt-1"
            >
              <MessageCircle className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Enviar esse frete no WhatsApp</span>
            </a>
          )}
        </div>
      )}
    </div>
  ) : null;

  return (
    <section
      id="entrega"
      className="mt-12 bg-linho-card border border-[#E2D9C8] rounded-2xl p-6 sm:p-8"
    >
      <div className="flex flex-wrap items-start justify-between gap-4 mb-6">
        <div className="max-w-2xl">
          {info.eyebrow.trim() && (
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-oliva mb-1.5">
              {info.eyebrow}
            </p>
          )}
          <h2 className="font-serif text-2xl sm:text-3xl font-bold text-oliva-escuro text-balance">
            {info.title}
          </h2>
        </div>

        {isAdminMode && (
          <button
            type="button"
            onClick={onOpenEditor}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-dourado bg-linho text-oliva text-xs font-semibold hover:bg-[#EAE2D3] transition-colors cursor-pointer"
          >
            <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Editar Entrega &amp; Lotes</span>
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-linho border border-[#E2D9C8] rounded-xl p-5">
          <div className="flex items-center gap-2.5 text-oliva font-semibold text-sm mb-2">
            <MapPin className="w-4 h-4 shrink-0" aria-hidden="true" />
            <h3>{info.card1Title}</h3>
          </div>
          <p className="text-sm text-[#666B62] leading-relaxed">{info.card1Text}</p>
        </div>

        <div
          className={`bg-linho rounded-xl p-5 space-y-3 ${
            calcOnCard2 ? 'border border-dourado' : 'border border-[#E2D9C8]'
          }`}
        >
          <div>
            <div className="flex items-center gap-2.5 text-oliva font-semibold text-sm mb-2">
              <Truck className="w-4 h-4 shrink-0" aria-hidden="true" />
              <h3>{info.card2Title}</h3>
            </div>
            <p className="text-sm text-[#666B62] leading-relaxed">{info.card2Text}</p>
          </div>
          {calcOnCard2 && shippingCalculatorBlock}
        </div>

        <div
          className={`bg-linho rounded-xl p-5 space-y-3 ${
            !calcOnCard2 ? 'border border-dourado' : 'border border-[#E2D9C8]'
          }`}
        >
          <div>
            <div className="flex items-center gap-2.5 text-oliva font-semibold text-sm mb-2">
              <Package className="w-4 h-4 shrink-0" aria-hidden="true" />
              <h3>{info.card3Title}</h3>
            </div>
            <p className="text-sm text-[#666B62] leading-relaxed">{info.card3Text}</p>
          </div>
          {!calcOnCard2 && shippingCalculatorBlock}
        </div>

        <div id="atacado" className="bg-linho border border-[#E2D9C8] rounded-xl p-5">
          <div className="flex items-center gap-2.5 text-oliva font-semibold text-sm mb-2">
            <ShoppingBag className="w-4 h-4 shrink-0" aria-hidden="true" />
            <h3>{info.card4Title}</h3>
          </div>
          <p className="text-sm text-[#666B62] leading-relaxed">{info.card4Text}</p>
        </div>
      </div>
    </section>
  );
};
