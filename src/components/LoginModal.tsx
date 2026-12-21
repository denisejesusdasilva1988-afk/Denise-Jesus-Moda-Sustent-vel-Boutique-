import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  LogIn,
  LogOut,
  Mail,
  ShieldCheck,
  Sparkles,
  Store,
  UserPlus,
  X,
} from 'lucide-react';
import { STORE_INFO } from '../types';
import { formatCpf, isValidCpf, stripCpf } from '../utils/cpf';
import { InfoPageTab } from './InfoPagesModal';

interface LoginModalProps {
  isOpen: boolean;
  brandName: string;
  logoUrl: string;
  isAuthLoading: boolean;
  signedInEmail?: string | null;
  emailVerified?: boolean;
  userCpfMasked?: string | null;
  isAdmin: boolean;
  ownedLojaId?: string | null;
  isTenantStore?: boolean;
  onClose: () => void;
  onSignInGoogle: () => Promise<string | null>;
  onSignInEmail?: (identifier: string, password: string) => Promise<string | null>;
  onCreateEmailAccount?: (payload: {
    fullName?: string;
    email: string;
    cpf: string;
    password: string;
  }) => Promise<{ error?: string; warning?: string } | null>;
  onResetPassword?: (email: string) => Promise<string | null>;
  onResetPasswordByCpf?: (cpf: string) => Promise<{ error?: string; maskedEmail?: string }>;
  onLinkCpf?: (cpf: string, fullName?: string) => Promise<{ error?: string; cpfMasked?: string }>;
  onResendVerification?: () => Promise<string | null>;
  onSignOut: () => Promise<void>;
  onEnterAdminPanel: () => void;
  onOpenInfoPage: (tab: InfoPageTab) => void;
  onOpenCreateStore?: () => void;
  onGoToOwnedStore?: (slug: string) => void;
}

type EmailMode = 'login' | 'register' | 'reset';
type ResetMode = 'cpf' | 'email';

const APP_ICON_SRC = `${import.meta.env.BASE_URL || './'}compras-pdv-192.png`;

