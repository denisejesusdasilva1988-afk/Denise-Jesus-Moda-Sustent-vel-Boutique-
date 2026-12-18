import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Calendar,
  Check,
  Clock,
  MessageCircle,
  RefreshCw,
  Trash2,
  UserX,
  X,
  XCircle,
} from 'lucide-react';
import { Agendamento, AgendamentoStatus, StorefrontFixedStoreConfig } from '../types';
import { buildWhatsAppLink } from '../utils/media';
import { formatDateBr } from './StoreScheduleSection';

interface AgendaAdminModalProps {
  isOpen: boolean;
  agendamentos: Agendamento[];
  fixedStore: StorefrontFixedStoreConfig;
  isLoading: boolean;
  onClose: () => void;
  onRefresh: () => Promise<void>;
  onUpdateStatus: (
    item: Agendamento,
    nextStatus: AgendamentoStatus,
    adminNote?: string,
  ) => Promise<void>;
  onDelete: (item: Agendamento) => Promise<void>;
}

const normalizeDigits = (phone: string) => phone.replace(/\D/g, '');

const buildClientWhatsLink = (
  clientPhone: string,
  message: string,
): string => {
  let digits = normalizeDigits(clientPhone);
  if (digits.length >= 10 && digits.length <= 11 && !digits.startsWith('55')) {
    digits = `55${digits}`;
  }
  return buildWhatsAppLink(digits, message);
};

