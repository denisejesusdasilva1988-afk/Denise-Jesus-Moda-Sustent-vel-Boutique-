import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  LogIn,
  LogOut,
  ShieldCheck,
  Sparkles,
  Store,
  X,
} from 'lucide-react';
import { STORE_INFO } from '../types';
import { InfoPageTab } from './InfoPagesModal';

interface LoginModalProps {
  isOpen: boolean;
  brandName: string;
  logoUrl: string;
  isAuthLoading: boolean;
  signedInEmail?: string | null;
  isAdmin: boolean;
  ownedLojaId?: string | null;
  isTenantStore?: boolean;
  onClose: () => void;
  onSignInGoogle: () => Promise<string | null>;
  onSignOut: () => Promise<void>;
  onEnterAdminPanel: () => void;
  onOpenInfoPage: (tab: InfoPageTab) => void;
  onOpenCreateStore?: () => void;
  onGoToOwnedStore?: (slug: string) => void;
}

export const LoginModal: React.FC<LoginModalProps> = ({
  isOpen,
  brandName,
  logoUrl,
  isAuthLoading,
  signedInEmail,
  isAdmin,
  ownedLojaId,
  isTenantStore = false,
  onClose,
  onSignInGoogle,
  onSignOut,
  onEnterAdminPanel,
  onOpenInfoPage,
  onOpenCreateStore,
  onGoToOwnedStore,
}) => {
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [logoError, setLogoError] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setErrorMsg(null);
      setLogoError(false);
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleLoginClick = async () => {
    setErrorMsg(null);
    const err = await onSignInGoogle();
    if (err) {
      setErrorMsg(err);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/55 backdrop-blur-[2px] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="login-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md bg-linho-card border border-[#E2D9C8] rounded-2xl overflow-hidden shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="bg-oliva-escuro text-white px-6 py-5 border-b-2 border-dourado relative">
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar janela de login"
            className="absolute right-4 top-4 p-1.5 rounded-lg text-white/80 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>

          <div className="flex items-center gap-3.5 pr-8">
            <div className="w-12 h-12 rounded-xl bg-white border border-dourado overflow-hidden shrink-0 flex items-center justify-center p-0.5">
              {!logoError ? (
                <img
                  src={logoUrl}
                  alt={`Logo ${brandName}`}
                  referrerPolicy="no-referrer"
                  onError={() => setLogoError(true)}
                  className="w-full h-full object-contain rounded-lg"
                />
              ) : (
                <Store className="w-6 h-6 text-oliva" aria-hidden="true" />
              )}
            </div>
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#F7E7C4]">
                Área do Lojista
              </p>
              <h2 id="login-modal-title" className="font-serif text-xl font-bold leading-tight">
                {brandName || STORE_INFO.brandName}
              </h2>
            </div>
          </div>
        </div>

        {/* Content */}
        <div className="p-6 space-y-5">
          {signedInEmail && isAdmin ? (
            <div className="space-y-4">
              <div className="bg-[#DCFCE7] border border-[#22C55E] rounded-xl p-4 flex items-start gap-2.5 text-[#166534] text-xs">
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <p className="font-bold">Sessão administrativa ativa</p>
                  <p className="mt-0.5 break-all">{signedInEmail}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  onEnterAdminPanel();
                  onClose();
                }}
                className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-oliva text-white text-sm font-semibold hover:bg-oliva-escuro transition-colors cursor-pointer"
              >
                <Store className="w-4 h-4" aria-hidden="true" />
                <span>Abrir Painel da Loja</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  void onSignOut();
                  onClose();
                }}
                className="w-full inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl border border-[#E2D9C8] bg-linho text-oliva-escuro text-xs font-semibold hover:bg-[#EAE2D3] transition-colors cursor-pointer"
              >
                <LogOut className="w-4 h-4" aria-hidden="true" />
                <span>Sair da Conta</span>
              </button>
            </div>
          ) : (
            <>
              <div className="space-y-1.5 text-center">
                <h3 className="font-serif text-lg font-bold text-oliva-escuro">
                  Entre para gerenciar sua vitrine
                </h3>
                <p className="text-xs text-[#5E635A] leading-relaxed">
                  Clientes que só querem ver peças e comprar <strong>não precisam de login</strong>.
                  O acesso abaixo é exclusivo para administração da loja.
                </p>
              </div>

              {errorMsg && (
                <div
                  role="alert"
                  className="p-3 rounded-xl bg-[#FEE2E2] border border-[#FCA5A5] text-[#991B1B] text-xs font-medium leading-relaxed"
                >
                  {errorMsg}
                </div>
              )}

              <button
                type="button"
                disabled={isAuthLoading}
                onClick={() => void handleLoginClick()}
                className="w-full inline-flex items-center justify-center gap-2.5 px-5 py-3 rounded-xl bg-oliva text-white text-sm font-semibold hover:bg-oliva-escuro transition-colors disabled:opacity-60 cursor-pointer"
              >
                <LogIn className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{isAuthLoading ? 'Conectando com o Google...' : 'Entrar com Google'}</span>
              </button>

              <div className="flex items-center gap-2 justify-center text-[11px] text-[#5E635A]">
                <ShieldCheck className="w-3.5 h-3.5 text-oliva shrink-0" aria-hidden="true" />
                <span>Login seguro com verificação Google · Proteção em nuvem</span>
              </div>

              <div className="pt-4 border-t border-[#E2D9C8] space-y-2.5">
                <div className="bg-linho border border-dourado/70 rounded-xl p-3.5 space-y-2.5">
                  <p className="text-xs font-bold text-oliva-escuro flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-dourado shrink-0" aria-hidden="true" />
                    <span>
                      {ownedLojaId
                        ? 'Você já tem uma loja cadastrada!'
                        : 'Quer sua própria loja online profissional?'}
                    </span>
                  </p>
                  <p className="text-[11px] text-[#5E635A] leading-relaxed">
                    {ownedLojaId ? (
                      <>
                        Acesse sua vitrine exclusiva{' '}
                        <strong className="text-oliva-escuro">?loja={ownedLojaId}</strong> para
                        gerenciar suas peças e vendas.
                      </>
                    ) : (
                      <>
                        No modo multi-loja do <strong>Site Inteligente para Lojista</strong> você
                        reserva seu próprio link e painel isolado, com ativação rápida após o
                        pagamento do plano mensal.
                      </>
                    )}
                  </p>
                  {ownedLojaId && onGoToOwnedStore ? (
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onGoToOwnedStore(ownedLojaId);
                      }}
                      className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-dourado text-oliva-escuro text-xs font-bold hover:bg-[#D4B26E] transition-colors cursor-pointer"
                    >
                      <Store className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Abrir Minha Loja ({ownedLojaId})</span>
                    </button>
                  ) : onOpenCreateStore ? (
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onOpenCreateStore();
                      }}
                      className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-dourado text-oliva-escuro text-xs font-bold hover:bg-[#D4B26E] transition-colors cursor-pointer"
                    >
                      <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Criar Minha Loja</span>
                    </button>
                  ) : null}

                  <div className="flex items-center justify-between gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onOpenInfoPage('sobre');
                      }}
                      className="text-[11px] font-bold text-oliva hover:underline cursor-pointer"
                    >
                      Ver apresentação e planos →
                    </button>
                    {signedInEmail && !isAdmin && (
                      <button
                        type="button"
                        onClick={() => {
                          void onSignOut();
                          onClose();
                        }}
                        className="text-[11px] font-semibold text-[#666B62] hover:text-oliva-escuro underline cursor-pointer"
                      >
                        Trocar conta
                      </button>
                    )}
                  </div>
                </div>
              </div>
              {isTenantStore && !isAdmin && signedInEmail && (
                <p className="text-[11px] text-center text-[#92400E] bg-[#FEF3C7] border border-[#FCD34D] rounded-lg px-3 py-2">
                  Você entrou como <strong>{signedInEmail}</strong>, mas esta vitrine pertence a
                  outro lojista.
                </p>
              )}
            </>
          )}

          {/* Legal consent links */}
          <div className="pt-3 border-t border-[#E2D9C8] text-center text-[11px] text-[#5E635A] leading-relaxed">
            Ao entrar, você concorda com os{' '}
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenInfoPage('termos');
              }}
              className="font-semibold text-oliva underline cursor-pointer"
            >
              Termos de Uso
            </button>{' '}
            e a{' '}
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenInfoPage('privacidade');
              }}
              className="font-semibold text-oliva underline cursor-pointer"
            >
              Política de Privacidade
            </button>
            .{' '}
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenInfoPage('excluir-conta');
              }}
              className="font-semibold text-[#666B62] hover:text-oliva underline cursor-pointer"
            >
              Excluir conta
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
