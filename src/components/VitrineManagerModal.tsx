import React, { useState } from 'react';
import { Check, ImagePlus, RotateCcw, Save, Tag, Trash2, X } from 'lucide-react';
import {
  DEFAULT_VITRINE_SLIDES,
  SCHEMA_LIMITS,
  VITRINE_SLOT_IDS,
  VitrineSlide,
  VitrineSlotId,
} from '../types';
import { compressImageToDataUrl } from '../utils/media';

interface VitrineManagerModalProps {
  isOpen: boolean;
  cloudSlides: Record<string, VitrineSlide>;
  onClose: () => void;
  onSaveSlide: (
    slotId: VitrineSlotId,
    order: number,
    imageUrl: string,
    caption: string,
    badgeText: string,
    sold: boolean,
    visible?: boolean,
  ) => Promise<void>;
  onRestoreDefaultSlide: (slotId: VitrineSlotId) => Promise<void>;
}

export const VitrineManagerModal: React.FC<VitrineManagerModalProps> = ({
  isOpen,
  cloudSlides,
  onClose,
  onSaveSlide,
  onRestoreDefaultSlide,
}) => {
  const [captionDrafts, setCaptionDrafts] = useState<Record<string, string>>({});
  const [badgeDrafts, setBadgeDrafts] = useState<Record<string, string>>({});
  const [busySlot, setBusySlot] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleFileChange = async (
    slotId: VitrineSlotId,
    order: number,
    currentCaption: string,
    currentBadge: string,
    currentSold: boolean,
    e: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const inputEl = e.currentTarget;
    const file = inputEl.files?.[0];
    if (!file) return;

    setErrorMsg(null);
    setBusySlot(slotId);
    try {
      const compressed = await compressImageToDataUrl(file, 1000, 0.82, 160000);
      const caption = (captionDrafts[slotId] ?? currentCaption)
        .trim()
        .slice(0, SCHEMA_LIMITS.CAPTION_MAX);
      const badge = (badgeDrafts[slotId] ?? currentBadge)
        .trim()
        .slice(0, SCHEMA_LIMITS.BADGE_MAX);
      await onSaveSlide(slotId, order, compressed, caption, badge, currentSold, true);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Erro ao enviar imagem da vitrine.');
    } finally {
      inputEl.value = '';
      setBusySlot(null);
    }
  };

  const handleSaveMeta = async (
    slotId: VitrineSlotId,
    order: number,
    imageUrl: string,
    fallbackCaption: string,
    fallbackBadge: string,
    soldState: boolean,
  ) => {
    const nextCaption = (captionDrafts[slotId] ?? fallbackCaption)
      .trim()
      .slice(0, SCHEMA_LIMITS.CAPTION_MAX);
    const nextBadge = (badgeDrafts[slotId] ?? fallbackBadge)
      .trim()
      .slice(0, SCHEMA_LIMITS.BADGE_MAX);
    setErrorMsg(null);
    setBusySlot(slotId);
    try {
      await onSaveSlide(slotId, order, imageUrl, nextCaption, nextBadge, soldState, true);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Erro ao atualizar informações.');
    } finally {
      setBusySlot(null);
    }
  };

  const handleDeleteSlot = async (slotId: VitrineSlotId, order: number, hasDefault: boolean) => {
    setErrorMsg(null);
    setBusySlot(slotId);
    try {
      if (hasDefault) {
        await onSaveSlide(slotId, order, '', '', '', false, false);
      } else {
        await onRestoreDefaultSlide(slotId);
      }
      setCaptionDrafts((prev) => {
        const copy = { ...prev };
        delete copy[slotId];
        return copy;
      });
      setBadgeDrafts((prev) => {
        const copy = { ...prev };
        delete copy[slotId];
        return copy;
      });
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Erro ao excluir imagem.');
    } finally {
      setBusySlot(null);
    }
  };

  const handleRestore = async (slotId: VitrineSlotId) => {
    setErrorMsg(null);
    setBusySlot(slotId);
    try {
      await onRestoreDefaultSlide(slotId);
      setCaptionDrafts((prev) => {
        const copy = { ...prev };
        delete copy[slotId];
        return copy;
      });
      setBadgeDrafts((prev) => {
        const copy = { ...prev };
        delete copy[slotId];
        return copy;
      });
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Erro ao restaurar imagem padrão.');
    } finally {
      setBusySlot(null);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/55 backdrop-blur-[2px] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="vitrine-manager-title"
    >
      <div className="bg-[#FFFDF9] border border-[#E2D9C8] rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6">
        <div className="flex items-start justify-between gap-4 mb-5">
          <div>
            <h3 id="vitrine-manager-title" className="font-serif text-2xl font-bold text-[#3B4A38]">
              Imagens da Vitrine (até 10 itens)
            </h3>
            <p className="text-xs text-[#666B62] mt-1 leading-relaxed">
              Adicione até 10 imagens que passam para o lado, escreva etiquetas como{' '}
              <strong>Achadinho Raro</strong> sobre a imagem, marque como <strong>Vendido</strong> ou
              exclua quando quiser.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar gerenciador da vitrine"
            className="p-2 rounded-lg text-[#666B62] hover:text-[#293527] hover:bg-[#F7F3EB] cursor-pointer"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        {errorMsg && (
          <div
            role="alert"
            className="mb-4 p-3 rounded-xl bg-[#FEE2E2] border border-[#FCA5A5] text-[#991B1B] text-xs font-medium"
          >
            {errorMsg}
          </div>
        )}

        <div className="space-y-4">
          {VITRINE_SLOT_IDS.map((slotId, index) => {
            const order = index + 1;
            const cloudSlide = cloudSlides[slotId];
            const defaultSlide = DEFAULT_VITRINE_SLIDES.find((s) => s.id === slotId);
            const isHidden = cloudSlide?.visible === false;
            const activeSlide = isHidden ? null : cloudSlide ?? defaultSlide ?? null;
            const currentCaption = captionDrafts[slotId] ?? activeSlide?.caption ?? '';
            const currentBadge = badgeDrafts[slotId] ?? activeSlide?.badgeText ?? '';
            const currentSold = Boolean(activeSlide?.sold);
            const isBusy = busySlot === slotId;

            return (
              <div
                key={slotId}
                className="bg-[#F7F3EB] border border-[#E2D9C8] rounded-xl p-4 flex flex-col sm:flex-row gap-4 items-start"
              >
                <div className="relative w-24 h-24 rounded-xl bg-[#EAE2D3] border border-[#E2D9C8] overflow-hidden shrink-0 flex items-center justify-center">
                  {activeSlide ? (
                    <>
                      <img
                        src={activeSlide.imageUrl}
                        alt={`Imagem ${order} da vitrine`}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                      {currentSold && (
                        <div className="absolute inset-0 bg-[#293527]/60 flex items-center justify-center">
                          <span className="bg-[#991B1B] text-white text-[10px] font-bold px-1.5 py-0.5 rounded">
                            VENDIDO
                          </span>
                        </div>
                      )}
                    </>
                  ) : (
                    <span className="text-[11px] font-semibold text-[#666B62] text-center px-2">
                      Espaço #{order}
                    </span>
                  )}
                </div>

                <div className="flex-1 w-full space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-[#293527]">
                      Item {order} {order === 1 ? '(Capa principal)' : ''}
                    </span>
                    <span className="text-[11px] text-[#666B62]">
                      {isHidden
                        ? 'Excluída'
                        : currentSold
                          ? 'Marcada como vendida'
                          : cloudSlide
                            ? 'Salva na nuvem'
                            : defaultSlide
                              ? 'Padrão'
                              : 'Vazia'}
                    </span>
                  </div>

                  {/* Badge / texto na imagem */}
                  <div className="flex flex-wrap gap-2">
                    <input
                      type="text"
                      maxLength={SCHEMA_LIMITS.BADGE_MAX}
                      value={currentBadge}
                      onChange={(e) =>
                        setBadgeDrafts((prev) => ({ ...prev, [slotId]: e.target.value }))
                      }
                      placeholder="Texto na imagem (ex: Achadinho Raro)"
                      className="flex-1 min-w-[160px] px-3 py-1.5 rounded-lg border border-[#E2D9C8] bg-white text-xs text-[#2D312B] focus:outline-none focus:border-[#3B4A38]"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setBadgeDrafts((prev) => ({ ...prev, [slotId]: 'Achadinho Raro' }))
                      }
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#FFFDF9] border border-[#C5A059] text-[#3B4A38] text-[11px] font-semibold hover:bg-[#EAE2D3] cursor-pointer"
                    >
                      <Tag className="w-3 h-3" aria-hidden="true" />
                      <span>Achadinho Raro</span>
                    </button>
                  </div>

                  <div className="flex gap-2">
                    <input
                      type="text"
                      maxLength={SCHEMA_LIMITS.CAPTION_MAX}
                      value={currentCaption}
                      onChange={(e) =>
                        setCaptionDrafts((prev) => ({ ...prev, [slotId]: e.target.value }))
                      }
                      placeholder="Legenda ou aviso opcional"
                      className="flex-1 px-3 py-1.5 rounded-lg border border-[#E2D9C8] bg-white text-xs text-[#2D312B] focus:outline-none focus:border-[#3B4A38]"
                    />
                    {activeSlide && (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() =>
                          handleSaveMeta(
                            slotId,
                            order,
                            activeSlide.imageUrl,
                            activeSlide.caption || '',
                            activeSlide.badgeText || '',
                            currentSold,
                          )
                        }
                        title="Salvar textos"
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#EAE2D3] text-[#293527] text-xs font-semibold hover:bg-[#E2D9C8] disabled:opacity-60 cursor-pointer"
                      >
                        <Save className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Salvar</span>
                      </button>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <label className="relative inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#3B4A38] text-white text-xs font-semibold hover:bg-[#293527] transition-colors cursor-pointer">
                      <ImagePlus className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>
                        {isBusy
                          ? 'Enviando...'
                          : activeSlide
                            ? 'Substituir Foto'
                            : `Adicionar Imagem ${order}`}
                      </span>
                      <input
                        type="file"
                        accept="image/*"
                        disabled={isBusy}
                        onChange={(e) =>
                          handleFileChange(
                            slotId,
                            order,
                            activeSlide?.caption || '',
                            activeSlide?.badgeText || '',
                            currentSold,
                            e,
                          )
                        }
                        className="sr-only"
                      />
                    </label>

                    {activeSlide && (
                      <>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() =>
                            handleSaveMeta(
                              slotId,
                              order,
                              activeSlide.imageUrl,
                              activeSlide.caption || '',
                              activeSlide.badgeText || '',
                              !currentSold,
                            )
                          }
                          className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold border disabled:opacity-60 cursor-pointer ${
                            currentSold
                              ? 'bg-[#DCFCE7] text-[#166534] border-[#22C55E]'
                              : 'bg-[#FEF3C7] text-[#92400E] border-[#F59E0B]'
                          }`}
                        >
                          {currentSold ? (
                            <>
                              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>Disponível</span>
                            </>
                          ) : (
                            <>
                              <Check className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>Vendido</span>
                            </>
                          )}
                        </button>

                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleDeleteSlot(slotId, order, Boolean(defaultSlide))}
                          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#FEE2E2] text-[#991B1B] border border-[#FCA5A5] text-xs font-semibold hover:bg-[#FECACA] disabled:opacity-60 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Excluir</span>
                        </button>
                      </>
                    )}

                    {cloudSlide && defaultSlide && (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleRestore(slotId)}
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#FFFDF9] text-[#3B4A38] border border-[#E2D9C8] text-xs font-semibold hover:bg-[#EAE2D3] disabled:opacity-60 cursor-pointer"
                      >
                        <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Restaurar Padrão</span>
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        <div className="mt-6 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2.5 rounded-xl bg-[#3B4A38] text-white text-sm font-semibold hover:bg-[#293527] transition-colors cursor-pointer"
          >
            Concluir
          </button>
        </div>
      </div>
    </div>
  );
};
