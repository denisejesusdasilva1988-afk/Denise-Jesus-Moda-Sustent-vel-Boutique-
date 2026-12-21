import React, { useState } from 'react';
import {
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  LogIn,
  LogOut,
  Mail,
  RefreshCw,
  Share2,
  ShieldCheck,
  Sparkles,
  Store,
  UserPlus,
} from 'lucide-react';
import { formatCpf, isValidCpf, stripCpf } from '../utils/cpf';
import { buildCreateStoreUrl } from '../utils/tenantPaths';
import { InfoPageTab } from './InfoPagesModal';

interface AppEntryScreenProps {
  authInitialized: boolean;
  isAuthLoading: boolean;
  signedInEmail?: string | null;
  emailVerified?: boolean;
  userCpfMasked?: string | null;
  isSuperAdmin: boolean;
  ownedLojaId?: string | null;
  onSignInGoogle: () => Promise<string | null>;
  onSignInEmail: (identifier: string, password: string) => Promise<string | null>;
  onCreateEmailAccount: (payload: {
    email: string;
    cpf: string;
    password: string;
  }) => Promise<{ error?: string; warning?: string } | null>;
  onResetPassword: (email: string) => Promise<string | null>;
  onResetPasswordByCpf: (cpf: string) => Promise<{ error?: string; maskedEmail?: string }>;
  onLinkCpf: (cpf: string) => Promise<{ error?: string; cpfMasked?: string }>;
  onResendVerification: () => Promise<string | null>;
  onRefreshVerification: () => Promise<boolean>;
  onSignOut: () => Promise<void>;
  onOpenFlagshipStore: () => void;
  onOpenOwnedStore: (slug: string) => void;
  onOpenCreateStore: () => void;
  onOpenSuperAdminStores: () => void;
  onCopyStoreLink: (slug: string | null) => void;
  onOpenInfoPage: (tab: InfoPageTab) => void;
}

type AuthTab = 'login' | 'register' | 'reset';
type ResetMode = 'cpf' | 'email';

const APP_ICON_SRC = `${import.meta.env.BASE_URL || './'}compras-pdv-192.png`;

