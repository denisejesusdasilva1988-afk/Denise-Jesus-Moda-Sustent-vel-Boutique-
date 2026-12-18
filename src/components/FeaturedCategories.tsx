import React from 'react';
import { Pencil } from 'lucide-react';
import {
  FilterOption,
  PecaCategory,
  StorefrontCategoryCardConfig,
  StorefrontConfig,
} from '../types';

interface FeaturedCategoriesProps {
  activeFilter: FilterOption;
  storefront: StorefrontConfig;
  isAdminMode: boolean;
  onSelectCategory: (category: PecaCategory) => void;
  onOpenEditor: () => void;
}

export const FeaturedCategories: React.FC<FeaturedCategoriesProps> = ({
  activeFilter,
  storefront,
  isAdminMode,
  onSelectCategory,
  onOpenEditor,
}) => {
  const cards: ({ id: PecaCategory } & StorefrontCategoryCardConfig)[] = [
    { id: 'lotes', ...storefront.catLotes },
    { id: 'fardos', ...storefront.catFardos },
    { id: 'kit-4-brinde', ...storefront.catKit4 },
    { id: 'boutique', ...storefront.catBoutique },
    { id: 'moda-sustentavel', ...storefront.catModaSustentavel },
    { id: 'madureira', ...storefront.catMadureira },
  ];

  const visibleCards = isAdminMode ? cards : cards.filter((c) => c.visible);
  if (visibleCards.length === 0) return null;

  return (
    <section
      aria-label="Categorias em destaque"
      className="max-w-[1200px] mx-auto px-4 sm:px-6 pb-6"
    >
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-baseline gap-3">
          <h2 className="font-serif text-xl sm:text-2xl font-bold text-[#293527]">
            Categorias em Destaque
          </h2>
          <span className="text-xs text-[#666B62]">Toque para filtrar a vitrine</span>
        </div>

        {isAdminMode && (
          <button
            type="button"
            onClick={onOpenEditor}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#C5A059] bg-[#FFFDF9] text-[#3B4A38] text-xs font-semibold hover:bg-[#EAE2D3] transition-colors cursor-pointer"
          >
            <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Editar Categorias, Lotes &amp; Fardos</span>
          </button>
        )}
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 sm:gap-4">
        {visibleCards.map((cat) => {
          const isSelected = activeFilter === cat.id;
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => onSelectCategory(cat.id)}
              className={`text-left rounded-xl p-4 border transition-colors cursor-pointer ${
                !cat.visible ? 'opacity-60 border-dashed ' : ''
              }${
                isSelected
                  ? 'bg-[#3B4A38] border-[#3B4A38] text-white'
                  : 'bg-[#FFFDF9] border-[#E2D9C8] text-[#293527] hover:bg-[#EAE2D3]'
              }`}
            >
              <div className="flex items-center justify-between gap-1.5 mb-1">
                <p className="font-serif text-lg font-bold leading-tight">{cat.title}</p>
                {!cat.visible && isAdminMode && (
                  <span className="text-[10px] font-semibold uppercase tracking-wide px-1.5 py-0.5 rounded bg-[#EAE2D3] text-[#666B62]">
                    Oculto
                  </span>
                )}
              </div>
              <p
                className={`text-xs leading-relaxed ${
                  isSelected ? 'text-white/85' : 'text-[#666B62]'
                }`}
              >
                {cat.subtitle}
              </p>
            </button>
          );
        })}
      </div>
    </section>
  );
};
