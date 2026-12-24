import React, { useState } from 'react';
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
  formatPackageDimensionsLabel,
  PackageDimensions,
} from '../utils/media';
import {
  calculateSuperFrete,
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
  const [cepInput, setCepInput] = useState('');
  const [isCalc, setIsCalc] = useState(false);
  const [quotes, setQuotes] = useState<ShippingQuote[]>([]);
  const [selectedQuoteId, setSelectedQuoteId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [quotedCep, setQuotedCep] = useState<string | null>(null);

  const pieceCount = Math.max(1, bagTotalPieces || 1);
  const effectiveWeightKg =
    bagTotalPieces > 0 && typeof bagTotalWeightKg === 'number' && bagTotalWeightKg > 0
      ? bagTotalWeightKg
      : undefined;
  const effectiveDims = bagTotalPieces > 0 ? bagPackageDims : undefined;
  const effectiveDimsLabel = formatPackageDimensionsLabel(effectiveDims);
  const selectedQuote = quotes.find((q) => q.id === selectedQuoteId) || null;

  const handleCalculate = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    const digits = normalizeCepDigits(cepInput);
    if (!/^\d{8}$/.test(digits)) {
      setErrorMsg('Digite um CEP válido com 8 números.');
      return;
    }

    setIsCalc(true);
    setQuotes([]);
    setSelectedQuoteId(null);
    setQuotedCep(digits);
    try {
      const result = await calculateSuperFrete({
        cepDestino: digits,
        pieceCount,
        weightKg: effectiveWeightKg,
        lengthCm: effectiveDims?.length,
        widthCm: effectiveDims?.width,
        heightCm: effectiveDims?.height,
        originCep,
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

  const waQuoteLink =
    whatsappNumber && selectedQuote && quotedCep
      ? buildWhatsAppLink(
          whatsappNumber,
          `Olá${storeName ? ` (${storeName})` : ''}! Calculei o frete pelo site para o CEP ${formatCep(
            quotedCep,
          )}: *${selectedQuote.company} - ${selectedQuote.name}* por ${formatBrlCurrency(
            selectedQuote.price,
          )}${
            selectedQuote.deliveryTime
              ? ` (até ${selectedQuote.deliveryTime} dia${selectedQuote.deliveryTime === 1 ? '' : 's'} úteis)`
              : ''
          } (${pieceCount} ${pieceCount === 1 ? 'peça' : 'peças'}${
            effectiveWeightKg ? ` · ~${formatKgLabel(effectiveWeightKg)}` : ''
          }${effectiveDimsLabel ? ` · pacote ${effectiveDimsLabel}` : ''}). Pode confirmar para mim?`,
        )
      : null;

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

        <div className="bg-linho border border-[#E2D9C8] rounded-xl p-5">
          <div className="flex items-center gap-2.5 text-oliva font-semibold text-sm mb-2">
            <Truck className="w-4 h-4 shrink-0" aria-hidden="true" />
            <h3>{info.card2Title}</h3>
          </div>
          <p className="text-sm text-[#666B62] leading-relaxed">{info.card2Text}</p>
        </div>

        <div className="bg-linho border border-dourado rounded-xl p-5 space-y-3">
          <div>
            <div className="flex items-center gap-2.5 text-oliva font-semibold text-sm mb-2">
              <Package className="w-4 h-4 shrink-0" aria-hidden="true" />
              <h3>{info.card3Title}</h3>
            </div>
            <p className="text-sm text-[#666B62] leading-relaxed">{info.card3Text}</p>
          </div>

          {showShippingCalculator && (
            <div className="pt-3 border-t border-[#E2D9C8] space-y-2.5">
              <p className="text-xs font-bold text-oliva-escuro">
                Calcular frete agora (Correios &amp; SuperFrete)
              </p>
              <p className="text-[11px] text-[#666B62]">
                {bagTotalPieces > 0
                  ? `Calculando para ${bagTotalPieces} ${bagTotalPieces === 1 ? 'item' : 'itens'} da sacola${
                      effectiveWeightKg ? ` (~${formatKgLabel(effectiveWeightKg)})` : ''
                    }${effectiveDimsLabel ? ` · pacote ${effectiveDimsLabel}` : ''}${originCep ? ` saindo de ${formatCep(originCep)}` : ''}.`
                  : `Simule para 1 peça (350 g)${originCep ? ` saindo de ${formatCep(originCep)}` : ''}.`}
              </p>
              <form onSubmit={(e) => void handleCalculate(e)} className="flex gap-2">
                <input
                  type="text"
                  inputMode="numeric"
                  value={cepInput}
                  onChange={(e) => setCepInput(formatCep(e.target.value))}
                  placeholder="00000-000"
                  maxLength={9}
                  aria-label="Digite seu CEP para calcular frete nos Correios e SuperFrete"
                  className="flex-1 min-w-0 px-3 py-2 rounded-lg border border-[#D8CEBB] bg-white text-xs text-texto focus:outline-none focus:border-oliva"
                />
                <button
                  type="submit"
                  disabled={isCalc}
                  className="px-4 py-2 rounded-lg bg-oliva text-white text-xs font-bold hover:bg-oliva-escuro transition-colors disabled:opacity-60 cursor-pointer shrink-0 inline-flex items-center gap-1.5"
                >
                  {isCalc ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                      <span>Calculando</span>
                    </>
                  ) : (
                    <span>Calcular</span>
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
          )}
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