export const AppEntryScreen: React.FC<AppEntryScreenProps> = ({
  authInitialized,
  isAuthLoading,
  signedInEmail,
  emailVerified = true,
  userCpfMasked = null,
  isSuperAdmin,
  ownedLojaId,
  onSignInGoogle,
  onSignInEmail,
  onCreateEmailAccount,
  onResetPassword,
  onResetPasswordByCpf,
  onLinkCpf,
  onResendVerification,
  onRefreshVerification,
  onSignOut,
  onOpenFlagshipStore,
  onOpenOwnedStore,
  onOpenCreateStore,
  onOpenSuperAdminStores,
  onCopyStoreLink,
  onOpenInfoPage,
}) => {
  const [tab, setTab] = useState<AuthTab>('register');
  const [resetMode, setResetMode] = useState<ResetMode>('cpf');

  const [loginIdentifier, setLoginIdentifier] = useState('');
  const [emailInput, setEmailInput] = useState('');
  const [cpfInput, setCpfInput] = useState('');
  const [passwordInput, setPasswordInput] = useState('');
  const [confirmPasswordInput, setConfirmPasswordInput] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [linkCpfInput, setLinkCpfInput] = useState('');
  const [isLinkingCpf, setIsLinkingCpf] = useState(false);
  const [isSendingVerify, setIsSendingVerify] = useState(false);
  const [isCheckingVerify, setIsCheckingVerify] = useState(false);

  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [iconError, setIconError] = useState(false);

  const clearMessages = () => {
    setErrorMsg(null);
    setSuccessMsg(null);
  };

  const handleLoginIdentifierChange = (raw: string) => {
    if (!raw.includes('@') && /^[0-9.\-\s]*$/.test(raw) && stripCpf(raw).length > 0) {
      setLoginIdentifier(formatCpf(raw));
    } else {
      setLoginIdentifier(raw);
    }
  };

  const handleGoogleClick = async () => {
    clearMessages();
    const err = await onSignInGoogle();
    if (err) setErrorMsg(err);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    clearMessages();

    if (tab === 'reset') {
      if (resetMode === 'cpf') {
        if (!isValidCpf(cpfInput)) {
          setErrorMsg('Digite um CPF válido com 11 dígitos.');
          return;
        }
        const res = await onResetPasswordByCpf(cpfInput);
        if (res.error) {
          setErrorMsg(res.error);
        } else {
          setSuccessMsg(
            `Sua conta está no e-mail ${res.maskedEmail || 'cadastrado'}. Enviamos o link de nova senha para essa caixa de entrada (confira também o spam).`,
          );
          setCpfInput('');
        }
        return;
      }

      const cleanEmail = emailInput.trim().toLowerCase();
      if (!cleanEmail || !cleanEmail.includes('@')) {
        setErrorMsg('Digite um e-mail válido.');
        return;
      }
      const err = await onResetPassword(cleanEmail);
      if (err) {
        setErrorMsg(err);
      } else {
        setSuccessMsg(
          'Enviamos um link para redefinir sua senha. Confira sua caixa de entrada e o spam.',
        );
      }
      return;
    }

    if (tab === 'register') {
      const cleanEmail = emailInput.trim().toLowerCase();
      if (!cleanEmail || !cleanEmail.includes('@')) {
        setErrorMsg('Digite um e-mail válido.');
        return;
      }
      if (!isValidCpf(cpfInput)) {
        setErrorMsg('Digite um CPF válido com 11 dígitos.');
        return;
      }
      if (passwordInput.length < 6) {
        setErrorMsg('A senha precisa ter pelo menos 6 caracteres.');
        return;
      }
      if (passwordInput !== confirmPasswordInput) {
        setErrorMsg('As senhas não conferem. Digite exatamente a mesma senha.');
        return;
      }

      const res = await onCreateEmailAccount({
        email: cleanEmail,
        cpf: cpfInput,
        password: passwordInput,
      });
      if (res?.error) {
        setErrorMsg(res.error);
      } else {
        setSuccessMsg(
          res?.warning ||
            'Cadastro criado! Enviamos um link de confirmação para o seu e-mail. Confirme para liberar sua conta.',
        );
        setPasswordInput('');
        setConfirmPasswordInput('');
      }
      return;
    }

    // Login tab
    const cleanId = loginIdentifier.trim();
    if (!cleanId) {
      setErrorMsg('Digite seu e-mail ou CPF.');
      return;
    }
    if (!cleanId.includes('@') && !isValidCpf(cleanId)) {
      setErrorMsg('Digite um e-mail válido ou um CPF válido com 11 dígitos.');
      return;
    }
    if (passwordInput.length < 6) {
      setErrorMsg('A senha precisa ter pelo menos 6 caracteres.');
      return;
    }
    const err = await onSignInEmail(cleanId, passwordInput);
    if (err) setErrorMsg(err);
  };

  const handleLinkCpfSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    clearMessages();
    if (!isValidCpf(linkCpfInput)) {
      setErrorMsg('Digite um CPF válido com 11 dígitos.');
      return;
    }
    setIsLinkingCpf(true);
    try {
      const res = await onLinkCpf(linkCpfInput);
      if (res.error) {
        setErrorMsg(res.error);
      } else {
        setSuccessMsg(
          `CPF (${res.cpfMasked || '***.***.***-**'}) vinculado! Agora você pode recuperar e-mail e senha usando seu CPF.`,
        );
        setLinkCpfInput('');
      }
    } finally {
      setIsLinkingCpf(false);
    }
  };

  const handleResendClick = async () => {
    clearMessages();
    setIsSendingVerify(true);
    try {
      const err = await onResendVerification();
      if (err) {
        setErrorMsg(err);
      } else {
        setSuccessMsg(
          'Novo link enviado! Abra seu e-mail, clique no link e toque em "Já confirmei".',
        );
      }
    } finally {
      setIsSendingVerify(false);
    }
  };

  const handleCheckVerifyClick = async () => {
    clearMessages();
    setIsCheckingVerify(true);
    try {
      const ok = await onRefreshVerification();
      if (!ok) {
        setErrorMsg(
          'Seu e-mail ainda consta como não confirmado. Abra o link enviado para sua caixa de entrada (ou spam).',
        );
      }
    } finally {
      setIsCheckingVerify(false);
    }
  };

  if (!authInitialized) {
    return (
      <div className="min-h-screen bg-[#121212] text-white flex flex-col items-center justify-center p-6 gap-4">
        <div className="w-20 h-20 rounded-2xl overflow-hidden border-2 border-dourado/80 bg-[#121212] shadow-lg">
          {!iconError ? (
            <img
              src={APP_ICON_SRC}
              alt="Compras Inteligente PDV"
              onError={() => setIconError(true)}
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center">
              <Store className="w-9 h-9 text-dourado" aria-hidden="true" />
            </div>
          )}
        </div>
        <div className="text-center space-y-1">
          <h1 className="font-serif text-2xl font-bold tracking-wide text-[#F7E7C4]">
            Compras Inteligente PDV
          </h1>
          <p className="text-xs text-white/60">Carregando aplicativo...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#121212] text-texto flex flex-col">
      {/* Top App Brand Header */}
      <header className="px-5 pt-8 pb-6 text-center text-white shrink-0">
        <div className="w-18 h-18 mx-auto rounded-2xl overflow-hidden border-2 border-dourado/90 bg-[#121212] shadow-lg mb-3.5">
          {!iconError ? (
            <img
              src={APP_ICON_SRC}
              alt="Ícone Compras Inteligente PDV"
              onError={() => setIconError(true)}
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center">
              <Store className="w-8 h-8 text-dourado" aria-hidden="true" />
            </div>
          )}
        </div>
        <h1 className="font-serif text-2xl sm:text-3xl font-bold text-[#F7E7C4] leading-tight">
          Compras Inteligente PDV
        </h1>
        <p className="text-xs text-white/75 mt-1 max-w-xs mx-auto leading-relaxed">
          {signedInEmail
            ? 'Sua conta está conectada. Gerencie sua loja e compartilhe seu link exclusivo.'
            : 'Entre ou crie sua conta para abrir e gerenciar sua própria loja online.'}
        </p>
      </header>

      {/* Main Card */}
      <main className="flex-1 flex flex-col items-center px-4 pb-8">
        <div className="w-full max-w-md bg-linho-card border border-[#E2D9C8] rounded-3xl p-5 sm:p-6 shadow-2xl space-y-4">
          {errorMsg && (
            <div
              role="alert"
              className="p-3 rounded-xl bg-[#FEE2E2] border border-[#FCA5A5] text-[#991B1B] text-xs font-medium leading-relaxed"
            >
              {errorMsg}
            </div>
          )}

          {successMsg && (
            <div
              role="status"
              className="p-3 rounded-xl bg-[#DCFCE7] border border-[#86EFAC] text-[#166534] text-xs font-medium leading-relaxed"
            >
              {successMsg}
            </div>
          )}

          {signedInEmail && !emailVerified ? (
            <div className="space-y-4">
              <div className="p-4 rounded-2xl bg-[#FEF3C7] border border-[#F59E0B] text-[#92400E] text-xs space-y-2 leading-relaxed">
                <p className="font-bold text-sm">Confirme seu e-mail para liberar o app</p>
                <p>
                  Enviamos um link de confirmação para{' '}
                  <strong className="break-all">{signedInEmail}</strong>. Abra sua caixa de
                  entrada (confira também o spam) e clique no link.
                </p>
              </div>

              <button
                type="button"
                disabled={isCheckingVerify}
                onClick={() => void handleCheckVerifyClick()}
                className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-oliva text-white text-sm font-semibold hover:bg-oliva-escuro disabled:opacity-60 cursor-pointer"
              >
                <RefreshCw
                  className={`w-4 h-4 ${isCheckingVerify ? 'animate-spin' : ''}`}
                  aria-hidden="true"
                />
                <span>{isCheckingVerify ? 'Verificando...' : 'Já confirmei meu e-mail'}</span>
              </button>

              <button
                type="button"
                disabled={isSendingVerify}
                onClick={() => void handleResendClick()}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-[#D8CEBB] bg-white text-oliva-escuro text-xs font-bold hover:bg-linho disabled:opacity-60 cursor-pointer"
              >
                <Mail className="w-4 h-4 text-oliva" aria-hidden="true" />
                <span>{isSendingVerify ? 'Reenviando...' : 'Reenviar e-mail de confirmação'}</span>
              </button>

              <button
                type="button"
                onClick={() => void onSignOut()}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-[#FCA5A5] bg-[#FEE2E2] text-[#991B1B] text-xs font-semibold hover:bg-[#FECACA] cursor-pointer"
              >
                <LogOut className="w-4 h-4" aria-hidden="true" />
                <span>Sair da Conta</span>
              </button>
            </div>
          ) : signedInEmail && emailVerified ? (
            <div className="space-y-4">
              <div className="bg-[#DCFCE7] border border-[#22C55E] rounded-2xl p-4 flex items-start gap-2.5 text-[#166534] text-xs">
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                <div className="min-w-0">
                  <p className="font-bold">Conta conectada</p>
                  <p className="mt-0.5 break-all">{signedInEmail}</p>
                  {userCpfMasked && (
                    <p className="mt-1 text-[11px] font-semibold">
                      CPF vinculado: {userCpfMasked}
                    </p>
                  )}
                </div>
              </div>

              {!userCpfMasked && (
                <form
                  onSubmit={(e) => void handleLinkCpfSubmit(e)}
                  className="bg-linho border border-[#E2D9C8] rounded-2xl p-4 space-y-2.5"
                >
                  <p className="text-xs font-bold text-oliva-escuro">
                    Vincule seu CPF (segurança)
                  </p>
                  <p className="text-[11px] text-[#5E635A] leading-relaxed">
                    Se um dia esquecer seu e-mail ou senha, você recupera usando seu CPF.
                  </p>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      inputMode="numeric"
                      value={linkCpfInput}
                      onChange={(e) => setLinkCpfInput(formatCpf(e.target.value))}
                      placeholder="000.000.000-00"
                      maxLength={14}
                      aria-label="CPF para vincular à conta"
                      className="flex-1 min-w-0 px-3 py-2 rounded-xl border border-[#D8CEBB] bg-white text-xs text-texto focus:outline-none focus:border-oliva"
                    />
                    <button
                      type="submit"
                      disabled={isLinkingCpf}
                      className="px-3.5 py-2 rounded-xl bg-oliva text-white text-xs font-semibold hover:bg-oliva-escuro disabled:opacity-60 cursor-pointer shrink-0"
                    >
                      {isLinkingCpf ? 'Salvando...' : 'Salvar'}
                    </button>
                  </div>
                </form>
              )}

              {isSuperAdmin ? (
                <div className="space-y-2.5">
                  <button
                    type="button"
                    onClick={onOpenFlagshipStore}
                    className="w-full inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-xl bg-oliva text-white text-sm font-bold hover:bg-oliva-escuro transition-colors cursor-pointer"
                  >
                    <Store className="w-4 h-4" aria-hidden="true" />
                    <span>Abrir Minha Loja (Painel)</span>
                  </button>
                  <button
                    type="button"
                    onClick={onOpenSuperAdminStores}
                    className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-oliva-escuro text-[#F7E7C4] text-xs font-bold hover:opacity-95 transition-opacity cursor-pointer"
                  >
                    <ShieldCheck className="w-4 h-4" aria-hidden="true" />
                    <span>Lojas, Cortesia &amp; Meu Pix (SaaS)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onCopyStoreLink(null)}
                    className="w-full inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl border border-dourado bg-linho text-oliva-escuro text-xs font-bold hover:bg-[#EAE2D3] transition-colors cursor-pointer"
                  >
                    <Share2 className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Compartilhar Link da Loja</span>
                  </button>
                  <a
                    href={`https://wa.me/?text=${encodeURIComponent(
                      `Amiga, olha esse aplicativo para montar sua própria loja online com link exclusivo e pedidos pelo WhatsApp! Clique aqui para criar a sua: ${buildCreateStoreUrl()}`,
                    )}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-dourado text-oliva-escuro text-xs font-bold hover:bg-[#D4B26E] transition-colors"
                  >
                    <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Convidar Amigas (Criar Loja)</span>
                  </a>
                </div>
              ) : ownedLojaId ? (
                <div className="space-y-2.5">
                  <button
                    type="button"
                    onClick={() => onOpenOwnedStore(ownedLojaId)}
                    className="w-full inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-xl bg-oliva text-white text-sm font-bold hover:bg-oliva-escuro transition-colors cursor-pointer"
                  >
                    <Store className="w-4 h-4" aria-hidden="true" />
                    <span>Abrir Minha Loja</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onCopyStoreLink(ownedLojaId)}
                    className="w-full inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl border border-dourado bg-linho text-oliva-escuro text-xs font-bold hover:bg-[#EAE2D3] transition-colors cursor-pointer"
                  >
                    <Share2 className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Compartilhar Link da Loja</span>
                  </button>
                </div>
              ) : (
                <div className="bg-linho border border-dourado/80 rounded-2xl p-4 space-y-3 text-center">
                  <p className="text-sm font-bold text-oliva-escuro">
                    Crie sua loja online do zero
                  </p>
                  <p className="text-xs text-[#5E635A] leading-relaxed">
                    Sua loja terá link próprio, fotos independentes, seu WhatsApp e painel
                    separado de todas as outras lojas.
                  </p>
                  <button
                    type="button"
                    onClick={onOpenCreateStore}
                    className="w-full inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-xl bg-dourado text-oliva-escuro text-sm font-bold hover:bg-[#D4B26E] transition-colors cursor-pointer"
                  >
                    <Sparkles className="w-4 h-4" aria-hidden="true" />
                    <span>Criar Minha Loja</span>
                  </button>
                </div>
              )}

              <button
                type="button"
                onClick={() => void onSignOut()}
                className="w-full inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl border border-[#FCA5A5] bg-[#FEE2E2] text-[#991B1B] text-xs font-semibold hover:bg-[#FECACA] transition-colors cursor-pointer"
              >
                <LogOut className="w-4 h-4" aria-hidden="true" />
                <span>Sair da Conta</span>
              </button>
            </div>
          ) : (
            <>
              {/* Big Clear Top Tabs: Entrar | Criar Cadastro */}
              <div
                className="grid grid-cols-2 gap-1.5 p-1 bg-linho border border-[#E2D9C8] rounded-xl"
                role="tablist"
                aria-label="Entrar ou criar cadastro"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={tab === 'login'}
                  onClick={() => {
                    setTab('login');
                    clearMessages();
                  }}
                  className={`inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                    tab === 'login'
                      ? 'bg-oliva text-white shadow-xs'
                      : 'text-[#5E635A] hover:text-oliva-escuro'
                  }`}
                >
                  <LogIn className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Entrar</span>
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={tab === 'register'}
                  onClick={() => {
                    setTab('register');
                    clearMessages();
                  }}
                  className={`inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                    tab === 'register'
                      ? 'bg-oliva text-white shadow-xs'
                      : 'text-[#5E635A] hover:text-oliva-escuro'
                  }`}
                >
                  <UserPlus className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Cadastro</span>
                </button>
              </div>

              <form onSubmit={(e) => void handleSubmit(e)} className="space-y-3">
                {tab === 'reset' && (
                  <div className="space-y-2.5">
                    <div className="text-center">
                      <p className="text-sm font-bold text-oliva-escuro flex items-center justify-center gap-1.5">
                        <KeyRound className="w-4 h-4 text-oliva" aria-hidden="true" />
                        <span>Recuperar E-mail e Senha</span>
                      </p>
                      <p className="text-[11px] text-[#5E635A] mt-0.5 leading-relaxed">
                        Esqueceu o e-mail? Digite seu <strong>CPF</strong> para ver qual e-mail
                        usou e receber o link de nova senha.
                      </p>
                    </div>
                    <div className="grid grid-cols-2 gap-1.5 p-1 bg-linho border border-[#E2D9C8] rounded-xl">
                      <button
                        type="button"
                        onClick={() => {
                          setResetMode('cpf');
                          clearMessages();
                        }}
                        className={`py-1.5 rounded-lg text-[11px] font-bold transition-colors cursor-pointer ${
                          resetMode === 'cpf'
                            ? 'bg-oliva text-white'
                            : 'text-[#5E635A] hover:text-oliva-escuro'
                        }`}
                      >
                        Recuperar com CPF
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setResetMode('email');
                          clearMessages();
                        }}
                        className={`py-1.5 rounded-lg text-[11px] font-bold transition-colors cursor-pointer ${
                          resetMode === 'email'
                            ? 'bg-oliva text-white'
                            : 'text-[#5E635A] hover:text-oliva-escuro'
                        }`}
                      >
                        Por E-mail
                      </button>
                    </div>
                  </div>
                )}

                {tab === 'login' && (
                  <div>
                    <label
                      htmlFor="app-login-id"
                      className="block text-xs font-bold text-oliva-escuro mb-1"
                    >
                      E-mail ou CPF
                    </label>
                    <input
                      id="app-login-id"
                      type="text"
                      autoComplete="username"
                      required
                      value={loginIdentifier}
                      onChange={(e) => handleLoginIdentifierChange(e.target.value)}
                      placeholder="seuemail@gmail.com ou 000.000.000-00"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-[#D8CEBB] bg-white text-sm text-texto focus:outline-none focus:border-oliva"
                    />
                  </div>
                )}

                {(tab === 'register' || (tab === 'reset' && resetMode === 'email')) && (
                  <div>
                    <label
                      htmlFor="app-email"
                      className="block text-xs font-bold text-oliva-escuro mb-1"
                    >
                      E-mail
                    </label>
                    <input
                      id="app-email"
                      type="email"
                      autoComplete="email"
                      required
                      value={emailInput}
                      onChange={(e) => setEmailInput(e.target.value)}
                      placeholder="seuemail@gmail.com"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-[#D8CEBB] bg-white text-sm text-texto focus:outline-none focus:border-oliva"
                    />
                  </div>
                )}

                {(tab === 'register' || (tab === 'reset' && resetMode === 'cpf')) && (
                  <div>
                    <label
                      htmlFor="app-cpf"
                      className="block text-xs font-bold text-oliva-escuro mb-1"
                    >
                      CPF
                    </label>
                    <input
                      id="app-cpf"
                      type="text"
                      inputMode="numeric"
                      required
                      maxLength={14}
                      value={cpfInput}
                      onChange={(e) => setCpfInput(formatCpf(e.target.value))}
                      placeholder="000.000.000-00"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-[#D8CEBB] bg-white text-sm text-texto focus:outline-none focus:border-oliva"
                    />
                    {tab === 'register' && (
                      <p className="text-[11px] text-[#5E635A] mt-1">
                        Usado se você esquecer o e-mail ou a senha.
                      </p>
                    )}
                  </div>
                )}

                {tab !== 'reset' && (
                  <div>
                    <label
                      htmlFor="app-password"
                      className="block text-xs font-bold text-oliva-escuro mb-1"
                    >
                      Senha
                    </label>
                    <div className="relative">
                      <input
                        id="app-password"
                        type={showPassword ? 'text' : 'password'}
                        autoComplete={tab === 'register' ? 'new-password' : 'current-password'}
                        required
                        minLength={6}
                        value={passwordInput}
                        onChange={(e) => setPasswordInput(e.target.value)}
                        placeholder={
                          tab === 'register'
                            ? 'Crie uma senha (mín. 6 caracteres)'
                            : 'Digite sua senha'
                        }
                        className="w-full pl-3.5 pr-10 py-2.5 rounded-xl border border-[#D8CEBB] bg-white text-sm text-texto focus:outline-none focus:border-oliva"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((prev) => !prev)}
                        aria-label={showPassword ? 'Ocultar senha' : 'Mostrar senha'}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#5E635A] hover:text-oliva-escuro cursor-pointer"
                      >
                        {showPassword ? (
                          <EyeOff className="w-4 h-4" aria-hidden="true" />
                        ) : (
                          <Eye className="w-4 h-4" aria-hidden="true" />
                        )}
                      </button>
                    </div>
                  </div>
                )}

                {tab === 'register' && (
                  <div>
                    <label
                      htmlFor="app-confirm-password"
                      className="block text-xs font-bold text-oliva-escuro mb-1"
                    >
                      Confirmar senha
                    </label>
                    <input
                      id="app-confirm-password"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete="new-password"
                      required
                      minLength={6}
                      value={confirmPasswordInput}
                      onChange={(e) => setConfirmPasswordInput(e.target.value)}
                      placeholder="Repita exatamente a mesma senha"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-[#D8CEBB] bg-white text-sm text-texto focus:outline-none focus:border-oliva"
                    />
                  </div>
                )}

                <button
                  type="submit"
                  disabled={isAuthLoading}
                  className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-oliva text-white text-sm font-bold hover:bg-oliva-escuro transition-colors disabled:opacity-60 cursor-pointer"
                >
                  {tab === 'register' ? (
                    <UserPlus className="w-4 h-4 shrink-0" aria-hidden="true" />
                  ) : (
                    <LogIn className="w-4 h-4 shrink-0" aria-hidden="true" />
                  )}
                  <span>
                    {isAuthLoading
                      ? 'Aguarde...'
                      : tab === 'register'
                        ? 'Criar Cadastro'
                        : tab === 'reset'
                          ? resetMode === 'cpf'
                            ? 'Recuperar com CPF'
                            : 'Enviar link de recuperação'
                          : 'Entrar'}
                  </span>
                </button>

                {tab === 'login' ? (
                  <button
                    type="button"
                    onClick={() => {
                      setTab('reset');
                      setResetMode('cpf');
                      clearMessages();
                    }}
                    className="w-full text-center text-[11px] font-bold text-oliva hover:underline cursor-pointer pt-0.5"
                  >
                    Esqueci e-mail ou senha? Recuperar com CPF →
                  </button>
                ) : tab === 'reset' ? (
                  <button
                    type="button"
                    onClick={() => {
                      setTab('login');
                      clearMessages();
                    }}
                    className="w-full text-center text-[11px] font-bold text-oliva hover:underline cursor-pointer pt-0.5"
                  >
                    ← Voltar para Entrar
                  </button>
                ) : null}
              </form>

              {tab !== 'reset' && (
                <div className="space-y-2.5 pt-1">
                  <div className="flex items-center gap-2 text-[11px] text-[#5E635A]">
                    <span className="h-px flex-1 bg-[#E2D9C8]" />
                    <span>ou</span>
                    <span className="h-px flex-1 bg-[#E2D9C8]" />
                  </div>
                  <button
                    type="button"
                    disabled={isAuthLoading}
                    onClick={() => void handleGoogleClick()}
                    className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-[#D8CEBB] bg-white text-oliva-escuro text-xs font-bold hover:bg-linho transition-colors disabled:opacity-60 cursor-pointer"
                  >
                    <LogIn className="w-3.5 h-3.5 text-oliva shrink-0" aria-hidden="true" />
                    <span>{isAuthLoading ? 'Conectando...' : 'Entrar rápido com Google'}</span>
                  </button>
                </div>
              )}

              <div className="flex items-center gap-2 justify-center text-[11px] text-[#5E635A] pt-1">
                <ShieldCheck className="w-3.5 h-3.5 text-oliva shrink-0" aria-hidden="true" />
                <span>CPF protegido por criptografia (hash seguro)</span>
              </div>
            </>
          )}

          {/* Subtle info & legal links */}
          <div className="pt-3 border-t border-[#E2D9C8] text-center space-y-2">
            <button
              type="button"
              onClick={() => onOpenInfoPage('sobre')}
              className="text-[11px] font-bold text-oliva hover:underline cursor-pointer"
            >
              Conhecer o Compras Inteligente PDV &amp; Planos →
            </button>
            <p className="text-[11px] text-[#5E635A] leading-relaxed">
              <button
                type="button"
                onClick={() => onOpenInfoPage('termos')}
                className="font-semibold text-oliva underline cursor-pointer"
              >
                Termos
              </button>
              {' · '}
              <button
                type="button"
                onClick={() => onOpenInfoPage('privacidade')}
                className="font-semibold text-oliva underline cursor-pointer"
              >
                Privacidade
              </button>
              {' · '}
              <button
                type="button"
                onClick={() => onOpenInfoPage('excluir-conta')}
                className="font-semibold text-[#666B62] hover:text-oliva underline cursor-pointer"
              >
                Excluir conta
              </button>
            </p>
          </div>
        </div>
      </main>
    </div>
  );
};
