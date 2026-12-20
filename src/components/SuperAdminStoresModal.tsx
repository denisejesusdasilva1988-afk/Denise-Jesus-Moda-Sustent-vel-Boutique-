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
  PauseCircle,
  RefreshCw,
  Save,
  ShieldCheck,
  Store,
  X,
} from 'lucide-react';
import { auth, db } from '../firebase';
import { DEFAULT_PAYMENT_LINKS_CONFIG, PaymentLinksConfig } from '../types';
import { buildLojaShareUrl, getLojaAccessState, LojaMeta } from '../utils/tenantPaths';

interface SuperAdminStoresModalProps {
  isOpen: boolean;
  onClose: () => void;
  onToast: (type: 'success' | 'error', text: string) => void;
}

const PLAN_LABELS: Record<LojaMeta['plan'], string> = {
  trial: 'Aguardando Pag.',
  site: 'Site',
  pdv: 'PDV',
  combo: 'Combo',
};

function formatDatePt(ts?: Timestamp | null): string {
  if (!ts?.toDate) return '—';
  return ts.toDate().toLocaleDateString('pt-BR');
}

export const SuperAdminStoresModal: React.FC<SuperAdminStoresModalProps> = ({
  isOpen,
  onClose,
  onToast,
}) => {
  const [activeTab, setActiveTab] = useState<'lojas' | 'pagamentos'>('lojas');
  const [stores, setStores] = useState<LojaMeta[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [payConfig, setPayConfig] = useState<PaymentLinksConfig>(DEFAULT_PAYMENT_LINKS_CONFIG);
  const [isLoadingPay, setIsLoadingPay] = useState(false);
  const [isSavingPay, setIsSavingPay] = useState(false);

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
    } catch {
      setErrorMsg('Não foi possível carregar as lojas agora.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  const loadPaymentConfig = useCallback(async () => {
    setIsLoadingPay(true);
    try {
      const snap = await getDoc(doc(db, 'config', 'pagamentos'));
      if (snap.exists()) {
        const data = snap.data() as Partial<PaymentLinksConfig>;
        setPayConfig({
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
    } catch {
      // Ignore if not configured yet
    } finally {
      setIsLoadingPay(false);
    }
  }, []);

  const handleSavePaymentConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    const uid = auth.currentUser?.uid;
    if (!uid) {
      setErrorMsg('Entre novamente com sua conta Google para salvar os links.');
      return;
    }
    const urlFields: (keyof PaymentLinksConfig)[] = [
      'siteMonthlyUrl',
      'photoUnitUrl',
      'photoPack5Url',
      'photoPack30Url',
      'video8sUnitUrl',
      'video8sPack5Url',
    ];
    for (const key of urlFields) {
      const val = payConfig[key].trim();
      if (val && !val.startsWith('https://')) {
        setErrorMsg('Todos os links de pagamento precisam começar com https:// (ex.: https://buy.stripe.com/...).');
        return;
      }
    }
    setErrorMsg(null);
    setIsSavingPay(true);
    try {
      await setDoc(doc(db, 'config', 'pagamentos'), {
        pixKey: payConfig.pixKey.trim().slice(0, 120),
        pixReceiverName: (payConfig.pixReceiverName.trim() || 'Denise Jesus').slice(0, 80),
        siteMonthlyUrl: payConfig.siteMonthlyUrl.trim().slice(0, 300),
        photoUnitUrl: payConfig.photoUnitUrl.trim().slice(0, 300),
        photoPack5Url: payConfig.photoPack5Url.trim().slice(0, 300),
        photoPack30Url: payConfig.photoPack30Url.trim().slice(0, 300),
        video8sUnitUrl: payConfig.video8sUnitUrl.trim().slice(0, 300),
        video8sPack5Url: payConfig.video8sPack5Url.trim().slice(0, 300),
        updatedBy: uid,
        updatedAt: serverTimestamp(),
      });
      onToast('success', 'Links de pagamento e chave Pix salvos no site!');
    } catch {
      setErrorMsg('Não foi possível salvar os links de pagamento agora. Verifique sua conexão e login.');
    } finally {
      setIsSavingPay(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      void loadStores();
      void loadPaymentConfig();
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
        `"${store.brandName}" ativada no plano ${PLAN_LABELS[plan]} até ${formatDatePt(nextPaidUntil)}!`,
      );
    } catch {
      onToast('error', 'Não foi possível ativar a loja agora.');
    } finally {
      setBusyId(null);
    }
  };

  const handleExtendTrial = async (store: LojaMeta) => {
    setBusyId(store.id);
    try {
      const baseMs = Math.max(Date.now(), store.trialEndsAt?.toMillis?.() ?? 0);
      const nextTrial = Timestamp.fromMillis(baseMs + 7 * 86400000);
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
      onToast('success', `Cortesia de "${store.brandName}" liberada até ${formatDatePt(nextTrial)}.`);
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
              Minhas Lojas ({stores.length})
            </h2>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={isLoading}
              onClick={() => void loadStores()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/15 text-white text-xs font-semibold hover:bg-white/25 transition-colors cursor-pointer disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} aria-hidden="true" />
              <span>Atualizar</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Fechar painel de lojas"
              className="p-1.5 rounded-lg text-white/80 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" aria-hidden="true" />
            </button>
          </div>
        </div>

        <div className="px-5 pt-3.5 pb-3 border-b border-[#E2D9C8] flex flex-wrap gap-2 shrink-0 bg-linho-card">
          <button
            type="button"
            onClick={() => {
              setActiveTab('lojas');
              setErrorMsg(null);
            }}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
              activeTab === 'lojas'
                ? 'bg-oliva border-oliva text-white'
                : 'bg-linho border-[#E2D9C8] text-oliva-escuro hover:bg-[#EAE2D3]'
            }`}
          >
            <Store className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Lojas Cadastradas ({stores.length})</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setActiveTab('pagamentos');
              setErrorMsg(null);
            }}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
              activeTab === 'pagamentos'
                ? 'bg-oliva border-oliva text-white'
                : 'bg-linho border-[#E2D9C8] text-oliva-escuro hover:bg-[#EAE2D3]'
            }`}
          >
            <CreditCard className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Configurar Pagamentos</span>
          </button>
        </div>

        <div className="p-5 overflow-y-auto space-y-4">
          {errorMsg && (
            <div
              role="alert"
              className="p-3 rounded-xl bg-[#FEE2E2] border border-[#FCA5A5] text-[#991B1B] text-xs font-medium"
            >
              {errorMsg}
            </div>
          )}

          {activeTab === 'pagamentos' ? (
            isLoadingPay ? (
              <div className="py-10 flex flex-col items-center justify-center gap-2 text-xs text-[#5E635A]">
                <Loader2 className="w-5 h-5 animate-spin text-oliva" aria-hidden="true" />
                <span>Carregando configuração de pagamentos...</span>
              </div>
            ) : (
              <form onSubmit={(e) => void handleSavePaymentConfig(e)} className="space-y-4">
                <div className="bg-[#FAF6EC] border border-[#E5D3A8] rounded-xl p-3.5 text-xs text-[#5C4B2A] leading-relaxed">
                  Cole aqui sua <strong>Chave Pix</strong> (dica: use uma <strong>chave aleatória</strong> no
                  banco para não expor seu CPF!) e os <strong>Links de Pagamento públicos</strong> da
                  Stripe (<em>https://buy.stripe.com/...</em>) ou Mercado Pago. <strong>Nunca</strong> cole
                  chaves secretas ou senhas aqui.
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="pay-pix-key" className="block text-xs font-bold text-oliva-escuro mb-1">
                      Chave Pix (opcional)
                    </label>
                    <input
                      id="pay-pix-key"
                      type="text"
                      maxLength={120}
                      value={payConfig.pixKey}
                      onChange={(e) => setPayConfig((p) => ({ ...p, pixKey: e.target.value }))}
                      placeholder="Cole sua chave aleatória, e-mail ou celular"
                      className="w-full px-3 py-2 rounded-xl border border-[#D8CEBB] bg-white text-xs text-texto focus:outline-none focus:border-oliva"
                    />
                  </div>
                  <div>
                    <label htmlFor="pay-pix-name" className="block text-xs font-bold text-oliva-escuro mb-1">
                      Nome do Favorecido no Pix
                    </label>
                    <input
                      id="pay-pix-name"
                      type="text"
                      maxLength={80}
                      value={payConfig.pixReceiverName}
                      onChange={(e) => setPayConfig((p) => ({ ...p, pixReceiverName: e.target.value }))}
                      placeholder="Ex: Denise Jesus"
                      className="w-full px-3 py-2 rounded-xl border border-[#D8CEBB] bg-white text-xs text-texto focus:outline-none focus:border-oliva"
                    />
                  </div>
                </div>

                <div className="space-y-2.5">
                  <p className="text-[11px] font-bold uppercase tracking-wide text-oliva">
                    Links de Pagamento (Stripe / Mercado Pago — opcional)
                  </p>
                  {[
                    { key: 'siteMonthlyUrl' as const, label: 'Site Inteligente — R$ 39,90/mês' },
                    { key: 'photoUnitUrl' as const, label: '1 Foto IA (Avulso) — R$ 1,00' },
                    { key: 'photoPack5Url' as const, label: 'Pacote 5 Fotos IA — R$ 5,00' },
                    { key: 'photoPack30Url' as const, label: 'Pacote 30 Fotos IA — R$ 29,00' },
                    { key: 'video8sUnitUrl' as const, label: '1 Vídeo 8s com Fala — R$ 4,00' },
                    { key: 'video8sPack5Url' as const, label: 'Pacote 5 Vídeos 8s — R$ 18,00' },
                  ].map((item) => (
                    <div key={item.key}>
                      <label htmlFor={`pay-${item.key}`} className="block text-[11px] font-semibold text-oliva-escuro mb-1">
                        {item.label}
                      </label>
                      <input
                        id={`pay-${item.key}`}
                        type="url"
                        maxLength={300}
                        value={payConfig[item.key]}
                        onChange={(e) => setPayConfig((p) => ({ ...p, [item.key]: e.target.value }))}
                        placeholder="https://buy.stripe.com/..."
                        className="w-full px-3 py-2 rounded-xl border border-[#D8CEBB] bg-white text-xs text-texto focus:outline-none focus:border-oliva"
                      />
                    </div>
                  ))}
                </div>

                <button
                  type="submit"
                  disabled={isSavingPay}
                  className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-oliva text-white text-sm font-bold hover:bg-oliva-escuro transition-colors disabled:opacity-60 cursor-pointer"
                >
                  {isSavingPay ? (
                    <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                  ) : (
                    <Save className="w-4 h-4" aria-hidden="true" />
                  )}
                  <span>{isSavingPay ? 'Salvando...' : 'Salvar Pagamentos no Site'}</span>
                </button>
              </form>
            )
          ) : (
          <>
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
              <p className="text-[11px] text-[#92400E] font-semibold">Pendentes / Bloq.</p>
              <p className="font-serif text-xl font-bold text-[#92400E]">{pendingCount}</p>
            </div>
          </div>

          {isLoading ? (
            <div className="py-12 flex flex-col items-center justify-center gap-2 text-xs text-[#5E635A]">
              <Loader2 className="w-6 h-6 animate-spin text-oliva" aria-hidden="true" />
              <span>Carregando lojas cadastradas...</span>
            </div>
          ) : stores.length === 0 ? (
            <div className="bg-linho border border-dashed border-[#D8CEBB] rounded-xl p-8 text-center space-y-2">
              <Store className="w-8 h-8 text-oliva/60 mx-auto" aria-hidden="true" />
              <p className="text-sm font-bold text-oliva-escuro">Nenhuma loja parceira ainda</p>
              <p className="text-xs text-[#5E635A] max-w-md mx-auto leading-relaxed">
                Sua loja principal continua funcionando normalmente. Quando outros lojistas clicarem
                em <strong>Área do Lojista → Criar Minha Loja</strong>, elas ficam bloqueadas aqui
                até você confirmar o pagamento e clicar em <strong>Ativar (+30d)</strong>.
              </p>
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
                      : access.reason === 'trial_expired'
                        ? 'Aguardando pagamento'
                        : access.reason === 'subscription_expired'
                          ? 'Assinatura vencida'
                          : access.reason === 'paused'
                            ? 'Pausada'
                            : 'Bloqueada';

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
                          Pago até: {formatDatePt(store.paidUntil)} · Tipo:{' '}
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
                        onClick={() => void handleActivate(store, 'site')}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-oliva text-white text-xs font-semibold hover:bg-oliva-escuro disabled:opacity-50 cursor-pointer"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Ativar Site (+30d)</span>
                      </button>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => void handleActivate(store, 'combo')}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-dourado text-oliva-escuro text-xs font-bold hover:bg-[#D4B26E] disabled:opacity-50 cursor-pointer"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Ativar Combo (+30d)</span>
                      </button>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => void handleExtendTrial(store)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#D8CEBB] bg-linho text-oliva-escuro text-xs font-semibold hover:bg-[#EAE2D3] disabled:opacity-50 cursor-pointer"
                      >
                        <CalendarPlus className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>+7d Cortesia</span>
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
          )}
        </div>
      </div>
    </div>
  );
};
