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
    fullName: string;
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

type AuthTab = 'email' | 'google';
type EmailMode = 'login' | 'register' | 'reset';
type ResetMode = 'cpf' | 'email';

export const LoginModal: React.FC<LoginModalProps> = ({
  isOpen,
  brandName,
  logoUrl,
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
  const [authTab, setAuthTab] = useState<AuthTab>('email');
  const [emailMode, setEmailMode] = useState<EmailMode>('login');
  const [resetMode, setResetMode] = useState<ResetMode>('cpf');

  const [loginIdentifier, setLoginIdentifier] = useState('');
  const [fullNameInput, setFullNameInput] = useState('');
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
  const [logoError, setLogoError] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setErrorMsg(null);
      setSuccessMsg(null);
      setLogoError(false);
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

  const isNewIcon =
    logoUrl.includes('pwa-512x512.png') || logoUrl.includes('pwa-192x192.png');

  const clearMessages = () => {
    setErrorMsg(null);
    setSuccessMsg(null);
  };

  const handleLoginIdentifierChange = (raw: string) => {
    // Auto-format as CPF when user types only digits/CPF punctuation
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

  const handleEmailSubmit = async (e: React.FormEvent) => {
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
            `Link de recuperação enviado para ${result.maskedEmail || 'o e-mail cadastrado'}! Confira sua caixa de entrada e o spam.`,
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
      const cleanName = fullNameInput.trim();
      const trimmedEmail = emailInput.trim().toLowerCase();
      if (cleanName.length < 2) {
        setErrorMsg('Informe seu nome completo (mínimo 2 letras).');
        return;
      }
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
        setErrorMsg('As senhas não conferem. Digite a mesma senha nos dois campos.');
        return;
      }
      if (!onCreateEmailAccount) return;
      const res = await onCreateEmailAccount({
        fullName: cleanName,
        email: trimmedEmail,
        cpf: cpfInput,
        password: passwordInput,
      });
      if (res?.error) {
        setErrorMsg(res.error);
      } else {
        setSuccessMsg(
          res?.warning ||
            'Cadastro criado com CPF! Enviamos um link de confirmação para o seu e-mail. Confirme uma vez para liberar o painel.',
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
          `CPF (${res.cpfMasked || '***.***.***-**'}) vinculado! Agora você já pode recuperar sua senha usando o CPF.`,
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
        {/* Header */}
        <div className="bg-oliva-escuro text-white px-6 py-5 border-b-2 border-dourado relative shrink-0">
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar janela de login"
            className="absolute right-4 top-4 p-1.5 rounded-lg text-white/80 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>

          <div className="flex items-center gap-3.5 pr-8">
            <div
              className={`w-12 h-12 rounded-xl overflow-hidden shrink-0 flex items-center justify-center border ${
                isNewIcon ? 'bg-[#121212] border-dourado' : 'bg-white border-dourado p-0.5'
              }`}
            >
              {!logoError ? (
                <img
                  src={logoUrl}
                  alt={`Logo ${brandName}`}
                  referrerPolicy="no-referrer"
                  onError={() => setLogoError(true)}
                  className={`w-full h-full ${isNewIcon ? 'object-cover' : 'object-contain rounded-lg'}`}
                />
              ) : (
                <Store className="w-6 h-6 text-dourado" aria-hidden="true" />
              )}
            </div>
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#F7E7C4]">
                Área do Lojista &amp; Admin SaaS
              </p>
              <h2 id="login-modal-title" className="font-serif text-xl font-bold leading-tight">
                {brandName || STORE_INFO.brandName}
              </h2>
            </div>
          </div>
        </div>

        {/* Content */}
        <div className="p-6 space-y-4 overflow-y-auto">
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
                    Vincular CPF para recuperar senha
                  </p>
                  <p className="text-[11px] text-[#5E635A] leading-relaxed">
                    Salve seu CPF com segurança (criptografado) para poder recuperar sua senha pelo
                    CPF quando precisar.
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
              <div className="space-y-1.5 text-center">
                <h3 className="font-serif text-lg font-bold text-oliva-escuro">
                  {emailMode === 'register'
                    ? 'Criar acesso / cadastro'
                    : emailMode === 'reset'
                      ? 'Recuperar senha'
                      : 'Entre para gerenciar sua vitrine'}
                </h3>
                <p className="text-xs text-[#5E635A] leading-relaxed">
                  Clientes que só querem ver peças e comprar <strong>não precisam de login</strong>.
                </p>
              </div>

              {needsEmailVerification && (
                <div className="p-3.5 rounded-xl bg-[#FEF3C7] border border-[#F59E0B] text-[#92400E] text-xs space-y-2 leading-relaxed">
                  <p>
                    Você entrou como <strong className="break-all">{signedInEmail}</strong>, mas
                    esse e-mail ainda não foi confirmado. Clique no link enviado para sua caixa de
                    entrada (ou entre com o botão <strong>Google</strong> para confirmar na hora).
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

              {/* Selector: E-mail/CPF e Senha | Google */}
              <div
                className="grid grid-cols-2 gap-1.5 p-1 bg-linho border border-[#E2D9C8] rounded-xl"
                role="tablist"
                aria-label="Forma de acesso"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={authTab === 'email'}
                  onClick={() => {
                    setAuthTab('email');
                    clearMessages();
                  }}
                  className={`inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                    authTab === 'email'
                      ? 'bg-white text-oliva-escuro border border-[#E2D9C8] shadow-xs'
                      : 'text-[#5E635A] hover:text-oliva-escuro'
                  }`}
                >
                  <KeyRound className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Acesso / CPF</span>
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={authTab === 'google'}
                  onClick={() => {
                    setAuthTab('google');
                    clearMessages();
                  }}
                  className={`inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                    authTab === 'google'
                      ? 'bg-white text-oliva-escuro border border-[#E2D9C8] shadow-xs'
                      : 'text-[#5E635A] hover:text-oliva-escuro'
                  }`}
                >
                  <LogIn className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Google</span>
                </button>
              </div>

              {authTab === 'email' ? (
                <form onSubmit={(e) => void handleEmailSubmit(e)} className="space-y-3">
                  {emailMode === 'reset' && (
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
                        Recuperar por CPF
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
                        Recuperar por E-mail
                      </button>
                    </div>
                  )}

                  {emailMode === 'register' && (
                    <div>
                      <label
                        htmlFor="login-fullname-input"
                        className="block text-xs font-bold text-oliva-escuro mb-1"
                      >
                        Nome completo
                      </label>
                      <input
                        id="login-fullname-input"
                        type="text"
                        autoComplete="name"
                        required
                        minLength={2}
                        maxLength={80}
                        value={fullNameInput}
                        onChange={(e) => setFullNameInput(e.target.value)}
                        placeholder="Digite seu nome completo"
                        className="w-full px-3.5 py-2.5 rounded-xl border border-[#D8CEBB] bg-white text-sm text-texto focus:outline-none focus:border-oliva"
                      />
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
                        CPF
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
                          Protegido por criptografia (hash). Usado apenas para segurança e
                          recuperação de senha.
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
                        placeholder="Repita a senha criada"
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
                          ? 'Criar acesso com CPF'
                          : emailMode === 'reset'
                            ? resetMode === 'cpf'
                              ? 'Recuperar senha pelo CPF'
                              : 'Enviar link de recuperação'
                            : 'Entrar'}
                    </span>
                  </button>

                  <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] pt-0.5">
                    {emailMode === 'login' ? (
                      <>
                        <button
                          type="button"
                          onClick={() => {
                            setEmailMode('register');
                            clearMessages();
                          }}
                          className="font-semibold text-oliva hover:underline cursor-pointer"
                        >
                          Criar acesso (cadastro com CPF)
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setEmailMode('reset');
                            setResetMode('cpf');
                            clearMessages();
                          }}
                          className="font-semibold text-[#5E635A] hover:text-oliva-escuro hover:underline cursor-pointer"
                        >
                          Esqueci a senha (CPF)
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          setEmailMode('login');
                          clearMessages();
                        }}
                        className="font-semibold text-oliva hover:underline cursor-pointer"
                      >
                        ← Voltar para Entrar
                      </button>
                    )}
                  </div>
                </form>
              ) : (
                <div className="space-y-3">
                  <button
                    type="button"
                    disabled={isAuthLoading}
                    onClick={() => void handleGoogleClick()}
                    className="w-full inline-flex items-center justify-center gap-2.5 px-5 py-3 rounded-xl bg-oliva text-white text-sm font-semibold hover:bg-oliva-escuro transition-colors disabled:opacity-60 cursor-pointer"
                  >
                    <LogIn className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>
                      {isAuthLoading ? 'Conectando com o Google...' : 'Entrar com Google'}
                    </span>
                  </button>
                  <p className="text-[11px] text-center text-[#5E635A] leading-relaxed">
                    Pelo Google seu e-mail já entra confirmado na hora. Depois você pode vincular
                    seu CPF para recuperar senha quando quiser.
                  </p>
                </div>
              )}

              <div className="flex items-center gap-2 justify-center text-[11px] text-[#5E635A]">
                <ShieldCheck className="w-3.5 h-3.5 text-oliva shrink-0" aria-hidden="true" />
                <span>Dados protegidos em nuvem · CPF armazenado em hash seguro</span>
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
                        No modo multi-loja do <strong>Compras inteligente - PDV</strong> você
                        reserva seu próprio link e painel isolado.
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
