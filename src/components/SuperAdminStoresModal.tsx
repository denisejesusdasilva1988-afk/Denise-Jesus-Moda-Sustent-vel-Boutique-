import React, { useCallback, useEffect, useState } from 'react';
import {
  collection,
  doc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  Timestamp,
  updateDoc,
} from 'firebase/firestore';
import {
  CalendarPlus,
  CheckCircle2,
  Copy,
  ExternalLink,
  Loader2,
  MessageCircle,
  PauseCircle,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Store,
  X,
} from 'lucide-react';
import { db } from '../firebase';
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

export const SuperAdminStoresModal: React.FC<SuperAdminStoresModalProps> = ({
  isOpen,
  onClose,
  onToast,
}) => {
  const [stores, setStores] = useState<LojaMeta[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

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

  useEffect(() => {
    if (isOpen) {
      void loadStores();
    }
  }, [isOpen, loadStores]);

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
              <RefreshCw
                className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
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

        <div className="p-5 overflow-y-auto space-y-4">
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
                aparece aqui para você liberar <strong>+30d</strong> ou <strong>+7d grátis</strong>.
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
            <div className="bg-linho border border-dashed border-[#D8CEBB] rounded-xl p-8 text-center space-y-2">
              <Store className="w-8 h-8 text-oliva/60 mx-auto" aria-hidden="true" />
              <p className="text-sm font-bold text-oliva-escuro">Nenhuma loja parceira ainda</p>
              <p className="text-xs text-[#5E635A] max-w-md mx-auto leading-relaxed">
                Sua loja principal continua funcionando normalmente. Quando outros lojistas criarem
                suas lojas, elas aparecem aqui para você <strong>ativar</strong>,{' '}
                <strong>pausar</strong>, <strong>reabrir</strong> ou <strong>copiar o link</strong>.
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
                        onClick={() => void handleActivate(store, 'site')}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-oliva text-white text-xs font-semibold hover:bg-oliva-escuro disabled:opacity-50 cursor-pointer"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>{access.isActive ? 'Renovar Site (+30d)' : 'Ativar Site (+30d)'}</span>
                      </button>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => void handleActivate(store, 'combo')}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-dourado text-oliva-escuro text-xs font-bold hover:bg-[#D4B26E] disabled:opacity-50 cursor-pointer"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>{access.isActive ? 'Renovar Combo (+30d)' : 'Ativar Combo (+30d)'}</span>
                      </button>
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
        </div>
      </div>
    </div>
  );
};
