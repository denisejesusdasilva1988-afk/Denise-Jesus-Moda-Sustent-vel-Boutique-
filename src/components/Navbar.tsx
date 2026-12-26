import React, { useEffect, useState } from 'react';
import { Bell, BellRing, Lock, LogOut, RefreshCw, ShoppingBag, Store, Unlock } from 'lucide-react';
import { STORE_INFO } from '../types';

interface NavbarProps {
  brandName: string;
  logoUrl?: string;
  isMainStore?: boolean;
  isSignedIn?: boolean;
  isAdmin?: boolean;
  isAdminMode: boolean;
  isAuthLoading: boolean;
  bagCount: number;
  isPushActive?: boolean;
  isUpdatingApp?: boolean;
  onToggleAdmin: () => void;
  onSignOut?: () => void;
  onOpenBag: () => void;
  onSelectLotes: () => void;
  onSelectFardos: () => void;
  onClickBell?: () => void;
  onUpdateApp?: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  brandName,
  logoUrl,
  isMainStore = true,
  isSignedIn = false,
  isAdmin = false,
  isAdminMode,
  isAuthLoading,
  bagCount,
  isPushActive = false,
  isUpdatingApp = false,
  onToggleAdmin,
  onSignOut,
  onOpenBag,
  onSelectLotes,
  onSelectFardos,
  onClickBell,
  onUpdateApp,
}) => {
  const [logoError, setLogoError] = useState(false);
  const appIconSrc = `${import.meta.env.BASE_URL || './'}compras-pdv-192.png`;
  const resolvedLogo = isMainStore ? appIconSrc : logoUrl || STORE_INFO.defaultLogo;
  const isNewIcon =
    isMainStore ||
    resolvedLogo.includes('compras-pdv-') ||
    resolvedLogo.includes('pwa-512x512.png') ||
    resolvedLogo.includes('pwa-192x192.png');

  useEffect(() => {
    setLogoError(false);
  }, [resolvedLogo]);

  return (
    <header className="sticky top-0 z-40 bg-linho-card/95 backdrop-blur-sm border-b border-[#E2D9C8]">
      <div className="max-w-[1200px] mx-auto px-3 sm:px-6 h-16 flex items-center justify-between gap-2 sm:gap-6">
        {/* Zone 1: Brand Logo Icon + Single-line Wordmark */}
        <a
          href="#topo"
          className="inline-flex items-center gap-2.5 min-w-0 shrink focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-oliva"
        >
          <span
            className={`w-9 h-9 rounded-xl overflow-hidden shrink-0 flex items-center justify-center border ${
              isNewIcon
                ? 'bg-[#121212] border-dourado/80'
                : 'bg-white border-[#E2D9C8] p-0.5'
            }`}
          >
            {!logoError ? (
              <img
                src={resolvedLogo}
                alt={`Ícone ${brandName || STORE_INFO.brandName}`}
                referrerPolicy="no-referrer"
                onError={() => setLogoError(true)}
                className={`w-full h-full ${isNewIcon ? 'object-cover' : 'object-contain rounded-lg'}`}
              />
            ) : (
              <Store className="w-4 h-4 text-dourado" aria-hidden="true" />
            )}
          </span>
          <span className="font-serif text-lg sm:text-2xl font-bold tracking-tight text-oliva truncate">
            {brandName || STORE_INFO.brandName}
          </span>
        </a>

        {/* Zone 2: Clean single-line navigation links */}
        <nav
          aria-label="Navegação principal"
          className="hidden md:flex items-center gap-5 text-sm font-medium text-[#666B62]"
        >
          <a
            href="#vitrine"
            className="hover:text-oliva-escuro transition-colors whitespace-nowrap shrink-0"
          >
            Novidades
          </a>
          <a
            href="#comunidade-vip"
            className="hover:text-oliva-escuro transition-colors whitespace-nowrap shrink-0"
          >
            Grupo VIP
          </a>
          <a
            href="#loja-fisica"
            className="hover:text-oliva-escuro transition-colors whitespace-nowrap shrink-0"
          >
            Loja &amp; Agenda
          </a>
          <button
            type="button"
            onClick={onSelectLotes}
            className="hover:text-oliva-escuro transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Lotes
          </button>
          <button
            type="button"
            onClick={onSelectFardos}
            className="hover:text-oliva-escuro transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Fardos
          </button>
          <a
            href="#entrega"
            className="hover:text-oliva-escuro transition-colors whitespace-nowrap shrink-0"
          >
            Entrega
          </a>
        </nav>

        {/* Zone 3: Push bell + bag indicator + admin action + sign out */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          {onUpdateApp && (
            <button
              type="button"
              onClick={onUpdateApp}
              disabled={isUpdatingApp}
              aria-label="Atualizar aplicativo para a versão mais recente"
              title="Atualizar Aplicativo"
              className="inline-flex items-center justify-center p-2 rounded-lg border border-[#E2D9C8] bg-linho text-oliva hover:bg-[#EAE2D3] transition-colors shrink-0 cursor-pointer disabled:opacity-60"
            >
              <RefreshCw
                className={`w-4 h-4 ${isUpdatingApp ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
            </button>
          )}

          {onClickBell && (
            <button
              type="button"
              onClick={onClickBell}
              aria-label={isPushActive ? 'Notificações push ativas' : 'Ativar notificações push'}
              title="Notificações Push"
              className={`inline-flex items-center justify-center p-2 rounded-lg border transition-colors shrink-0 cursor-pointer ${
                isPushActive
                  ? 'border-[#22C55E] bg-[#DCFCE7] text-[#166534] hover:bg-[#BBF7D0]'
                  : 'border-[#E2D9C8] bg-linho text-oliva hover:bg-[#EAE2D3]'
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
              className="relative inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-2 rounded-lg border border-[#E2D9C8] bg-linho text-oliva-escuro text-xs font-semibold hover:bg-[#EAE2D3] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ShoppingBag className="w-4 h-4 text-oliva" aria-hidden="true" />
              <span className="tabular-nums">{bagCount}</span>
            </button>
          )}

          <button
            type="button"
            onClick={onToggleAdmin}
            disabled={isAuthLoading}
            className={`inline-flex items-center gap-1.5 px-2.5 sm:px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60 ${
              isAdminMode
                ? 'bg-oliva-escuro text-white hover:bg-oliva'
                : 'border border-oliva text-oliva bg-transparent hover:bg-oliva hover:text-white'
            }`}
          >
            {isAdminMode ? (
              <Unlock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            ) : (
              <Lock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            )}
            <span className="hidden sm:inline">
              {isAuthLoading ? 'Conectando...' : isAdminMode ? 'Ver Vitrine' : 'Gerenciar Loja'}
            </span>
            <span className="sm:hidden">
              {isAuthLoading
                ? '...'
                : isAdminMode
                  ? 'Vitrine'
                  : isAdmin
                    ? 'Gerenciar'
                    : 'Entrar'}
            </span>
          </button>

          {isSignedIn && onSignOut && (
            <button
              type="button"
              onClick={onSignOut}
              disabled={isAuthLoading}
              aria-label="Sair da conta para trocar ou logar novamente"
              title="Sair da conta para logar novamente"
              className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-2 rounded-lg border border-[#FCA5A5] bg-[#FEE2E2] text-[#991B1B] text-xs font-semibold hover:bg-[#FECACA] transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
            >
              <LogOut className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>Sair</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
};
