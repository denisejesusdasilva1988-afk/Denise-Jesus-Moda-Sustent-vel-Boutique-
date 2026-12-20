import React, { useMemo, useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  PackageCheck,
  ShoppingBag,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import { Peca } from '../types';
import { formatBrlPrice, getPecaAvailability, parseBrlPrice } from '../utils/media';

interface AdminStockSummaryProps {
  items: Peca[];
}

export const AdminStockSummary: React.FC<AdminStockSummaryProps> = ({ items }) => {
  const [isExpanded, setIsExpanded] = useState(true);

  const stats = useMemo(() => {
    let totalPieces = items.length;
    let availableCards = 0;
    let soldCards = 0;
    let availableUnits = 0;
    let stockSaleValue = 0;
    let soldSaleValue = 0;
    let totalCostInvested = 0;
    let costCount = 0;
    let soldWithCostRevenue = 0;
    let soldWithCostTotal = 0;

    for (const item of items) {
      const avail = getPecaAvailability(item);
      const basePrice = parseBrlPrice(item.price) ?? 0;
      const buyCost = parseBrlPrice(item.buyCost || '');

      if (avail.isFullySold) {
        soldCards += 1;
      } else {
        availableCards += 1;
      }

      if (avail.isSet) {
        let itemAvailableVal = 0;
        let itemSoldVal = 0;
        for (const part of avail.parts) {
          const partPrice = parseBrlPrice(part.price) ?? 0;
          if (part.sold) {
            itemSoldVal += partPrice;
          } else {
            itemAvailableVal += partPrice;
            availableUnits += 1;
          }
        }
        stockSaleValue += itemAvailableVal;
        soldSaleValue += itemSoldVal;
      } else if (avail.hasStockBySize) {
        const qtyAvailable = avail.totalStockQty;
        availableUnits += qtyAvailable;
        stockSaleValue += basePrice * qtyAvailable;
        if (avail.isFullySold && qtyAvailable === 0) {
          soldSaleValue += basePrice;
        }
      } else if (avail.isFullySold) {
        soldSaleValue += basePrice;
      } else {
        availableUnits += 1;
        stockSaleValue += basePrice;
      }

      if (buyCost !== null && buyCost > 0) {
        const unitMultiplier = avail.hasStockBySize && avail.totalStockQty > 0 ? avail.totalStockQty : 1;
        totalCostInvested += buyCost * unitMultiplier;
        costCount += 1;
        if (avail.isFullySold) {
          soldWithCostRevenue += basePrice;
          soldWithCostTotal += buyCost;
        }
      }
    }

    const estimatedProfitOnSold = soldWithCostRevenue - soldWithCostTotal;

    return {
      totalPieces,
      availableCards,
      soldCards,
      availableUnits,
      stockSaleValue,
      soldSaleValue,
      totalCostInvested,
      costCount,
      estimatedProfitOnSold,
      hasSoldWithCost: soldWithCostTotal > 0,
    };
  }, [items]);

  if (items.length === 0) {
    return null;
  }

  return (
    <div className="mb-6 bg-linho-card border border-[#E2D9C8] rounded-2xl overflow-hidden">
      <button
        type="button"
        onClick={() => setIsExpanded((prev) => !prev)}
        className="w-full px-4 py-3 flex items-center justify-between gap-3 text-left hover:bg-linho/60 transition-colors cursor-pointer"
        aria-expanded={isExpanded}
      >
        <div className="min-w-0">
          <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-oliva">
            Resumo Rápido da Vitrine (Só você vê)
          </p>
          <p className="text-xs text-[#666B62] truncate">
            {stats.totalPieces} {stats.totalPieces === 1 ? 'cadastro' : 'cadastros'} ·{' '}
            {stats.availableUnits} {stats.availableUnits === 1 ? 'unidade disponível' : 'unidades disponíveis'} ·{' '}
            {stats.soldCards} {stats.soldCards === 1 ? 'vendida' : 'vendidas'}
          </p>
        </div>
        <span className="inline-flex items-center gap-1 text-xs font-semibold text-oliva shrink-0">
          <span className="hidden sm:inline">{isExpanded ? 'Ocultar' : 'Ver números'}</span>
          {isExpanded ? (
            <ChevronUp className="w-4 h-4" aria-hidden="true" />
          ) : (
            <ChevronDown className="w-4 h-4" aria-hidden="true" />
          )}
        </span>
      </button>

      {isExpanded && (
        <div className="px-4 pb-4 pt-1 border-t border-[#EFE8DA] space-y-3">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 pt-2.5">
            <div className="bg-linho border border-[#E2D9C8] rounded-xl p-3 space-y-1">
              <p className="text-[10px] font-bold uppercase tracking-wide text-[#5E635A] flex items-center gap-1">
                <PackageCheck className="w-3.5 h-3.5 text-oliva shrink-0" aria-hidden="true" />
                <span>Na Vitrine</span>
              </p>
              <p className="font-serif text-lg sm:text-xl font-bold text-oliva-escuro tabular-nums">
                {stats.totalPieces}
              </p>
              <p className="text-[11px] text-[#666B62] tabular-nums">
                {stats.availableCards} disp. · {stats.soldCards} vend.
              </p>
            </div>

            <div className="bg-linho border border-[#E2D9C8] rounded-xl p-3 space-y-1">
              <p className="text-[10px] font-bold uppercase tracking-wide text-[#5E635A] flex items-center gap-1">
                <ShoppingBag className="w-3.5 h-3.5 text-oliva shrink-0" aria-hidden="true" />
                <span>Valor em Estoque</span>
              </p>
              <p className="font-serif text-lg sm:text-xl font-bold text-oliva tabular-nums">
                {formatBrlPrice(stats.stockSaleValue)}
              </p>
              <p className="text-[11px] text-[#666B62] tabular-nums">
                {stats.availableUnits} {stats.availableUnits === 1 ? 'peça/un.' : 'peças/un.'}
              </p>
            </div>

            <div className="bg-[#ECFDF5] border border-[#A7F3D0] rounded-xl p-3 space-y-1">
              <p className="text-[10px] font-bold uppercase tracking-wide text-[#065F46] flex items-center gap-1">
                <TrendingUp className="w-3.5 h-3.5 text-[#047857] shrink-0" aria-hidden="true" />
                <span>Vendido (Vitrine)</span>
              </p>
              <p className="font-serif text-lg sm:text-xl font-bold text-[#065F46] tabular-nums">
                {formatBrlPrice(stats.soldSaleValue)}
              </p>
              <p className="text-[11px] text-[#047857] tabular-nums">
                {stats.soldCards} {stats.soldCards === 1 ? 'baixa marcada' : 'baixas marcadas'}
              </p>
            </div>

            <div className="bg-[#FAF6EC] border border-[#E5D3A8] rounded-xl p-3 space-y-1">
              <p className="text-[10px] font-bold uppercase tracking-wide text-[#7A5918] flex items-center gap-1">
                <Wallet className="w-3.5 h-3.5 text-[#9A6E1C] shrink-0" aria-hidden="true" />
                <span>Custo Investido</span>
              </p>
              <p className="font-serif text-lg sm:text-xl font-bold text-[#4A3B1D] tabular-nums">
                {stats.costCount > 0 ? formatBrlPrice(stats.totalCostInvested) : '—'}
              </p>
              <p className="text-[11px] text-[#6E5625]">
                {stats.costCount === 0
                  ? 'Preencha Preço de Custo nas peças'
                  : stats.hasSoldWithCost
                    ? `Lucro bruto vend.: ${formatBrlPrice(stats.estimatedProfitOnSold)}`
                    : `${stats.costCount} ${stats.costCount === 1 ? 'peça' : 'peças'} com custo`}
              </p>
            </div>
          </div>

          <p className="text-[11px] text-[#666B62] leading-relaxed">
            Visão rápida baseada apenas no que está cadastrado na vitrine (peças novas, brechó,
            conjuntos e grade de tamanhos). Para caixa completo, Pix/maquininha, despesas fixas
            (aluguel/DAS) e precificação inteligente, use a{' '}
            <strong className="text-oliva-escuro">Calculadora Cérebro PDV</strong> (em breve na Play
            Store).
          </p>
        </div>
      )}
    </div>
  );
};