export const LoginModal: React.FC<LoginModalProps> = ({
  isOpen,
  brandName,
  isAuthLoading,
  signedInEmail,
  emailVerified = true,
  userCpfMasked = null,
  isAdmin,
  ownedLojaId,
  isTenantStore = false,
  onClose,
  onSignInGoogle,
  onSignInEmail,
  onCreateEmailAccount,
  onResetPassword,
  onResetPasswordByCpf,
  onLinkCpf,
  onResendVerification,
  onSignOut,
  onEnterAdminPanel,
  onOpenInfoPage,
  onOpenCreateStore,
  onGoToOwnedStore,
}) => {
  const [emailMode, setEmailMode] = useState<EmailMode>('login');
  const [resetMode, setResetMode] = useState<ResetMode>('cpf');

  const [loginIdentifier, setLoginIdentifier] = useState('');
  const [emailInput, setEmailInput] = useState('');
  const [cpfInput, setCpfInput] = useState('');
  const [passwordInput, setPasswordInput] = useState('');
  const [confirmPasswordInput, setConfirmPasswordInput] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [linkCpfInput, setLinkCpfInput] = useState('');
  const [isLinkingCpf, setIsLinkingCpf] = useState(false);

  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [isSendingVerify, setIsSendingVerify] = useState(false);
  const [iconError, setIconError] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setErrorMsg(null);
      setSuccessMsg(null);
      setIconError(false);
      setShowPassword(false);
      setEmailMode('login');
      setResetMode('cpf');
      setConfirmPasswordInput('');
      setLinkCpfInput('');
      if (signedInEmail && !emailVerified) {
        setEmailInput(signedInEmail);
        setLoginIdentifier(signedInEmail);
      }
    }
  }, [isOpen, signedInEmail, emailVerified]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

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

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    clearMessages();

    if (emailMode === 'reset') {
      if (resetMode === 'cpf') {
        if (!isValidCpf(cpfInput)) {
          setErrorMsg('Digite um CPF válido com 11 dígitos.');
          return;
        }
        if (!onResetPasswordByCpf) return;
        const result = await onResetPasswordByCpf(cpfInput);
        if (result.error) {
          setErrorMsg(result.error);
        } else {
          setSuccessMsg(
            `Sua conta está no e-mail ${result.maskedEmail || 'cadastrado'}. Enviamos o link de nova senha para essa caixa de entrada (confira também o spam)!`,
          );
          setCpfInput('');
        }
        return;
      }

      const trimmedEmail = emailInput.trim().toLowerCase();
      if (!trimmedEmail || !trimmedEmail.includes('@')) {
        setErrorMsg('Digite um e-mail válido.');
        return;
      }
      if (!onResetPassword) return;
      const err = await onResetPassword(trimmedEmail);
      if (err) {
        setErrorMsg(err);
      } else {
        setSuccessMsg(
          'Enviamos um link para redefinir sua senha. Confira sua caixa de entrada e o spam.',
        );
      }
      return;
    }

    if (emailMode === 'register') {
      const trimmedEmail = emailInput.trim().toLowerCase();
      if (!trimmedEmail || !trimmedEmail.includes('@')) {
        setErrorMsg('Digite um e-mail válido.');
        return;
      }
      if (!isValidCpf(cpfInput)) {
        setErrorMsg('Digite um CPF válido (verifique os 11 números).');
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
      if (!onCreateEmailAccount) return;
      const res = await onCreateEmailAccount({
        email: trimmedEmail,
        cpf: cpfInput,
        password: passwordInput,
      });
      if (res?.error) {
        setErrorMsg(res.error);
      } else {
        setSuccessMsg(
          res?.warning ||
            'Cadastro criado com E-mail e CPF! Enviamos um link de confirmação para o seu e-mail. Confirme uma vez para liberar o painel.',
        );
        setPasswordInput('');
        setConfirmPasswordInput('');
      }
      return;
    }

    // Login mode (accepts email OR CPF)
    const trimmedId = loginIdentifier.trim();
    if (!trimmedId) {
      setErrorMsg('Digite seu e-mail ou CPF.');
      return;
    }
    if (!trimmedId.includes('@') && !isValidCpf(trimmedId)) {
      setErrorMsg('Digite um e-mail válido ou um CPF válido com 11 dígitos.');
      return;
    }
    if (passwordInput.length < 6) {
      setErrorMsg('A senha precisa ter pelo menos 6 caracteres.');
      return;
    }
    if (!onSignInEmail) return;
    const err = await onSignInEmail(trimmedId, passwordInput);
    if (err) setErrorMsg(err);
  };

  const handleLinkCpfSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    clearMessages();
    if (!isValidCpf(linkCpfInput)) {
      setErrorMsg('Digite um CPF válido com 11 dígitos.');
      return;
    }
    if (!onLinkCpf) return;
    setIsLinkingCpf(true);
    try {
      const res = await onLinkCpf(linkCpfInput);
      if (res.error) {
        setErrorMsg(res.error);
      } else {
        setSuccessMsg(
          `CPF (${res.cpfMasked || '***.***.***-**'}) vinculado! Se um dia esquecer seu e-mail ou senha, recupere usando o CPF.`,
        );
        setLinkCpfInput('');
      }
    } finally {
      setIsLinkingCpf(false);
    }
  };

  const handleResendClick = async () => {
    if (!onResendVerification) return;
    clearMessages();
    setIsSendingVerify(true);
    try {
      const err = await onResendVerification();
      if (err) {
        setErrorMsg(err);
      } else {
        setSuccessMsg(
          'Novo link de confirmação enviado! Abra seu e-mail, clique no link e entre novamente.',
        );
      }
    } finally {
      setIsSendingVerify(false);
    }
  };

  const needsEmailVerification = Boolean(signedInEmail && !emailVerified);

  return (
    <div
      className="fixed inset-0 z-50 bg-black/55 backdrop-blur-[2px] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="login-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md bg-linho-card border border-[#E2D9C8] rounded-2xl overflow-hidden shadow-xl max-h-[92vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header always displays Compras Inteligente PDV + new castle icon */}
        <div className="bg-[#121212] text-white px-6 py-4 border-b-2 border-dourado relative shrink-0">
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar janela de login"
            className="absolute right-4 top-4 p-1.5 rounded-lg text-white/80 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>

          <div className="flex items-center gap-3.5 pr-8">
            <div className="w-12 h-12 rounded-xl overflow-hidden shrink-0 flex items-center justify-center bg-[#121212] border border-dourado/90">
              {!iconError ? (
                <img
                  src={APP_ICON_SRC}
                  alt="Ícone Compras Inteligente PDV"
                  onError={() => setIconError(true)}
                  className="w-full h-full object-cover"
                />
              ) : (
                <Store className="w-6 h-6 text-dourado" aria-hidden="true" />
              )}
            </div>
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#F7E7C4]">
                Compras Inteligente PDV
              </p>
              <h2 id="login-modal-title" className="font-serif text-lg font-bold leading-tight">
                {isTenantStore ? brandName || STORE_INFO.brandName : 'Área do Lojista & Admin'}
              </h2>
            </div>
          </div>
        </div>

        {/* Content */}
        <div className="p-5 sm:p-6 space-y-4 overflow-y-auto">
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

          {signedInEmail && isAdmin ? (
            <div className="space-y-4">
              <div className="bg-[#DCFCE7] border border-[#22C55E] rounded-xl p-4 flex items-start gap-2.5 text-[#166534] text-xs">
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <p className="font-bold">Sessão administrativa ativa</p>
                  <p className="mt-0.5 break-all">{signedInEmail}</p>
                  {userCpfMasked && (
                    <p className="mt-1 text-[11px] font-semibold">
                      CPF vinculado: {userCpfMasked}
                    </p>
                  )}
                </div>
              </div>

              {!userCpfMasked && onLinkCpf && (
                <form
                  onSubmit={(e) => void handleLinkCpfSubmit(e)}
                  className="bg-linho border border-[#E2D9C8] rounded-xl p-3.5 space-y-2.5"
                >
                  <p className="text-xs font-bold text-oliva-escuro">
                    Vincular CPF para recuperar e-mail e senha
                  </p>
                  <p className="text-[11px] text-[#5E635A] leading-relaxed">
                    Salve seu CPF com segurança para lembrar seu e-mail e recuperar sua senha caso
                    esqueça no futuro.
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
                className="w-full inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl border border-[#FCA5A5] bg-[#FEE2E2] text-[#991B1B] text-xs font-semibold hover:bg-[#FECACA] transition-colors cursor-pointer"
              >
                <LogOut className="w-4 h-4" aria-hidden="true" />
                <span>Sair da Conta</span>
              </button>
            </div>
          ) : (
            <>
              {needsEmailVerification && (
                <div className="p-3.5 rounded-xl bg-[#FEF3C7] border border-[#F59E0B] text-[#92400E] text-xs space-y-2 leading-relaxed">
                  <p>
                    Você entrou como <strong className="break-all">{signedInEmail}</strong>, mas
                    esse e-mail ainda não foi confirmado. Clique no link enviado para sua caixa de
                    entrada (ou entre com o botão <strong>Google</strong>).
                  </p>
                  {onResendVerification && (
                    <button
                      type="button"
                      disabled={isSendingVerify}
                      onClick={() => void handleResendClick()}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#92400E] text-white text-[11px] font-bold hover:opacity-90 disabled:opacity-60 cursor-pointer"
                    >
                      <Mail className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>
                        {isSendingVerify ? 'Reenviando...' : 'Reenviar e-mail de verificação'}
                      </span>
                    </button>
                  )}
                </div>
              )}

              {/* Big Clear Top Tabs: Entrar | Criar Cadastro */}
              <div
                className="grid grid-cols-2 gap-1.5 p-1 bg-linho border border-[#E2D9C8] rounded-xl"
                role="tablist"
                aria-label="Entrar ou criar cadastro"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={emailMode === 'login'}
                  onClick={() => {
                    setEmailMode('login');
                    clearMessages();
                  }}
                  className={`inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                    emailMode === 'login'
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
                  aria-selected={emailMode === 'register'}
                  onClick={() => {
                    setEmailMode('register');
                    clearMessages();
                  }}
                  className={`inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                    emailMode === 'register'
                      ? 'bg-oliva text-white shadow-xs'
                      : 'text-[#5E635A] hover:text-oliva-escuro'
                  }`}
                >
                  <UserPlus className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Cadastro</span>
                </button>
              </div>

              <p className="text-[11px] text-center text-[#5E635A] leading-relaxed">
                Clientes que só querem ver peças e comprar <strong>não precisam de login</strong>.
              </p>

              <form onSubmit={(e) => void handleFormSubmit(e)} className="space-y-3">
                {emailMode === 'reset' && (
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

                {emailMode === 'login' && (
                  <div>
                    <label
                      htmlFor="login-identifier-input"
                      className="block text-xs font-bold text-oliva-escuro mb-1"
                    >
                      E-mail ou CPF
                    </label>
                    <input
                      id="login-identifier-input"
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

                {(emailMode === 'register' || (emailMode === 'reset' && resetMode === 'email')) && (
                  <div>
                    <label
                      htmlFor="login-email-input"
                      className="block text-xs font-bold text-oliva-escuro mb-1"
                    >
                      E-mail
                    </label>
                    <input
                      id="login-email-input"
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

                {(emailMode === 'register' || (emailMode === 'reset' && resetMode === 'cpf')) && (
                  <div>
                    <label
                      htmlFor="login-cpf-input"
                      className="block text-xs font-bold text-oliva-escuro mb-1"
                    >
                      CPF {emailMode === 'register' ? '(para recuperar e-mail e senha)' : ''}
                    </label>
                    <input
                      id="login-cpf-input"
                      type="text"
                      inputMode="numeric"
                      required
                      maxLength={14}
                      value={cpfInput}
                      onChange={(e) => setCpfInput(formatCpf(e.target.value))}
                      placeholder="000.000.000-00"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-[#D8CEBB] bg-white text-sm text-texto focus:outline-none focus:border-oliva"
                    />
                    {emailMode === 'register' && (
                      <p className="text-[11px] text-[#5E635A] mt-1">
                        Obrigatório: se esquecer o e-mail ou a senha, você recupera usando o CPF.
                      </p>
                    )}
                  </div>
                )}

                {emailMode !== 'reset' && (
                  <div>
                    <label
                      htmlFor="login-password-input"
                      className="block text-xs font-bold text-oliva-escuro mb-1"
                    >
                      Senha
                    </label>
                    <div className="relative">
                      <input
                        id="login-password-input"
                        type={showPassword ? 'text' : 'password'}
                        autoComplete={
                          emailMode === 'register' ? 'new-password' : 'current-password'
                        }
                        required
                        minLength={6}
                        value={passwordInput}
                        onChange={(e) => setPasswordInput(e.target.value)}
                        placeholder={
                          emailMode === 'register'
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

                {emailMode === 'register' && (
                  <div>
                    <label
                      htmlFor="login-confirm-password-input"
                      className="block text-xs font-bold text-oliva-escuro mb-1"
                    >
                      Confirmar senha
                    </label>
                    <input
                      id="login-confirm-password-input"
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
                  className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-oliva text-white text-sm font-semibold hover:bg-oliva-escuro transition-colors disabled:opacity-60 cursor-pointer"
                >
                  {emailMode === 'register' ? (
                    <UserPlus className="w-4 h-4 shrink-0" aria-hidden="true" />
                  ) : (
                    <LogIn className="w-4 h-4 shrink-0" aria-hidden="true" />
                  )}
                  <span>
                    {isAuthLoading
                      ? 'Aguarde...'
                      : emailMode === 'register'
                        ? 'Criar Cadastro'
                        : emailMode === 'reset'
                          ? resetMode === 'cpf'
                            ? 'Recuperar com CPF'
                            : 'Enviar link de recuperação'
                          : 'Entrar'}
                  </span>
                </button>

                {emailMode === 'login' ? (
                  <button
                    type="button"
                    onClick={() => {
                      setEmailMode('reset');
                      setResetMode('cpf');
                      clearMessages();
                    }}
                    className="w-full text-center text-[11px] font-bold text-oliva hover:underline cursor-pointer pt-0.5"
                  >
                    Esqueci e-mail ou senha? Recuperar com CPF →
                  </button>
                ) : emailMode === 'reset' ? (
                  <button
                    type="button"
                    onClick={() => {
                      setEmailMode('login');
                      clearMessages();
                    }}
                    className="w-full text-center text-[11px] font-bold text-oliva hover:underline cursor-pointer pt-0.5"
                  >
                    ← Voltar para Entrar
                  </button>
                ) : null}
              </form>

              {emailMode !== 'reset' && (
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

              <div className="flex items-center gap-2 justify-center text-[11px] text-[#5E635A]">
                <ShieldCheck className="w-3.5 h-3.5 text-oliva shrink-0" aria-hidden="true" />
                <span>CPF protegido por criptografia (hash seguro)</span>
              </div>

              <div className="pt-3 border-t border-[#E2D9C8] space-y-2.5">
                <div className="bg-linho border border-dourado/70 rounded-xl p-3.5 space-y-2.5">
                  <p className="text-xs font-bold text-oliva-escuro flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-dourado shrink-0" aria-hidden="true" />
                    <span>
                      {ownedLojaId
                        ? 'Você já tem uma loja cadastrada!'
                        : 'Quer sua própria loja online?'}
                    </span>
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

                  <div className="flex items-center justify-between gap-2 pt-0.5">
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
              {isTenantStore && !isAdmin && signedInEmail && emailVerified && (
                <p className="text-[11px] text-center text-[#92400E] bg-[#FEF3C7] border border-[#FCD34D] rounded-lg px-3 py-2">
                  Você entrou como <strong>{signedInEmail}</strong>, mas esta vitrine pertence a
                  outro lojista.
                </p>
              )}
            </>
          )}

          {/* Legal consent links */}
          <div className="pt-3 border-t border-[#E2D9C8] text-center text-[11px] text-[#5E635A] leading-relaxed">
            Ao entrar ou cadastrar, você concorda com os{' '}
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
