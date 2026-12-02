import React from 'react';
import { Lock, ShoppingBag, Unlock } from 'lucide-react';
import { STORE_INFO } from '../types';

interface NavbarProps {
  isAdminMode: boolean;
  isAuthLoading: boolean;
  bagCount: number;
  onToggleAdmin: () => void;
  onOpenBag: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  isAdminMode,
  isAuthLoading,
  bagCount,
  onToggleAdmin,
  onOpenBag,
}) => {
  return (
    <header className="sticky top-0 z-40 bg-[#FFFDF9]/95 backdrop-blur-sm border-b border-[#E2D9C8]">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single-line Brand Wordmark */}
        <a
          href="#topo"
          className="font-serif text-xl sm:text-2xl font-bold tracking-tight text-[#3B4A38] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#3B4A38]"
        >
          {STORE_INFO.brandName}
        </a>

        {/* Zone 2: Clean single-line navigation links */}
        <nav
          aria-label="Navegação principal"
          className="hidden md:flex items-center gap-6 text-sm font-medium text-[#666B62]"
        >
          <a
            href="#vitrine"
            className="hover:text-[#293527] transition-colors whitespace-nowrap shrink-0"
          >
            Vitrine
          </a>
          <a
            href="#destaque-kit"
            className="hover:text-[#293527] transition-colors whitespace-nowrap shrink-0"
          >
            Loja do 10
          </a>
          <a
            href="#entrega"
            className="hover:text-[#293527] transition-colors whitespace-nowrap shrink-0"
          >
            Entrega e Retirada
          </a>
          <a
            href="#atacado"
            className="hover:text-[#293527] transition-colors whitespace-nowrap shrink-0"
          >
            Atacado
          </a>
        </nav>

        {/* Zone 3: Primary action + bag indicator when items exist */}
        <div className="flex items-center gap-3 shrink-0">
          {bagCount > 0 && (
            <button
              type="button"
              onClick={onOpenBag}
              aria-label={`Abrir sacola com ${bagCount} peças`}
              className="relative inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#E2D9C8] bg-[#F7F3EB] text-[#293527] text-xs font-semibold hover:bg-[#EAE2D3] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ShoppingBag className="w-4 h-4 text-[#3B4A38]" aria-hidden="true" />
              <span className="tabular-nums">{bagCount}</span>
            </button>
          )}

          <button
            type="button"
            onClick={onToggleAdmin}
            disabled={isAuthLoading}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60 ${
              isAdminMode
                ? 'bg-[#293527] text-white hover:bg-[#3B4A38]'
                : 'border border-[#3B4A38] text-[#3B4A38] bg-transparent hover:bg-[#3B4A38] hover:text-white'
            }`}
          >
            {isAdminMode ? (
              <Unlock className="w-3.5 h-3.5" aria-hidden="true" />
            ) : (
              <Lock className="w-3.5 h-3.5" aria-hidden="true" />
            )}
            <span>{isAuthLoading ? 'Conectando...' : isAdminMode ? 'Sair do Gerenciar' : 'Gerenciar Loja'}</span>
          </button>
        </div>
      </div>
    </header>
  );
};
