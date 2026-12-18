import React from 'react';
import { Bell, BellRing, Lock, ShoppingBag, Unlock } from 'lucide-react';
import { STORE_INFO } from '../types';

interface NavbarProps {
  brandName: string;
  isAdminMode: boolean;
  isAuthLoading: boolean;
  bagCount: number;
  isPushActive?: boolean;
  onToggleAdmin: () => void;
  onOpenBag: () => void;
  onSelectLotes: () => void;
  onSelectFardos: () => void;
  onClickBell?: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  brandName,
  isAdminMode,
  isAuthLoading,
  bagCount,
  isPushActive = false,
  onToggleAdmin,
  onOpenBag,
  onSelectLotes,
  onSelectFardos,
  onClickBell,
}) => {
  return (
    <header className="sticky top-0 z-40 bg-[#FFFDF9]/95 backdrop-blur-sm border-b border-[#E2D9C8]">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-6">
        {/* Zone 1: Single-line Brand Wordmark */}
        <a
          href="#topo"
          className="font-serif text-xl sm:text-2xl font-bold tracking-tight text-[#3B4A38] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#3B4A38]"
        >
          {brandName || STORE_INFO.brandName}
        </a>

        {/* Zone 2: Clean single-line navigation links */}
        <nav
          aria-label="Navegação principal"
          className="hidden md:flex items-center gap-5 text-sm font-medium text-[#666B62]"
        >
          <a
            href="#vitrine"
            className="hover:text-[#293527] transition-colors whitespace-nowrap shrink-0"
          >
            Novidades
          </a>
          <a
            href="#comunidade-vip"
            className="hover:text-[#293527] transition-colors whitespace-nowrap shrink-0"
          >
            Grupo VIP
          </a>
          <a
            href="#loja-fisica"
            className="hover:text-[#293527] transition-colors whitespace-nowrap shrink-0"
          >
            Loja &amp; Agenda
          </a>
          <button
            type="button"
            onClick={onSelectLotes}
            className="hover:text-[#293527] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Lotes
          </button>
          <button
            type="button"
            onClick={onSelectFardos}
            className="hover:text-[#293527] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Fardos
          </button>
          <a
            href="#entrega"
            className="hover:text-[#293527] transition-colors whitespace-nowrap shrink-0"
          >
            Entrega
          </a>
        </nav>

        {/* Zone 3: Push bell + bag indicator + admin action */}
        <div className="flex items-center gap-2.5 shrink-0">
          {onClickBell && (
            <button
              type="button"
              onClick={onClickBell}
              aria-label={isPushActive ? 'Notificações push ativas' : 'Ativar notificações push'}
              title="Notificações Push Brechó D.J · Loja do 10"
              className={`inline-flex items-center justify-center p-2 rounded-lg border transition-colors shrink-0 cursor-pointer ${
                isPushActive
                  ? 'border-[#22C55E] bg-[#DCFCE7] text-[#166534] hover:bg-[#BBF7D0]'
                  : 'border-[#E2D9C8] bg-[#F7F3EB] text-[#3B4A38] hover:bg-[#EAE2D3]'
              }`}
            >
              {isPushActive ? (
                <BellRing className="w-4 h-4" aria-hidden="true" />
              ) : (
                <Bell className="w-4 h-4" aria-hidden="true" />
              )}
            </button>
          )}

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