export const AgendaAdminModal: React.FC<AgendaAdminModalProps> = ({
  isOpen,
  agendamentos,
  fixedStore,
  isLoading,
  onClose,
  onRefresh,
  onUpdateStatus,
  onDelete,
}) => {
  const [busyId, setBusyId] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<'ativos' | 'todos'>('ativos');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const noShowPhones = useMemo(() => {
    const set = new Set<string>();
    agendamentos.forEach((ag) => {
      if (ag.status === 'no_show') {
        const digits = normalizeDigits(ag.whatsapp);
        if (digits.length >= 8) set.add(digits.slice(-9));
      }
    });
    return set;
  }, [agendamentos]);

  const sortedItems = useMemo(() => {
    const priority: Record<AgendamentoStatus, number> = {
      pending: 0,
      confirmed: 1,
      blocked: 2,
      no_show: 3,
      cancelled: 4,
    };
    return [...agendamentos]
      .filter((item) =>
        statusFilter === 'ativos'
          ? item.status === 'pending' || item.status === 'confirmed'
          : true,
      )
      .sort((a, b) => {
        const pDiff = priority[a.status] - priority[b.status];
        if (pDiff !== 0) return pDiff;
        if (a.date !== b.date) return a.date.localeCompare(b.date);
        return a.time.localeCompare(b.time);
      });
  }, [agendamentos, statusFilter]);

  if (!isOpen) return null;

  const runAction = async (id: string, fn: () => Promise<void>) => {
    setErrorMsg(null);
    setBusyId(id);
    try {
      await fn();
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Não foi possível atualizar o agendamento.',
      );
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/55 backdrop-blur-[2px] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="agenda-admin-title"
    >
      <div className="bg-[#FFFDF9] border border-[#E2D9C8] rounded-2xl max-w-3xl w-full max-h-[92dvh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between gap-4 px-5 py-4 sm:px-6 border-b border-[#E2D9C8] shrink-0">
          <div>
            <h3 id="agenda-admin-title" className="font-serif text-xl sm:text-2xl font-bold text-[#3B4A38]">
              Agenda de Atendimento Presencial
            </h3>
            <p className="text-xs text-[#666B62]">
              Confirme se o dia e horário estão disponíveis e envie o endereço fixo pelo WhatsApp.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar agenda da loja"
            className="p-2 rounded-lg text-[#666B62] hover:text-[#293527] hover:bg-[#F7F3EB] cursor-pointer"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        {/* Filter & Refresh Bar */}
        <div className="px-5 py-3 bg-[#F7F3EB] border-b border-[#E2D9C8] flex flex-wrap items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setStatusFilter('ativos')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                statusFilter === 'ativos'
                  ? 'bg-[#3B4A38] text-white'
                  : 'bg-white border border-[#E2D9C8] text-[#293527]'
              }`}
            >
              Pendentes &amp; Confirmados
            </button>
            <button
              type="button"
              onClick={() => setStatusFilter('todos')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                statusFilter === 'todos'
                  ? 'bg-[#3B4A38] text-white'
                  : 'bg-white border border-[#E2D9C8] text-[#293527]'
              }`}
            >
              Histórico Completo ({agendamentos.length})
            </button>
          </div>

          <button
            type="button"
            onClick={() => void onRefresh()}
            disabled={isLoading}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#E2D9C8] bg-white text-xs font-semibold text-[#293527] hover:bg-[#EAE2D3] disabled:opacity-50 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} aria-hidden="true" />
            <span>Atualizar</span>
          </button>
        </div>

        {/* List */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-3">
          {errorMsg && (
            <div role="alert" className="p-3 rounded-xl bg-[#FEE2E2] border border-[#FCA5A5] text-[#991B1B] text-xs font-medium">
              {errorMsg}
            </div>
          )}

          {isLoading && sortedItems.length === 0 ? (
            <p className="text-sm text-[#666B62] text-center py-8">Carregando agendamentos...</p>
          ) : sortedItems.length === 0 ? (
            <div className="bg-[#F7F3EB] border border-dashed border-[#E2D9C8] rounded-xl p-8 text-center">
              <Calendar className="w-8 h-8 text-[#3B4A38] mx-auto mb-2 opacity-70" aria-hidden="true" />
              <p className="text-sm font-semibold text-[#293527]">
                Nenhum agendamento nesta visualização.
              </p>
              <p className="text-xs text-[#666B62] mt-1">
                Quando uma cliente solicitar dia e horário no calendário, aparecerá aqui para você confirmar.
              </p>
            </div>
          ) : (
            sortedItems.map((ag) => {
              const isBusy = busyId === ag.id;
              const phoneTail = normalizeDigits(ag.whatsapp).slice(-9);
              const hasPriorNoShow =
                ag.status !== 'no_show' && phoneTail.length >= 8 && noShowPhones.has(phoneTail);

              const badgeStyle =
                ag.status === 'pending'
                  ? 'bg-[#FEF3C7] text-[#92400E] border-[#FCD34D]'
                  : ag.status === 'confirmed'
                    ? 'bg-[#DCFCE7] text-[#166534] border-[#86EFAC]'
                    : ag.status === 'no_show'
                      ? 'bg-[#FEE2E2] text-[#991B1B] border-[#FCA5A5]'
                      : 'bg-[#EAE2D3] text-[#666B62] border-[#D6CCBA]';

              const badgeText =
                ag.status === 'pending'
                  ? 'Aguardando Confirmação'
                  : ag.status === 'confirmed'
                    ? 'Confirmado'
                    : ag.status === 'no_show'
                      ? 'Faltou (Bloqueio)'
                      : 'Cancelado';

              const confirmMsg = [
                `Olá ${ag.clientName}! Aqui é a Denise do Brechó.`,
                `✅ Seu horário está CONFIRMADO para o dia ${formatDateBr(ag.date)} às ${ag.time}!`,
                `📍 Endereço Fixo: ${fixedStore.addressText}`,
                '',
                `Lembrete importante (${fixedStore.commitmentHeadline}): compareça no horário combinado. Caso aconteça algum imprevisto, avise com antecedência para não bloquear a agenda.`,
              ].join('\n');

              const declineMsg = `Olá ${ag.clientName}! Aqui é a Denise do Brechó. Infelizmente o horário de ${formatDateBr(ag.date)} às ${ag.time} não está disponível. Vamos escolher outro dia e horário?`;

              return (
                <div
                  key={ag.id}
                  className="bg-[#F7F3EB] border border-[#E2D9C8] rounded-xl p-4 space-y-3"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-serif text-base font-bold text-[#293527]">
                          {ag.clientName}
                        </span>
                        <span className={`px-2.5 py-0.5 rounded-lg border text-[11px] font-bold ${badgeStyle}`}>
                          {badgeText}
                        </span>
                      </div>

                      <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#666B62]">
                        <span className="inline-flex items-center gap-1 font-semibold text-[#3B4A38]">
                          <Calendar className="w-3.5 h-3.5" aria-hidden="true" />
                          {formatDateBr(ag.date)}
                        </span>
                        <span className="inline-flex items-center gap-1 font-semibold text-[#3B4A38]">
                          <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                          {ag.time}
                        </span>
                        <span>WhatsApp: {ag.whatsapp}</span>
                      </div>
                    </div>
                  </div>

                  {ag.notes && (
                    <p className="text-xs text-[#2D312B] bg-white border border-[#E2D9C8] rounded-lg px-3 py-2">
                      <strong>Observação:</strong> {ag.notes}
                    </p>
                  )}

                  {hasPriorNoShow && (
                    <div className="flex items-center gap-2 p-2.5 rounded-lg bg-[#FEE2E2] border border-[#FCA5A5] text-[#991B1B] text-xs font-semibold">
                      <AlertTriangle className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span>
                        Alerta de histórico: este WhatsApp já teve falta marcada anteriormente.
                      </span>
                    </div>
                  )}

                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    {ag.status === 'pending' && (
                      <>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() =>
                            void runAction(ag.id, () => onUpdateStatus(ag, 'confirmed'))
                          }
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#3B4A38] text-white text-xs font-semibold hover:bg-[#293527] disabled:opacity-50 cursor-pointer"
                        >
                          <Check className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Confirmar Dia &amp; Horário</span>
                        </button>

                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() =>
                            void runAction(ag.id, () => onUpdateStatus(ag, 'cancelled'))
                          }
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-[#E2D9C8] text-[#991B1B] text-xs font-semibold hover:bg-[#FEE2E2] disabled:opacity-50 cursor-pointer"
                        >
                          <XCircle className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Recusar &amp; Liberar Horário</span>
                        </button>
                      </>
                    )}

                    {ag.status === 'confirmed' && (
                      <>
                        <a
                          href={buildClientWhatsLink(ag.whatsapp, confirmMsg)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#25D366] text-white text-xs font-semibold hover:bg-[#1EBE5B]"
                        >
                          <MessageCircle className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Enviar Confirmação + Endereço</span>
                        </a>

                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() =>
                            void runAction(ag.id, () => onUpdateStatus(ag, 'no_show'))
                          }
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#FEE2E2] border border-[#FCA5A5] text-[#991B1B] text-xs font-semibold hover:bg-[#FECACA] disabled:opacity-50 cursor-pointer"
                        >
                          <UserX className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Marcar Falta (Não Veio)</span>
                        </button>

                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() =>
                            void runAction(ag.id, () => onUpdateStatus(ag, 'cancelled'))
                          }
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-[#E2D9C8] text-[#666B62] text-xs font-semibold hover:bg-[#EAE2D3] disabled:opacity-50 cursor-pointer"
                        >
                          <XCircle className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Cancelar &amp; Liberar</span>
                        </button>
                      </>
                    )}

                    {ag.status === 'cancelled' && (
                      <a
                        href={buildClientWhatsLink(ag.whatsapp, declineMsg)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#25D366] text-white text-xs font-semibold hover:bg-[#1EBE5B]"
                      >
                        <MessageCircle className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Sugerir Outro Horário no WhatsApp</span>
                      </a>
                    )}

                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => void runAction(ag.id, () => onDelete(ag))}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white border border-[#E2D9C8] text-[#666B62] text-xs font-semibold hover:bg-[#FEE2E2] hover:text-[#991B1B] disabled:opacity-50 cursor-pointer ml-auto"
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Excluir</span>
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
