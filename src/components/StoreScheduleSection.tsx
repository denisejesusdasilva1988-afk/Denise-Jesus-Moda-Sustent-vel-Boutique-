import React, { useMemo, useState } from 'react';
import {
  Calendar,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Lock,
  MapPin,
  MessageCircle,
  Pencil,
  ShieldAlert,
  Unlock,
} from 'lucide-react';
import {
  AgendaSlot,
  SCHEMA_LIMITS,
  STORE_INFO,
  StorefrontFixedStoreConfig,
} from '../types';
import { buildWhatsAppLink } from '../utils/media';

interface StoreScheduleSectionProps {
  fixedStore: StorefrontFixedStoreConfig;
  slotsMap: Record<string, AgendaSlot>;
  isAdminMode: boolean;
  pendingCount: number;
  whatsappNumber?: string;
  storeName?: string;
  onOpenStoreEditor: () => void;
  onOpenAgendaAdmin: () => void;
  onSubmitBooking: (payload: {
    date: string;
    time: string;
    clientName: string;
    whatsapp: string;
    notes: string;
    acceptedCommitment: boolean;
  }) => Promise<void>;
  onAdminToggleSlotBlock: (date: string, time: string) => Promise<void>;
}

const WEEKDAYS = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
const MONTHS_PT = [
  'Janeiro',
  'Fevereiro',
  'Março',
  'Abril',
  'Maio',
  'Junho',
  'Julho',
  'Agosto',
  'Setembro',
  'Outubro',
  'Novembro',
  'Dezembro',
];

const pad2 = (n: number) => String(n).padStart(2, '0');

