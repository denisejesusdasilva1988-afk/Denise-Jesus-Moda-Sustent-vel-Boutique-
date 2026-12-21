import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowDownUp,
  ChevronDown,
  ChevronUp,
  Link2,
  PackageCheck,
  ShoppingBag,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import { Peca } from '../types';
import { formatBrlPrice, getPecaAvailability, parseBrlPrice } from '../utils/media';

interface AdminStockSummaryProps {
  items: Peca[];
  pdvConnected?: boolean;
  isSyncingPdv?: boolean;
  onOpenPdvConfig?: () => void;
  onSyncPdv?: () => void;
}

export const AdminStockSummary: React.FC<AdminStockSummaryProps> = ({
  items,
  pdvConnected = false,
  isSyncingPdv = false,
  onOpenPdvConfig,
  onSyncPdv,
}) => {
  const [isExpanded, setIsExpanded] = useState(true);

  const stats = useMemo(() => {
    const totalPieces = items.length;
    let availableCards = 0;
    let soldCards = 0;
    let availableUnits = 0;
    let stockSaleValue = 0;
    let soldSaleValue = 0;
    let totalCostInvested = 0;
    let costCount = 0;
    let missingCostCount = 0;
    let soldWithCostRevenue = 0;
    let soldWithCostTotal = 0;

    for (const item of items) {
      const avail = getPecaAvailability(item);
      const basePrice = parseBrlPrice(item.price) ?? 0;
      const buyCost = parseBrlPrice(item.buyCost || '');
      const hasCost = buyCost !== null && buyCost > 0;

      if (hasCost) {
        costCount += 1;
      } else {
        missingCostCount += 1;
      }

      if (avail.isFullySold) {
        soldCards += 1;
      } else {
        availableCards += 1;
      }

      if (avail.isSet) {
        let itemAvailableVal = 0;
        let itemSoldVal = 0;
        let totalPartsVal = 0;
        let soldPartsCount = 0;

        for (const part of avail.parts) {
          const partPrice = parseBrlPrice(part.price) ?? 0;
          totalPartsVal += partPrice;
          if (part.sold) {
            itemSoldVal += partPrice;
            soldPartsCount += 1;
          } else {
            itemAvailableVal += partPrice;
            availableUnits += 1;
          }
        }
        stockSaleValue += itemAvailableVal;
        soldSaleValue += itemSoldVal;

        if (hasCost && buyCost !== null) {
          totalCostInvested += buyCost;
          if (soldPartsCount > 0) {
            const partRatio =
              totalPartsVal > 0
                ? itemSoldVal / totalPartsVal
                : avail.parts.length > 0
                  ? soldPartsCount / avail.parts.length
                  : 0;
            soldWithCostRevenue += itemSoldVal;
            soldWithCostTotal += buyCost * partRatio;
          }
        }
      } else if (avail.hasStockBySize) {
        const qtyAvailable = avail.totalStockQty;
        availableUnits += qtyAvailable;
        stockSaleValue += basePrice * qtyAvailable;
        if (avail.isFullySold && qtyAvailable === 0) {
          soldSaleValue += basePrice;
          if (hasCost && buyCost !== null) {
            totalCostInvested += buyCost;
            soldWithCostRevenue += basePrice;
            soldWithCostTotal += buyCost;
          }
        } else if (hasCost && buyCost !== null) {
          totalCostInvested += buyCost * Math.max(1, qtyAvailable);
        }
      } else if (avail.isFullySold) {
        soldSaleValue += basePrice;
        if (hasCost && buyCost !== null) {
          totalCostInvested += buyCost;
          soldWithCostRevenue += basePrice;
          soldWithCostTotal += buyCost;
        }
      } else {
        availableUnits += 1;
        stockSaleValue += basePrice;
        if (hasCost && buyCost !== null) {
          totalCostInvested += buyCost;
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
      missingCostCount,
      estimatedProfitOnSold,
      hasSoldWithCost: soldWithCostTotal > 0,
    };
  }, [items]);

  return (
    <div className="mb-5 bg-linho-card border border-[#E2D9C8] rounded-2xl overflow-hidden shadow-xs">
      <button
        type="button"
        onClick={() => setIsExpanded((prev) => !prev)}
        className="w-full px-4 py-3 flex items-center justify-between gap-3 text-left hover:bg-linho/60 transition-colors cursor-pointer"
        aria-expanded={isExpanded}
      >
        <div className="min-w-0">
          <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-oliva">
            Estoque, Vendas e Lucro da Vitrine (Só você vê)
          </p>
          <p className="text-xs text-[#666B62] truncate">
            {stats.totalPieces === 0
              ? 'Nenhuma peça cadastrada ainda'
              : `${stats.totalPieces} ${stats.totalPieces === 1 ? 'cadastro' : 'cadastros'} · ${stats.availableUnits} ${stats.availableUnits === 1 ? 'un. disponível' : 'un. disponíveis'} · ${stats.soldCards} ${stats.soldCards === 1 ? 'vendida' : 'vendidas'}`}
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
          {stats.totalPieces > 0 ? (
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
                  <span>Total Vendido</span>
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
                  <span>Lucro Bruto (Vend.)</span>
                </p>
                <p className="font-serif text-lg sm:text-xl font-bold text-[#4A3B1D] tabular-nums">
                  {stats.hasSoldWithCost
                    ? formatBrlPrice(stats.estimatedProfitOnSold)
                    : stats.costCount > 0
                      ? 'R$ 0,00'
                      : '—'}
                </p>
                <p className="text-[11px] text-[#6E5625] tabular-nums">
                  {stats.costCount === 0
                    ? 'Preencha Preço de Custo nas peças'
                    : `Custo invest.: ${formatBrlPrice(stats.totalCostInvested)}`}
                </p>
              </div>
            </div>
          ) : (
            <p className="text-xs text-[#666B62] pt-2">
              Toque em <strong>Adicionar Peça</strong> acima para cadastrar suas roupas e começar a
              acompanhar estoque, vendas e lucro aqui.
            </p>
          )}

          {stats.totalPieces > 0 && stats.missingCostCount > 0 && (
            <div className="flex items-start gap-2 p-2.5 rounded-xl bg-[#FEF3C7] border border-[#FCD34D] text-[#92400E] text-[11px] leading-relaxed">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span>
                <strong>{stats.missingCostCount}</strong>{' '}
                {stats.missingCostCount === 1 ? 'peça está' : 'peças estão'} sem{' '}
                <strong>Preço de Custo</strong> preenchido. O cálculo de lucro soma somente peças
                com custo informado.
              </span>
            </div>
          )}

          {/* Honest PDV Sync Status */}
          <div
            className={`rounded-xl border p-3 flex flex-wrap items-center justify-between gap-2.5 text-[11px] leading-relaxed ${
              pdvConnected
                ? 'bg-[#ECFDF5] border-[#86EFAC] text-[#166534]'
                : 'bg-[#FFF7ED] border-[#FDBA74] text-[#9A3412]'
            }`}
          >
            <div className="min-w-0 flex-1 space-y-0.5">
              <p className="font-bold">
                {pdvConnected
                  ? 'Calculadora Cérebro PDV conectada (Token ativo)'
                  : 'Calculadora Cérebro PDV ainda não está sincronizada'}
              </p>
              <p className="opacity-95">
                {pdvConnected
                  ? 'Novas peças e baixas marcadas aqui são enviadas ao PDV. Despesas fixas (aluguel/DAS), taxas e vendas feitas só no balcão do PDV ficam separadas.'
                  : 'Os números acima contam apenas o que está cadastrado aqui no site. Para enviar suas peças e puxar baixas do PDV, conecte o Token X-Brecho-Token.'}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              {pdvConnected && onSyncPdv && (
                <button
                  type="button"
                  onClick={onSyncPdv}
                  disabled={isSyncingPdv}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#166534] text-white font-bold hover:opacity-90 disabled:opacity-60 cursor-pointer"
                >
                  <ArrowDownUp
                    className={`w-3.5 h-3.5 ${isSyncingPdv ? 'animate-spin' : ''}`}
                    aria-hidden="true"
                  />
                  <span>{isSyncingPdv ? 'Sincronizando...' : 'Sincronizar'}</span>
                </button>
              )}
              {onOpenPdvConfig && (
                <button
                  type="button"
                  onClick={onOpenPdvConfig}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-bold cursor-pointer ${
                    pdvConnected
                      ? 'border border-[#166534]/40 bg-white text-[#166534] hover:bg-[#DCFCE7]'
                      : 'bg-[#9A3412] text-white hover:opacity-90'
                  }`}
                >
                  <Link2 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{pdvConnected ? 'Configurar PDV' : 'Conectar PDV'}</span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
