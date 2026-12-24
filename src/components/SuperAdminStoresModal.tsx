import React, { useCallback, useEffect, useState } from 'react';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
} from 'firebase/firestore';
import {
  CalendarPlus,
  CheckCircle2,
  Copy,
  CreditCard,
  ExternalLink,
  Loader2,
  MessageCircle,
  PauseCircle,
  QrCode,
  RefreshCw,
  Save,
  ShieldCheck,
  Sparkles,
  Store,
  X,
} from 'lucide-react';
import {
  auth,
  db,
  isFirestorePermissionError,
  isFirestoreQuotaError,
} from '../firebase';
import { DEFAULT_PAYMENT_LINKS_CONFIG, PaymentLinksConfig } from '../types';
import {
  buildCreateStoreUrl,
  buildLojaShareUrl,
  getLojaAccessState,
  LojaMeta,
} from '../utils/tenantPaths';

interface SuperAdminStoresModalProps {
  isOpen: boolean;
  onClose: () => void;
  onToast: (type: 'success' | 'error', text: string) => void;
}

type ModalTab = 'lojas' | 'pix';

const PLAN_LABELS: Record<LojaMeta['plan'], string> = {
  trial: 'Pendente',
  site: 'Site',
  pdv: 'PDV',
  combo: 'Combo',
};

function formatDatePt(ts?: Timestamp | null): string {
  if (!ts?.toDate) return '—';
  return ts.toDate().toLocaleDateString('pt-BR');
}

function validateOptionalHttpsUrl(raw: string, label: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (trimmed.length > 300) {
    return `${label}: link muito longo (máximo 300 caracteres).`;
  }
  if (!trimmed.startsWith('https://')) {
    return `${label}: o link precisa começar com https://`;
  }
  return null;
}

