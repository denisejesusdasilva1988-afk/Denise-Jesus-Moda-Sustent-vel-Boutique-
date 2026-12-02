import React from 'react';

interface ConfirmModalProps {
  isOpen: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  isSubmitting?: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}

export const ConfirmModal: React.FC<ConfirmModalProps> = ({
  isOpen,
  title,
  description,
  confirmLabel = 'Excluir',
  isSubmitting = false,
  onCancel,
  onConfirm,
}) => {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/55 backdrop-blur-[2px] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-modal-title"
    >
      <div className="bg-[#FFFDF9] border border-[#E2D9C8] rounded-2xl max-w-sm w-full p-6">
        <h3 id="confirm-modal-title" className="font-serif text-xl font-bold text-[#293527] mb-2">
          {title}
        </h3>
        <p className="text-sm text-[#666B62] mb-6 leading-relaxed">{description}</p>
        <div className="flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onCancel}
            disabled={isSubmitting}
            className="px-4 py-2 rounded-xl bg-[#EAE2D3] text-[#2D312B] text-sm font-semibold hover:bg-[#E2D9C8] transition-colors cursor-pointer"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={isSubmitting}
            className="px-4 py-2 rounded-xl bg-[#991B1B] text-white text-sm font-semibold hover:bg-[#7F1D1D] transition-colors disabled:opacity-60 cursor-pointer"
          >
            {isSubmitting ? 'Excluindo...' : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
};
