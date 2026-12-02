import React from 'react';
import { FEATURED_CATEGORIES, FilterOption, PecaCategory } from '../types';

interface FeaturedCategoriesProps {
  activeFilter: FilterOption;
  onSelectCategory: (category: PecaCategory) => void;
}

export const FeaturedCategories: React.FC<FeaturedCategoriesProps> = ({
  activeFilter,
  onSelectCategory,
}) => {
  return (
    <section
      aria-label="Categorias em destaque"
      className="max-w-[1200px] mx-auto px-4 sm:px-6 pb-6"
    >
      <div className="mb-3 flex items-baseline justify-between gap-4">
        <h2 className="font-serif text-xl sm:text-2xl font-bold text-[#293527]">
          Categorias em Destaque
        </h2>
        <span className="text-xs text-[#666B62]">Toque para filtrar a vitrine</span>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {FEATURED_CATEGORIES.map((cat) => {
          const isSelected = activeFilter === cat.id;
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => onSelectCategory(cat.id)}
              className={`text-left rounded-xl p-4 border transition-colors cursor-pointer ${
                isSelected
                  ? 'bg-[#3B4A38] border-[#3B4A38] text-white'
                  : 'bg-[#FFFDF9] border-[#E2D9C8] text-[#293527] hover:bg-[#EAE2D3]'
              }`}
            >
              <p className="font-serif text-lg font-bold leading-tight mb-1">{cat.title}</p>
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