export const toDateString = (d: Date): string =>
  `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;

export const formatDateBr = (dateStr: string): string => {
  const parts = dateStr.split('-');
  if (parts.length !== 3) return dateStr;
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
};

export const buildSlotKey = (dateStr: string, timeStr: string): string =>
  `${dateStr}_${timeStr.replace(':', '-')}`;

export const StoreScheduleSection: React.FC<StoreScheduleSectionProps> = ({
  fixedStore,
  slotsMap,
  isAdminMode,
  pendingCount,
  whatsappNumber = STORE_INFO.whatsappNumber,
  storeName,
  onOpenStoreEditor,
  onOpenAgendaAdmin,
  onSubmitBooking,
  onAdminToggleSlotBlock,
}) => {
  const today = useMemo(() => new Date(), []);
  const todayStr = useMemo(() => toDateString(today), [today]);

  const [viewYear, setViewYear] = useState(today.getFullYear());
  const [viewMonth, setViewMonth] = useState(today.getMonth());
  const [selectedDate, setSelectedDate] = useState<string>(todayStr);
  const [selectedTime, setSelectedTime] = useState<string>('');

  const [clientName, setClientName] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [notes, setNotes] = useState('');
  const [acceptedCommitment, setAcceptedCommitment] = useState(false);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [togglingSlotKey, setTogglingSlotKey] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [submittedBooking, setSubmittedBooking] = useState<{
    date: string;
    time: string;
    clientName: string;
    whatsapp: string;
    notes: string;
  } | null>(null);

  const slotList = useMemo(() => {
    const cleaned = (fixedStore.slots || []).filter((s) => /^[0-9]{2}:[0-9]{2}$/.test(s));
    return cleaned.length > 0
      ? cleaned
      : ['09:00', '10:00', '11:00', '13:00', '14:00', '15:00', '16:00', '17:00'];
  }, [fixedStore.slots]);

  const calendarDays = useMemo(() => {
    const firstDay = new Date(viewYear, viewMonth, 1);
    const offset = firstDay.getDay();
    const totalDays = new Date(viewYear, viewMonth + 1, 0).getDate();
    const cells: (number | null)[] = [];
    for (let i = 0; i < offset; i++) cells.push(null);
    for (let d = 1; d <= totalDays; d++) cells.push(d);
    return cells;
  }, [viewYear, viewMonth]);

  const slotCountByDate = useMemo(() => {
    const counts: Record<string, { occupied: number }> = {};
    Object.values(slotsMap).forEach((slot) => {
      if (!counts[slot.date]) counts[slot.date] = { occupied: 0 };
      counts[slot.date].occupied += 1;
    });
    return counts;
  }, [slotsMap]);

  if (!fixedStore.enabled && !isAdminMode) {
    return null;
  }

  const goPrevMonth = () => {
    if (viewMonth === 0) {
      setViewYear((y) => y - 1);
      setViewMonth(11);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const goNextMonth = () => {
    if (viewMonth === 11) {
      setViewYear((y) => y + 1);
      setViewMonth(0);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const handleSelectDate = (day: number) => {
    const candidate = `${viewYear}-${pad2(viewMonth + 1)}-${pad2(day)}`;
    if (candidate < todayStr) return;
    setSelectedDate(candidate);
    setSelectedTime('');
    setFormError(null);
    setSubmittedBooking(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!selectedDate || selectedDate < todayStr) {
      setFormError('Escolha uma data válida no calendário.');
      return;
    }
    if (!selectedTime) {
      setFormError('Escolha um horário disponível abaixo do calendário.');
      return;
    }
    if (clientName.trim().length < 2) {
      setFormError('Informe seu nome completo para o agendamento.');
      return;
    }
    const digitsOnly = whatsapp.replace(/\D/g, '');
    if (digitsOnly.length < 8) {
      setFormError('Informe um número de WhatsApp válido com DDD.');
      return;
    }
    if (!acceptedCommitment) {
      setFormError(
        'Marque a caixa de compromisso responsável antes de solicitar o agendamento.',
      );
      return;
    }

    setIsSubmitting(true);
    try {
      const payload = {
        date: selectedDate,
        time: selectedTime,
        clientName: clientName.trim().slice(0, SCHEMA_LIMITS.AGENDAMENTO_NAME_MAX),
        whatsapp: whatsapp.trim().slice(0, SCHEMA_LIMITS.AGENDAMENTO_WHATS_MAX),
        notes: notes.trim().slice(0, SCHEMA_LIMITS.AGENDAMENTO_NOTES_MAX),
        acceptedCommitment: true,
      };
      await onSubmitBooking(payload);
      setSubmittedBooking(payload);
      setSelectedTime('');
      setNotes('');
      setAcceptedCommitment(false);
    } catch (err) {
      setFormError(
        err instanceof Error
          ? err.message
          : 'Não foi possível enviar sua solicitação. Tente outro horário ou chame no WhatsApp.',
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const brandLabel = (storeName || STORE_INFO.brandName).trim();
  const isDeniseBrand = brandLabel.toLowerCase().includes('denise');
  const directWhatsLink = buildWhatsAppLink(
    whatsappNumber,
    isDeniseBrand
      ? `Olá Denise! Gostaria de verificar disponibilidade de dia e horário para visitar a Loja Fixa do Brechó (${fixedStore.commitmentHeadline}).`
      : `Olá! Gostaria de verificar disponibilidade de dia e horário para visitar a *${brandLabel}* (${fixedStore.commitmentHeadline}).`,
  );

  const submittedWhatsLink = submittedBooking
    ? buildWhatsAppLink(
        whatsappNumber,
        [
          isDeniseBrand
            ? 'Olá Denise! Acabei de solicitar um agendamento na Loja Fixa do Brechó:'
            : `Olá! Acabei de solicitar um agendamento na *${brandLabel}*:`,
          `📅 Data: ${formatDateBr(submittedBooking.date)}`,
          `⏰ Horário: ${submittedBooking.time}`,
          `👤 Nome: ${submittedBooking.clientName}`,
          `📱 Meu WhatsApp: ${submittedBooking.whatsapp}`,
          submittedBooking.notes ? `📝 Assunto: ${submittedBooking.notes}` : null,
          '',
          `✅ Li e assumo o compromisso: ${fixedStore.commitmentHeadline}. Vou comparecer caso você confirme disponibilidade.`,
          'Por favor, me confirme se esse dia e horário estão disponíveis!',
        ]
          .filter(Boolean)
          .join('\n'),
      )
    : directWhatsLink;

  const isPrevMonthDisabled =
    viewYear < today.getFullYear() ||
    (viewYear === today.getFullYear() && viewMonth <= today.getMonth());

  return (
    <section
      id="loja-fisica"
      className={`mt-12 bg-linho-card border border-[#E2D9C8] rounded-2xl p-5 sm:p-8 ${
        !fixedStore.enabled ? 'opacity-65 border-dashed' : ''
      }`}
    >
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4 mb-6">
        <div className="max-w-2xl">
          {fixedStore.eyebrow.trim() && (
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-oliva mb-1.5">
              {fixedStore.eyebrow}
            </p>
          )}
          <h2 className="font-serif text-2xl sm:text-3xl font-bold text-oliva-escuro text-balance">
            {fixedStore.title || 'Loja Fixa · Agenda com Hora Marcada'}
          </h2>
          {!fixedStore.enabled && isAdminMode && (
            <span className="inline-block mt-1 text-[11px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-[#EAE2D3] text-[#666B62]">
              Seção oculta para clientes
            </span>
          )}
        </div>

        {isAdminMode && (
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onOpenAgendaAdmin}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-oliva text-white text-xs font-semibold hover:bg-oliva-escuro transition-colors cursor-pointer"
            >
              <Calendar className="w-3.5 h-3.5" aria-hidden="true" />
              <span>
                Agenda da Loja{pendingCount > 0 ? ` (${pendingCount} pendente${pendingCount > 1 ? 's' : ''})` : ''}
              </span>
            </button>

            <button
              type="button"
              onClick={onOpenStoreEditor}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-dourado bg-linho text-oliva text-xs font-semibold hover:bg-[#EAE2D3] transition-colors cursor-pointer"
            >
              <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Editar Endereço &amp; Horários</span>
            </button>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Fixed Store Address + Responsibility Commitment */}
        <div className="lg:col-span-5 space-y-4">
          <div className="bg-linho border border-[#E2D9C8] rounded-xl p-5 space-y-3">
            <div className="flex items-center gap-2 text-oliva font-bold text-sm">
              <MapPin className="w-4 h-4 shrink-0" aria-hidden="true" />
              <h3>{fixedStore.addressLabel || 'Loja Brechó · Endereço Fixo'}</h3>
            </div>

            <p className="text-sm text-texto leading-relaxed whitespace-pre-line">
              {fixedStore.addressText}
            </p>

            {fixedStore.hoursSummary.trim() && (
              <div className="flex items-start gap-2 pt-2 border-t border-[#E2D9C8] text-xs text-[#666B62]">
                <Clock className="w-4 h-4 text-oliva shrink-0 mt-0.5" aria-hidden="true" />
                <span>{fixedStore.hoursSummary}</span>
              </div>
            )}

            <a
              href={directWhatsLink}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#25D366] text-white text-xs sm:text-sm font-semibold hover:bg-[#1EBE5B] transition-colors"
            >
              <MessageCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Chamar no WhatsApp para Marcar</span>
            </a>
          </div>

          <div className="bg-[#FEF2F2] border border-[#FECACA] rounded-xl p-5 space-y-2.5">
            <div className="flex items-center gap-2 text-[#991B1B] font-bold text-sm uppercase tracking-wide">
              <ShieldAlert className="w-4 h-4 shrink-0" aria-hidden="true" />
              <h3>{fixedStore.commitmentHeadline || 'MARCAR COM RESPONSABILIDADE'}</h3>
            </div>

            <p className="text-xs sm:text-[13px] text-[#7F1D1D] leading-relaxed whitespace-pre-line">
              {fixedStore.commitmentPolicy}
            </p>

            <div className="pt-2 border-t border-[#FECACA] text-[11px] font-semibold text-[#991B1B] space-y-1">
              <p>• Agende e compareça realmente para não bloquear a agenda de outras clientes.</p>
              <p>• Falta sem aviso é desconsideração com nosso tempo e pode bloquear definitivamente novos atendimentos.</p>
              <p>• Após escolher seu dia e horário ao lado, a Denise confirma a disponibilidade.</p>
            </div>
          </div>
        </div>

        {/* Right Column: Interactive Date + Hour Calendar & Booking Form */}
        <div className="lg:col-span-7 bg-linho border border-[#E2D9C8] rounded-xl p-4 sm:p-6 space-y-5">
          {/* Calendar Header */}
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Calendar className="w-4 h-4 text-oliva" aria-hidden="true" />
              <h3 className="font-serif text-lg font-bold text-oliva-escuro">
                {MONTHS_PT[viewMonth]} de {viewYear}
              </h3>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={goPrevMonth}
                disabled={isPrevMonthDisabled}
                aria-label="Mês anterior"
                className="p-2 rounded-lg border border-[#E2D9C8] bg-white text-oliva-escuro hover:bg-[#EAE2D3] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={goNextMonth}
                aria-label="Próximo mês"
                className="p-2 rounded-lg border border-[#E2D9C8] bg-white text-oliva-escuro hover:bg-[#EAE2D3] cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </div>

          {/* Weekday Labels + Days Grid */}
          <div>
            <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-semibold uppercase tracking-wider text-[#666B62] mb-1.5">
              {WEEKDAYS.map((wd) => (
                <div key={wd} className="py-1">
                  {wd}
                </div>
              ))}
            </div>

            <div className="grid grid-cols-7 gap-1.5">
              {calendarDays.map((day, idx) => {
                if (day === null) {
                  return <div key={`empty-${idx}`} className="h-10 sm:h-11" />;
                }
                const dateStr = `${viewYear}-${pad2(viewMonth + 1)}-${pad2(day)}`;
                const isPast = dateStr < todayStr;
                const isSelected = dateStr === selectedDate;
                const isToday = dateStr === todayStr;
                const occupiedCount = slotCountByDate[dateStr]?.occupied ?? 0;

                return (
                  <button
                    key={dateStr}
                    type="button"
                    disabled={isPast}
                    onClick={() => handleSelectDate(day)}
                    aria-label={`Selecionar dia ${formatDateBr(dateStr)}`}
                    aria-pressed={isSelected}
                    className={`relative h-10 sm:h-11 rounded-lg text-xs sm:text-sm font-semibold transition-colors flex flex-col items-center justify-center ${
                      isPast
                        ? 'text-[#666B62]/40 bg-transparent cursor-not-allowed'
                        : isSelected
                          ? 'bg-oliva text-white cursor-pointer'
                          : isToday
                            ? 'bg-white border-2 border-dourado text-oliva-escuro hover:bg-[#EAE2D3] cursor-pointer'
                            : 'bg-white border border-[#E2D9C8] text-oliva-escuro hover:bg-[#EAE2D3] cursor-pointer'
                    }`}
                  >
                    <span className="tabular-nums leading-none">{day}</span>
                    {occupiedCount > 0 && !isPast && (
                      <span
                        className={`mt-1 w-1.5 h-1.5 rounded-full ${
                          isSelected ? 'bg-dourado' : 'bg-oliva'
                        }`}
                      />
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Time Slots for Selected Day */}
          <div className="pt-3 border-t border-[#E2D9C8] space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-bold text-oliva-escuro">
                Horários em {formatDateBr(selectedDate)}:
              </p>
              <span className="text-[11px] text-[#666B62]">
                {isAdminMode
                  ? 'Modo Admin: clique em Bloquear/Liberar nos horários'
                  : 'Escolha um horário livre para solicitar'}
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {slotList.map((time) => {
                const sKey = buildSlotKey(selectedDate, time);
                const slot = slotsMap[sKey];
                const isOccupied = Boolean(slot);
                const isSelectedTime = selectedTime === time && !isOccupied;
                const isToggling = togglingSlotKey === sKey;

                let statusNote = 'Disponível';
                if (slot?.status === 'confirmed') statusNote = 'Confirmado';
                else if (slot?.status === 'pending') statusNote = 'Aguardando Denise';
                else if (slot?.status === 'blocked') statusNote = 'Indisponível';

                return (
                  <div key={sKey} className="flex flex-col gap-1">
                    <button
                      type="button"
                      disabled={isOccupied}
                      onClick={() => {
                        setSelectedTime(time);
                        setFormError(null);
                        setSubmittedBooking(null);
                      }}
                      className={`px-3 py-2 rounded-xl border text-center transition-colors ${
                        isOccupied
                          ? slot?.status === 'confirmed'
                            ? 'bg-[#EAE2D3] border-[#D6CCBA] text-[#666B62] cursor-not-allowed'
                            : slot?.status === 'pending'
                              ? 'bg-[#FEF3C7] border-[#FCD34D] text-[#92400E] cursor-not-allowed'
                              : 'bg-[#FEE2E2]/70 border-[#FCA5A5] text-[#991B1B] cursor-not-allowed'
                          : isSelectedTime
                            ? 'bg-oliva border-oliva text-white cursor-pointer'
                            : 'bg-white border-[#E2D9C8] text-oliva-escuro hover:bg-[#EAE2D3] cursor-pointer'
                      }`}
                    >
                      <span className="block text-sm font-bold tabular-nums">{time}</span>
                      <span
                        className={`block text-[10px] leading-tight mt-0.5 ${
                          isSelectedTime ? 'text-white/90' : 'opacity-80'
                        }`}
                      >
                        {statusNote}
                      </span>
                    </button>

                    {isAdminMode && (!slot || slot.status === 'blocked') && (
                      <button
                        type="button"
                        disabled={isToggling}
                        onClick={async () => {
                          setTogglingSlotKey(sKey);
                          try {
                            await onAdminToggleSlotBlock(selectedDate, time);
                          } finally {
                            setTogglingSlotKey(null);
                          }
                        }}
                        className="inline-flex items-center justify-center gap-1 py-1 px-2 rounded-lg text-[10px] font-semibold bg-white border border-[#E2D9C8] text-oliva hover:bg-[#EAE2D3] cursor-pointer disabled:opacity-50"
                      >
                        {slot?.status === 'blocked' ? (
                          <>
                            <Unlock className="w-3 h-3" aria-hidden="true" />
                            <span>Liberar</span>
                          </>
                        ) : (
                          <>
                            <Lock className="w-3 h-3" aria-hidden="true" />
                            <span>Bloquear</span>
                          </>
                        )}
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Booking Confirmation State or Form */}
          {submittedBooking ? (
            <div className="bg-[#DCFCE7] border border-[#22C55E] rounded-xl p-4 sm:p-5 space-y-3">
              <div className="flex items-start gap-2.5 text-[#166534]">
                <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5" aria-hidden="true" />
                <div className="space-y-1">
                  <p className="text-sm font-bold">
                    Pedido enviado para {formatDateBr(submittedBooking.date)} às {submittedBooking.time}!
                  </p>
                  <p className="text-xs leading-relaxed">
                    Agora toque no botão abaixo para avisar a Denise no WhatsApp e aguarde a
                    confirmação de disponibilidade e endereço.
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <a
                  href={submittedWhatsLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#25D366] text-white text-xs sm:text-sm font-semibold hover:bg-[#1EBE5B] transition-colors"
                >
                  <MessageCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Confirmar no WhatsApp da Denise</span>
                </a>

                <button
                  type="button"
                  onClick={() => setSubmittedBooking(null)}
                  className="px-4 py-2.5 rounded-xl bg-white border border-[#22C55E] text-[#166534] text-xs font-semibold hover:bg-[#F0FDF4] cursor-pointer"
                >
                  Fazer outro pedido
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="pt-3 border-t border-[#E2D9C8] space-y-3">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-bold text-oliva-escuro">
                  {selectedTime
                    ? `Solicitar ${formatDateBr(selectedDate)} às ${selectedTime}`
                    : 'Selecione um horário disponível acima para agendar'}
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="ag-name" className="block text-xs font-semibold text-oliva-escuro mb-1">
                    Seu Nome Completo *
                  </label>
                  <input
                    id="ag-name"
                    type="text"
                    maxLength={SCHEMA_LIMITS.AGENDAMENTO_NAME_MAX}
                    value={clientName}
                    onChange={(e) => setClientName(e.target.value)}
                    placeholder="Ex: Maria Aparecida"
                    className="w-full px-3 py-2 rounded-xl border border-[#E2D9C8] bg-white text-xs text-texto"
                  />
                </div>

                <div>
                  <label htmlFor="ag-whats" className="block text-xs font-semibold text-oliva-escuro mb-1">
                    Seu WhatsApp (com DDD) *
                  </label>
                  <input
                    id="ag-whats"
                    type="tel"
                    maxLength={SCHEMA_LIMITS.AGENDAMENTO_WHATS_MAX}
                    value={whatsapp}
                    onChange={(e) => setWhatsapp(e.target.value)}
                    placeholder="Ex: (21) 99999-9999"
                    className="w-full px-3 py-2 rounded-xl border border-[#E2D9C8] bg-white text-xs text-texto"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="ag-notes" className="block text-xs font-semibold text-oliva-escuro mb-1">
                  O que deseja ver na loja? (opcional)
                </label>
                <input
                  id="ag-notes"
                  type="text"
                  maxLength={SCHEMA_LIMITS.AGENDAMENTO_NOTES_MAX}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Ex: Vestidos M, Lotes fechados, Achadinhos..."
                  className="w-full px-3 py-2 rounded-xl border border-[#E2D9C8] bg-white text-xs text-texto"
                />
              </div>

              <label className="flex items-start gap-2.5 p-3 rounded-xl bg-white border border-[#FECACA] cursor-pointer">
                <input
                  type="checkbox"
                  checked={acceptedCommitment}
                  onChange={(e) => setAcceptedCommitment(e.target.checked)}
                  className="mt-0.5 w-4 h-4 accent-[#991B1B] shrink-0"
                />
                <span className="text-[11px] sm:text-xs text-texto leading-relaxed">
                  <strong className="text-[#991B1B]">{fixedStore.commitmentHeadline}:</strong>{' '}
                  Comprometo-me a comparecer no dia e horário caso a Denise confirme disponibilidade,
                  ciente de que faltar sem compromisso gera bloqueio de novos atendimentos.
                </span>
              </label>

              {formError && (
                <div
                  role="alert"
                  className="p-3 rounded-xl bg-[#FEE2E2] border border-[#FCA5A5] text-[#991B1B] text-xs font-medium"
                >
                  {formError}
                </div>
              )}

              <button
                type="submit"
                disabled={isSubmitting || !selectedTime}
                className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-oliva text-white text-xs sm:text-sm font-semibold hover:bg-oliva-escuro disabled:opacity-50 transition-colors cursor-pointer"
              >
                <MessageCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>
                  {isSubmitting
                    ? 'Registrando pedido...'
                    : 'Solicitar Horário para Denise Confirmar'}
                </span>
              </button>
            </form>
          )}
        </div>
      </div>
    </section>
  );
};