export const SuperAdminStoresModal: React.FC<SuperAdminStoresModalProps> = ({
  isOpen,
  onClose,
  onToast,
}) => {
  const [activeTab, setActiveTab] = useState<ModalTab>('lojas');
  const [stores, setStores] = useState<LojaMeta[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [paymentForm, setPaymentForm] = useState<PaymentLinksConfig>(DEFAULT_PAYMENT_LINKS_CONFIG);
  const [isLoadingPayment, setIsLoadingPayment] = useState(false);
  const [isSavingPayment, setIsSavingPayment] = useState(false);
  const [paymentLoaded, setPaymentLoaded] = useState(false);
  const [paymentError, setPaymentError] = useState<string | null>(null);
  const [paymentSuccess, setPaymentSuccess] = useState<string | null>(null);

  const loadStores = useCallback(async () => {
    setIsLoading(true);
    setErrorMsg(null);
    try {
      const q = query(collection(db, 'lojas'), limit(100));
      const snap = await getDocs(q);
      const list: LojaMeta[] = snap.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<LojaMeta, 'id'>),
      }));
      list.sort((a, b) => (b.createdAt?.toMillis?.() ?? 0) - (a.createdAt?.toMillis?.() ?? 0));
      setStores(list);
    } catch (err) {
      if (isFirestoreQuotaError(err)) {
        setErrorMsg('Limite diário do banco de dados atingido. Tente novamente amanhã.');
      } else if (isFirestorePermissionError(err)) {
        setErrorMsg(
          'Sem permissão para listar lojas. Confirme se entrou com seu e-mail de administradora verificado.',
        );
      } else {
        setErrorMsg('Não foi possível carregar as lojas agora.');
      }
    } finally {
      setIsLoading(false);
    }
  }, []);

  const loadPaymentConfig = useCallback(async () => {
    setIsLoadingPayment(true);
    setPaymentError(null);
    try {
      const snap = await getDoc(doc(db, 'config', 'pagamentos'));
      if (snap.exists()) {
        const data = snap.data() as Partial<PaymentLinksConfig>;
        setPaymentForm({
          pixKey: typeof data.pixKey === 'string' ? data.pixKey : '',
          pixReceiverName:
            typeof data.pixReceiverName === 'string'
              ? data.pixReceiverName
              : DEFAULT_PAYMENT_LINKS_CONFIG.pixReceiverName,
          siteMonthlyUrl: typeof data.siteMonthlyUrl === 'string' ? data.siteMonthlyUrl : '',
          photoUnitUrl: typeof data.photoUnitUrl === 'string' ? data.photoUnitUrl : '',
          photoPack5Url: typeof data.photoPack5Url === 'string' ? data.photoPack5Url : '',
          photoPack30Url: typeof data.photoPack30Url === 'string' ? data.photoPack30Url : '',
          video8sUnitUrl: typeof data.video8sUnitUrl === 'string' ? data.video8sUnitUrl : '',
          video8sPack5Url: typeof data.video8sPack5Url === 'string' ? data.video8sPack5Url : '',
        });
      }
      setPaymentLoaded(true);
    } catch (err) {
      if (isFirestoreQuotaError(err)) {
        setPaymentError('Limite diário do banco de dados atingido. Tente novamente amanhã.');
      } else {
        setPaymentError('Não foi possível carregar seu Pix e links agora.');
      }
    } finally {
      setIsLoadingPayment(false);
    }
  }, []);

  useEffect(() => {
    if (isOpen) {
      setPaymentSuccess(null);
      void loadStores();
      void loadPaymentConfig();
    } else {
      setPaymentLoaded(false);
    }
  }, [isOpen, loadStores, loadPaymentConfig]);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleActivate = async (store: LojaMeta, plan: 'site' | 'combo') => {
    setBusyId(store.id);
    try {
      const baseMs = Math.max(Date.now(), store.paidUntil?.toMillis?.() ?? 0);
      const nextPaidUntil = Timestamp.fromMillis(baseMs + 30 * 86400000);
      await updateDoc(doc(db, 'lojas', store.id), {
        status: 'active',
        plan,
        paidUntil: nextPaidUntil,
        updatedAt: serverTimestamp(),
      });
      setStores((prev) =>
        prev.map((s) =>
          s.id === store.id ? { ...s, status: 'active', plan, paidUntil: nextPaidUntil } : s,
        ),
      );
      onToast(
        'success',
        `"${store.brandName}" liberada no plano ${PLAN_LABELS[plan]} até ${formatDatePt(nextPaidUntil)}!`,
      );
    } catch {
      onToast('error', 'Não foi possível liberar a loja agora.');
    } finally {
      setBusyId(null);
    }
  };

  const handleExtendTrial = async (store: LojaMeta, days: number) => {
    setBusyId(store.id);
    try {
      const baseMs = Math.max(Date.now(), store.trialEndsAt?.toMillis?.() ?? 0);
      const nextTrial = Timestamp.fromMillis(baseMs + days * 86400000);
      await updateDoc(doc(db, 'lojas', store.id), {
        status: 'trial',
        trialEndsAt: nextTrial,
        updatedAt: serverTimestamp(),
      });
      setStores((prev) =>
        prev.map((s) =>
          s.id === store.id ? { ...s, status: 'trial', trialEndsAt: nextTrial } : s,
        ),
      );
      onToast(
        'success',
        `Cortesia grátis (+${days}d) de "${store.brandName}" liberada até ${formatDatePt(nextTrial)}!`,
      );
    } catch {
      onToast('error', 'Não foi possível liberar a cortesia agora.');
    } finally {
      setBusyId(null);
    }
  };

  const handlePause = async (store: LojaMeta) => {
    setBusyId(store.id);
    try {
      await updateDoc(doc(db, 'lojas', store.id), {
        status: 'paused',
        updatedAt: serverTimestamp(),
      });
      setStores((prev) => prev.map((s) => (s.id === store.id ? { ...s, status: 'paused' } : s)));
      onToast('success', `"${store.brandName}" foi pausada.`);
    } catch {
      onToast('error', 'Não foi possível pausar a loja agora.');
    } finally {
      setBusyId(null);
    }
  };

  const handleSavePaymentConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    setPaymentError(null);
    setPaymentSuccess(null);

    const uid = auth.currentUser?.uid;
    if (!uid) {
      setPaymentError('Você precisa estar conectada com sua conta administradora para salvar.');
      return;
    }

    const pixKey = paymentForm.pixKey.trim();
    const pixReceiverName = paymentForm.pixReceiverName.trim() || 'Denise Jesus';
    if (pixKey.length > 120) {
      setPaymentError('A chave Pix precisa ter no máximo 120 caracteres.');
      return;
    }
    if (pixReceiverName.length > 80) {
      setPaymentError('O nome do favorecido precisa ter no máximo 80 caracteres.');
      return;
    }

    const urlChecks: [string, string][] = [
      [paymentForm.siteMonthlyUrl, 'Link Site Mensal'],
      [paymentForm.photoUnitUrl, 'Link 1 Foto IA'],
      [paymentForm.photoPack5Url, 'Link Pacote 5 Fotos'],
      [paymentForm.photoPack30Url, 'Link Pacote 30 Fotos'],
      [paymentForm.video8sUnitUrl, 'Link 1 Vídeo 8s'],
      [paymentForm.video8sPack5Url, 'Link Pacote 5 Vídeos'],
    ];

    for (const [val, label] of urlChecks) {
      const err = validateOptionalHttpsUrl(val, label);
      if (err) {
        setPaymentError(err);
        return;
      }
    }

    setIsSavingPayment(true);
    try {
      const payload = {
        pixKey,
        pixReceiverName,
        siteMonthlyUrl: paymentForm.siteMonthlyUrl.trim(),
        photoUnitUrl: paymentForm.photoUnitUrl.trim(),
        photoPack5Url: paymentForm.photoPack5Url.trim(),
        photoPack30Url: paymentForm.photoPack30Url.trim(),
        video8sUnitUrl: paymentForm.video8sUnitUrl.trim(),
        video8sPack5Url: paymentForm.video8sPack5Url.trim(),
        updatedBy: uid,
        updatedAt: serverTimestamp(),
      };
      await setDoc(doc(db, 'config', 'pagamentos'), payload);
      setPaymentForm({
        pixKey: payload.pixKey,
        pixReceiverName: payload.pixReceiverName,
        siteMonthlyUrl: payload.siteMonthlyUrl,
        photoUnitUrl: payload.photoUnitUrl,
        photoPack5Url: payload.photoPack5Url,
        photoPack30Url: payload.photoPack30Url,
        video8sUnitUrl: payload.video8sUnitUrl,
        video8sPack5Url: payload.video8sPack5Url,
      });
      const msg = pixKey
        ? 'Pix e links salvos! Já está aparecendo na tela de Planos & Pacotes.'
        : 'Configurações de pagamento salvas com sucesso!';
      setPaymentSuccess(msg);
      onToast('success', msg);
    } catch (err) {
      if (isFirestoreQuotaError(err)) {
        setPaymentError('Limite diário do banco de dados atingido. Tente novamente amanhã.');
      } else if (isFirestorePermissionError(err)) {
        setPaymentError(
          'Sem permissão para salvar pagamentos. Confira se seu e-mail de administradora está verificado.',
        );
      } else {
        setPaymentError('Não foi possível salvar seu Pix e links agora. Tente novamente.');
      }
    } finally {
      setIsSavingPayment(false);
    }
  };

  const createStoreUrl = buildCreateStoreUrl();
  const createStoreWhatsUrl = `https://wa.me/?text=${encodeURIComponent(
    `Amiga, olha esse aplicativo para montar sua própria loja online com link exclusivo e pedidos pelo WhatsApp! É só abrir este link para criar a sua: ${createStoreUrl}`,
  )}`;

  const handleCopyCreateStoreLink = async () => {
    try {
      await navigator.clipboard.writeText(createStoreUrl);
      onToast('success', 'Link "Criar Minha Loja" copiado! Envie para suas amigas.');
    } catch {
      onToast('error', `Copie manualmente: ${createStoreUrl}`);
    }
  };

  const handleCopyLink = async (slug: string) => {
    const url = buildLojaShareUrl(slug);
    try {
      await navigator.clipboard.writeText(url);
      onToast('success', 'Link da loja copiado!');
    } catch {
      onToast('error', `Copie manualmente: ${url}`);
    }
  };

  const activeCount = stores.filter((s) => getLojaAccessState(s).isActive).length;
  const pendingCount = stores.filter((s) => !getLojaAccessState(s).isActive).length;
  const hasSavedPix = paymentLoaded && paymentForm.pixKey.trim().length > 0;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-[2px] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="superadmin-stores-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-3xl bg-linho-card border border-[#E2D9C8] rounded-2xl overflow-hidden shadow-xl max-h-[90vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="bg-oliva-escuro text-white px-6 py-4 border-b-2 border-dourado flex items-center justify-between gap-3 shrink-0">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#F7E7C4] flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Painel SaaS · Super Admin</span>
            </p>
            <h2 id="superadmin-stores-title" className="font-serif text-xl font-bold">
              Minhas Lojas &amp; Meu Pix
            </h2>
          </div>

          <div className="flex items-center gap-2">
            {activeTab === 'lojas' && (
              <button
                type="button"
                disabled={isLoading}
                onClick={() => void loadStores()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/15 text-white text-xs font-semibold hover:bg-white/25 transition-colors cursor-pointer disabled:opacity-50"
              >
                <RefreshCw
                  className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`}
                  aria-hidden="true"
                />
                <span>Atualizar</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Fechar painel SaaS"
              className="p-1.5 rounded-lg text-white/80 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="px-5 pt-3 pb-3 bg-linho-card border-b border-[#E2D9C8] flex flex-wrap gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setActiveTab('lojas')}
            className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
              activeTab === 'lojas'
                ? 'bg-oliva border-oliva text-white'
                : 'bg-linho border-[#E2D9C8] text-oliva-escuro hover:bg-[#EAE2D3]'
            }`}
          >
            <Store className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Lojas &amp; Cortesia ({stores.length})</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setActiveTab('pix');
              setPaymentSuccess(null);
            }}
            className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
              activeTab === 'pix'
                ? 'bg-dourado border-dourado text-oliva-escuro'
                : 'bg-linho border-[#E2D9C8] text-oliva-escuro hover:bg-[#EAE2D3]'
            }`}
          >
            <QrCode className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Meu Pix &amp; Stripe</span>
            {paymentLoaded && (
              <span
                className={`ml-0.5 text-[10px] font-bold px-1.5 py-0.5 rounded ${
                  hasSavedPix
                    ? 'bg-[#166534] text-white'
                    : 'bg-[#92400E]/15 text-[#92400E]'
                }`}
              >
                {hasSavedPix ? 'Ativo' : 'Configurar'}
              </span>
            )}
          </button>
        </div>

        <div className="p-5 overflow-y-auto space-y-4 flex-1">
          {activeTab === 'lojas' ? (
            <>
              {errorMsg && (
                <div
                  role="alert"
                  className="p-3 rounded-xl bg-[#FEE2E2] border border-[#FCA5A5] text-[#991B1B] text-xs font-medium"
                >
                  {errorMsg}
                </div>
              )}

              <div className="grid grid-cols-3 gap-3 text-center">
                <div className="bg-linho border border-[#E2D9C8] rounded-xl p-3">
                  <p className="text-[11px] text-[#5E635A] font-semibold">Total</p>
                  <p className="font-serif text-xl font-bold text-oliva-escuro">{stores.length}</p>
                </div>
                <div className="bg-[#DCFCE7] border border-[#86EFAC] rounded-xl p-3">
                  <p className="text-[11px] text-[#166534] font-semibold">Liberadas</p>
                  <p className="font-serif text-xl font-bold text-[#166534]">{activeCount}</p>
                </div>
                <div className="bg-[#FEF3C7] border border-[#FCD34D] rounded-xl p-3">
                  <p className="text-[11px] text-[#92400E] font-semibold">Pendentes / Pausadas</p>
                  <p className="font-serif text-xl font-bold text-[#92400E]">{pendingCount}</p>
                </div>
              </div>

              <div className="bg-linho border border-dourado rounded-xl p-3.5 flex flex-wrap items-center justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-bold text-oliva-escuro flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-dourado shrink-0" aria-hidden="true" />
                    <span>Link para amigas criarem a loja delas</span>
                  </p>
                  <p className="text-[11px] text-[#5E635A] mt-0.5 leading-relaxed">
                    Abre direto em <strong>Criar Minha Loja</strong> (sem suas roupas). Depois a loja
                    aparece abaixo com os botões <strong>+30d Cortesia</strong> e{' '}
                    <strong>+7d Cortesia</strong>.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => void handleCopyCreateStoreLink()}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#D8CEBB] bg-white text-oliva-escuro text-xs font-bold hover:bg-[#EAE2D3] cursor-pointer"
                  >
                    <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Copiar Link</span>
                  </button>
                  <a
                    href={createStoreWhatsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#25D366] text-white text-xs font-bold hover:bg-[#1EBE5B] transition-colors"
                  >
                    <MessageCircle className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>WhatsApp</span>
                  </a>
                </div>
              </div>

              {isLoading ? (
                <div className="py-12 flex flex-col items-center justify-center gap-2 text-xs text-[#5E635A]">
                  <Loader2 className="w-6 h-6 animate-spin text-oliva" aria-hidden="true" />
                  <span>Carregando lojas cadastradas...</span>
                </div>
              ) : stores.length === 0 ? (
                <div className="bg-linho border border-dashed border-[#D8CEBB] rounded-xl p-6 text-center space-y-2.5">
                  <Store className="w-8 h-8 text-oliva/60 mx-auto" aria-hidden="true" />
                  <p className="text-sm font-bold text-oliva-escuro">
                    Nenhuma amiga criou a loja ainda
                  </p>
                  <p className="text-xs text-[#5E635A] max-w-md mx-auto leading-relaxed">
                    Os botões <strong>+30d Cortesia</strong> e <strong>+7d Cortesia</strong>{' '}
                    aparecem <strong>embaixo de cada loja</strong> assim que sua amiga entrar pelo
                    link acima e criar a loja dela.
                  </p>
                  {!hasSavedPix && (
                    <button
                      type="button"
                      onClick={() => setActiveTab('pix')}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-dourado text-oliva-escuro text-xs font-bold hover:bg-[#D4B26E] transition-colors cursor-pointer mt-1"
                    >
                      <QrCode className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Cadastrar Meu Pix agora</span>
                    </button>
                  )}
                </div>
              ) : (
                <div className="space-y-3">
                  {stores.map((store) => {
                    const access = getLojaAccessState(store);
                    const isBusy = busyId === store.id;
                    const badgeClass = access.isActive
                      ? access.reason === 'trial'
                        ? 'bg-[#FEF3C7] text-[#92400E] border-[#F59E0B]'
                        : 'bg-[#DCFCE7] text-[#166534] border-[#22C55E]'
                      : 'bg-[#FEE2E2] text-[#991B1B] border-[#EF4444]';
                    const statusLabel =
                      access.reason === 'active'
                        ? `Ativa (${access.daysLeft}d)`
                        : access.reason === 'trial'
                          ? `Cortesia (${access.daysLeft}d)`
                          : access.reason === 'paused'
                            ? 'Pausada'
                            : 'Pendente';

                    return (
                      <div
                        key={store.id}
                        className="bg-white border border-[#E2D9C8] rounded-xl p-4 space-y-3"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <h3 className="font-serif text-base font-bold text-oliva-escuro truncate">
                                {store.brandName}
                              </h3>
                              <span
                                className={`text-[11px] font-bold px-2 py-0.5 rounded-md border ${badgeClass}`}
                              >
                                {statusLabel}
                              </span>
                              <span className="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-linho text-oliva-escuro border border-[#E2D9C8]">
                                {PLAN_LABELS[store.plan] || store.plan}
                              </span>
                            </div>
                            <p className="text-xs text-[#5E635A] mt-1 break-all">
                              <strong>?loja={store.id}</strong> · {store.ownerEmail}
                            </p>
                            <p className="text-[11px] text-[#666B62] mt-0.5">
                              Acesso até: {formatDatePt(store.paidUntil)} · Tipo:{' '}
                              {store.businessType === 'brecho' ? 'Brechó' : 'Roupa Nova'}
                              {store.status === 'trial' && access.isActive
                                ? ` · Cortesia até: ${formatDatePt(store.trialEndsAt)}`
                                : ''}
                            </p>
                          </div>

                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              onClick={() => void handleCopyLink(store.id)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#D8CEBB] bg-linho text-oliva-escuro text-xs font-semibold hover:bg-[#EAE2D3] cursor-pointer"
                            >
                              <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>Copiar</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                window.location.href = buildLojaShareUrl(store.id);
                              }}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-oliva text-oliva text-xs font-semibold hover:bg-linho cursor-pointer"
                            >
                              <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>Abrir</span>
                            </button>
                          </div>
                        </div>

                        <div className="pt-2.5 border-t border-[#EFE8DA] flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => void handleExtendTrial(store, 30)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-dourado bg-[#FAF6EC] text-oliva-escuro text-xs font-bold hover:bg-[#F3EAD3] disabled:opacity-50 cursor-pointer"
                          >
                            <CalendarPlus className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>+30d Cortesia</span>
                          </button>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => void handleExtendTrial(store, 7)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#D8CEBB] bg-linho text-oliva-escuro text-xs font-semibold hover:bg-[#EAE2D3] disabled:opacity-50 cursor-pointer"
                          >
                            <CalendarPlus className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>+7d Cortesia</span>
                          </button>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => void handleActivate(store, 'site')}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-oliva text-white text-xs font-semibold hover:bg-oliva-escuro disabled:opacity-50 cursor-pointer"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>
                              {access.isActive ? 'Renovar Site (+30d)' : 'Ativar Site (+30d)'}
                            </span>
                          </button>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => void handleActivate(store, 'combo')}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-dourado text-oliva-escuro text-xs font-bold hover:bg-[#D4B26E] disabled:opacity-50 cursor-pointer"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>
                              {access.isActive ? 'Renovar Combo (+30d)' : 'Ativar Combo (+30d)'}
                            </span>
                          </button>
                          <button
                            type="button"
                            disabled={isBusy || store.status === 'paused'}
                            onClick={() => void handlePause(store)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#FCA5A5] bg-[#FEE2E2] text-[#991B1B] text-xs font-semibold hover:bg-[#FECACA] disabled:opacity-50 cursor-pointer"
                          >
                            <PauseCircle className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Pausar</span>
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </>
          ) : (
            <form onSubmit={(e) => void handleSavePaymentConfig(e)} className="space-y-4">
              {isLoadingPayment ? (
                <div className="py-10 flex flex-col items-center justify-center gap-2 text-xs text-[#5E635A]">
                  <Loader2 className="w-5 h-5 animate-spin text-oliva" aria-hidden="true" />
                  <span>Carregando seu Pix e links...</span>
                </div>
              ) : (
                <>
                  <div className="bg-linho border border-dourado rounded-xl p-3.5 text-xs text-[#5E635A] leading-relaxed">
                    <p className="font-bold text-oliva-escuro mb-0.5 flex items-center gap-1.5">
                      <QrCode className="w-4 h-4 text-oliva" aria-hidden="true" />
                      <span>Receba via Pix agora (mesmo sem Stripe!)</span>
                    </p>
                    <p>
                      Tudo que você salvar aqui aparece automaticamente na tela de{' '}
                      <strong>Planos &amp; Pacotes</strong> para quem quiser assinar uma loja. Se
                      você preencher só o <strong>Pix</strong>, já funciona para receber.
                    </p>
                  </div>

                  {paymentError && (
                    <div
                      role="alert"
                      className="p-3 rounded-xl bg-[#FEE2E2] border border-[#FCA5A5] text-[#991B1B] text-xs font-medium"
                    >
                      {paymentError}
                    </div>
                  )}

                  {paymentSuccess && (
                    <div
                      role="status"
                      className="p-3 rounded-xl bg-[#DCFCE7] border border-[#86EFAC] text-[#166534] text-xs font-medium"
                    >
                      {paymentSuccess}
                    </div>
                  )}

                  <div className="bg-white border border-[#E2D9C8] rounded-xl p-4 space-y-3">
                    <h3 className="font-serif text-base font-bold text-oliva-escuro flex items-center gap-1.5">
                      <QrCode className="w-4 h-4 text-oliva" aria-hidden="true" />
                      <span>Seu Pix direto</span>
                    </h3>

                    <div className="grid sm:grid-cols-2 gap-3">
                      <div className="space-y-1">
                        <label
                          htmlFor="saas-pix-key"
                          className="block text-xs font-bold text-oliva-escuro"
                        >
                          Chave Pix (CPF, celular, e-mail ou aleatória)
                        </label>
                        <input
                          id="saas-pix-key"
                          type="text"
                          value={paymentForm.pixKey}
                          onChange={(e) =>
                            setPaymentForm((prev) => ({ ...prev, pixKey: e.target.value }))
                          }
                          maxLength={120}
                          placeholder="Ex: 21966713263 ou seu e-mail"
                          className="w-full px-3 py-2.5 rounded-xl border border-[#D8CEBB] bg-linho text-xs text-texto focus:outline-none focus:border-oliva"
                        />
                      </div>

                      <div className="space-y-1">
                        <label
                          htmlFor="saas-pix-name"
                          className="block text-xs font-bold text-oliva-escuro"
                        >
                          Nome de quem recebe (aparece no Pix)
                        </label>
                        <input
                          id="saas-pix-name"
                          type="text"
                          value={paymentForm.pixReceiverName}
                          onChange={(e) =>
                            setPaymentForm((prev) => ({
                              ...prev,
                              pixReceiverName: e.target.value,
                            }))
                          }
                          maxLength={80}
                          placeholder="Ex: Denise Jesus"
                          className="w-full px-3 py-2.5 rounded-xl border border-[#D8CEBB] bg-linho text-xs text-texto focus:outline-none focus:border-oliva"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="bg-white border border-[#E2D9C8] rounded-xl p-4 space-y-3">
                    <div>
                      <h3 className="font-serif text-base font-bold text-oliva-escuro flex items-center gap-1.5">
                        <CreditCard className="w-4 h-4 text-oliva" aria-hidden="true" />
                        <span>Links Stripe / Cartão (opcional)</span>
                      </h3>
                      <p className="text-[11px] text-[#5E635A] mt-0.5 leading-relaxed">
                        Só preencha quando criar seus links no Stripe (precisam começar com{' '}
                        <strong>https://</strong>). Pode deixar em branco por enquanto.
                      </p>
                    </div>

                    <div className="grid sm:grid-cols-2 gap-3">
                      <div className="space-y-1 sm:col-span-2">
                        <label
                          htmlFor="saas-link-site"
                          className="block text-xs font-bold text-oliva-escuro"
                        >
                          Link Site Mensal (R$ 29,90/mês)
                        </label>
                        <input
                          id="saas-link-site"
                          type="url"
                          value={paymentForm.siteMonthlyUrl}
                          onChange={(e) =>
                            setPaymentForm((prev) => ({ ...prev, siteMonthlyUrl: e.target.value }))
                          }
                          maxLength={300}
                          placeholder="https://buy.stripe.com/..."
                          className="w-full px-3 py-2 rounded-xl border border-[#D8CEBB] bg-linho text-xs text-texto focus:outline-none focus:border-oliva"
                        />
                      </div>

                      <div className="space-y-1">
                        <label
                          htmlFor="saas-link-photo1"
                          className="block text-xs font-bold text-oliva-escuro"
                        >
                          Link 1 Foto IA (R$ 1,00)
                        </label>
                        <input
                          id="saas-link-photo1"
                          type="url"
                          value={paymentForm.photoUnitUrl}
                          onChange={(e) =>
                            setPaymentForm((prev) => ({ ...prev, photoUnitUrl: e.target.value }))
                          }
                          maxLength={300}
                          placeholder="https://buy.stripe.com/..."
                          className="w-full px-3 py-2 rounded-xl border border-[#D8CEBB] bg-linho text-xs text-texto focus:outline-none focus:border-oliva"
                        />
                      </div>

                      <div className="space-y-1">
                        <label
                          htmlFor="saas-link-photo5"
                          className="block text-xs font-bold text-oliva-escuro"
                        >
                          Link Pacote 5 Fotos IA (R$ 5,00)
                        </label>
                        <input
                          id="saas-link-photo5"
                          type="url"
                          value={paymentForm.photoPack5Url}
                          onChange={(e) =>
                            setPaymentForm((prev) => ({ ...prev, photoPack5Url: e.target.value }))
                          }
                          maxLength={300}
                          placeholder="https://buy.stripe.com/..."
                          className="w-full px-3 py-2 rounded-xl border border-[#D8CEBB] bg-linho text-xs text-texto focus:outline-none focus:border-oliva"
                        />
                      </div>

                      <div className="space-y-1">
                        <label
                          htmlFor="saas-link-photo30"
                          className="block text-xs font-bold text-oliva-escuro"
                        >
                          Link Pacote 30 Fotos IA (R$ 29,00)
                        </label>
                        <input
                          id="saas-link-photo30"
                          type="url"
                          value={paymentForm.photoPack30Url}
                          onChange={(e) =>
                            setPaymentForm((prev) => ({ ...prev, photoPack30Url: e.target.value }))
                          }
                          maxLength={300}
                          placeholder="https://buy.stripe.com/..."
                          className="w-full px-3 py-2 rounded-xl border border-[#D8CEBB] bg-linho text-xs text-texto focus:outline-none focus:border-oliva"
                        />
                      </div>

                      <div className="space-y-1">
                        <label
                          htmlFor="saas-link-video1"
                          className="block text-xs font-bold text-oliva-escuro"
                        >
                          Link 1 Vídeo 8s (R$ 4,00)
                        </label>
                        <input
                          id="saas-link-video1"
                          type="url"
                          value={paymentForm.video8sUnitUrl}
                          onChange={(e) =>
                            setPaymentForm((prev) => ({ ...prev, video8sUnitUrl: e.target.value }))
                          }
                          maxLength={300}
                          placeholder="https://buy.stripe.com/..."
                          className="w-full px-3 py-2 rounded-xl border border-[#D8CEBB] bg-linho text-xs text-texto focus:outline-none focus:border-oliva"
                        />
                      </div>

                      <div className="space-y-1 sm:col-span-2">
                        <label
                          htmlFor="saas-link-video5"
                          className="block text-xs font-bold text-oliva-escuro"
                        >
                          Link Pacote 5 Vídeos 8s (R$ 18,00)
                        </label>
                        <input
                          id="saas-link-video5"
                          type="url"
                          value={paymentForm.video8sPack5Url}
                          onChange={(e) =>
                            setPaymentForm((prev) => ({
                              ...prev,
                              video8sPack5Url: e.target.value,
                            }))
                          }
                          maxLength={300}
                          placeholder="https://buy.stripe.com/..."
                          className="w-full px-3 py-2 rounded-xl border border-[#D8CEBB] bg-linho text-xs text-texto focus:outline-none focus:border-oliva"
                        />
                      </div>
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={isSavingPayment}
                    className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-oliva text-white text-sm font-bold hover:bg-oliva-escuro transition-colors disabled:opacity-60 cursor-pointer"
                  >
                    {isSavingPayment ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                        <span>Salvando...</span>
                      </>
                    ) : (
                      <>
                        <Save className="w-4 h-4" aria-hidden="true" />
                        <span>Salvar Meu Pix &amp; Links</span>
                      </>
                    )}
                  </button>
                </>
              )}
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
