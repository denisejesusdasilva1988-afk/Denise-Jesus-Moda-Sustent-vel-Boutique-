import React from 'react';
import { MapPin, Package, Pencil, ShoppingBag, Truck } from 'lucide-react';
import { StorefrontInfoSectionConfig } from '../types';

interface InfoSectionProps {
  info: StorefrontInfoSectionConfig;
  isAdminMode: boolean;
  onOpenEditor: () => void;
}

export const InfoSection: React.FC<InfoSectionProps> = ({
  info,
  isAdminMode,
  onOpenEditor,
}) => {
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

        <div className="bg-linho border border-[#E2D9C8] rounded-xl p-5">
          <div className="flex items-center gap-2.5 text-oliva font-semibold text-sm mb-2">
            <Package className="w-4 h-4 shrink-0" aria-hidden="true" />
            <h3>{info.card3Title}</h3>
          </div>
          <p className="text-sm text-[#666B62] leading-relaxed">{info.card3Text}</p>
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
