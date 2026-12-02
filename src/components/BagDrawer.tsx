import React from 'react';
import { Gift, MessageCircle, Trash2, X } from 'lucide-react';
import { Peca, STORE_INFO } from '../types';
import { buildWhatsAppLink } from '../utils/media';

interface BagDrawerProps {
  isOpen: boolean;
  items: Peca[];
  onClose: () => void;
  onRemoveItem: (id: string) => void;
  onClearBag: () => void;
}

export const BagDrawer: React.FC<BagDrawerProps> = ({
  isOpen,
  items,
  onClose,
  onRemoveItem,
  onClearBag,
}) => {
  if (!isOpen) return null;

  const remainingForGift = Math.max(0, 4 - items.length);
  const giftEarned = items.length >= 4;

  const lines = items
    .map((p, idx) => `${idx + 1}. ${p.title} (${p.size}) — ${p.price}`)
    .join('\n');

  const message = giftEarned
    ? `Olá Denise! Separei ${items.length} peças na vitrine (com direito ao Kit 4 Peças = Leve 1 de Brinde!):\n\n${lines}\n\nAinda estão disponíveis?`
    : `Olá Denise! Gostaria de reservar estas peças da vitrine:\n\n${lines}\n\nAinda estão disponíveis?`;

  const waLink = buildWhatsAppLink(STORE_INFO.whatsappNumber, message);

  return (
    <div
      className="fixed inset-0 z-50 bg-black/50 backdrop-blur-[2px] flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-labelledby="bag-drawer-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md bg-[#FFFDF9] h-full border-l border-[#E2D9C8] flex flex-col justify-between p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-4 pb-4 border-b border-[#E2D9C8]">
          <div>
            <h3 id="bag-drawer-title" className="font-serif text-2xl font-bold text-[#293527]">
              Minha Sacola
            </h3>
            <p className="text-xs text-[#666B62] tabular-nums">
              {items.length} {items.length === 1 ? 'peça selecionada' : 'peças selecionadas'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar sacola"
            className="p-2 rounded-lg text-[#666B62] hover:text-[#293527] hover:bg-[#F7F3EB] cursor-pointer"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        {/* Promo progress */}
        <div className="my-4 p-3.5 rounded-xl bg-[#FBF5F6] border border-[#F4D0D6] flex items-start gap-2.5 text-xs text-[#293527]">
          <Gift className="w-4 h-4 text-[#3B4A38] shrink-0 mt-0.5" aria-hidden="true" />
          <div>
            {giftEarned ? (
              <p className="font-semibold text-[#3B4A38]">
                Você completou 4 peças e garantiu 1 peça de brinde do Kit 4+1!
              </p>
            ) : (
              <p>
                Adicione mais <strong className="tabular-nums">{remainingForGift}</strong>{' '}
                {remainingForGift === 1 ? 'peça' : 'peças'} para ganhar{' '}
                <strong>1 peça de brinde</strong> no Kit 4 Peças!
              </p>
            )}
          </div>
        </div>

        {/* Items */}
        <div className="flex-1 overflow-y-auto space-y-3 pr-1">
          {items.length === 0 ? (
            <div className="text-center py-12 text-sm text-[#666B62]">
              Sua sacola está vazia. Escolha suas peças na vitrine para montar seu pedido.
            </div>
          ) : (
            items.map((item) => {
              const thumb = item.media?.find((m) => m.type === 'image')?.src || STORE_INFO.defaultLogo;
              return (
                <div
                  key={item.id}
                  className="flex items-center gap-3 p-2.5 rounded-xl bg-[#F7F3EB] border border-[#E2D9C8]"
                >
                  <img
                    src={thumb}
                    alt={item.title}
                    referrerPolicy="no-referrer"
                    className="w-14 h-16 rounded-lg object-cover bg-[#EAE2D3] shrink-0"
                  />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-[#293527] truncate">{item.title}</p>
                    <p className="text-xs text-[#666B62]">
                      {item.size} · <span className="font-semibold text-[#3B4A38] tabular-nums">{item.price}</span>
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onRemoveItem(item.id)}
                    aria-label={`Remover ${item.title}`}
                    className="p-2 rounded-lg text-[#991B1B] hover:bg-[#FEE2E2] cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>
              );
            })
          )}
        </div>

        {/* Footer CTA */}
        {items.length > 0 && (
          <div className="pt-4 border-t border-[#E2D9C8] space-y-2.5">
            <a
              href={waLink}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full inline-flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-[#25D366] text-white text-sm font-semibold hover:bg-[#1EBE5B] transition-colors"
            >
              <MessageCircle className="w-4 h-4" aria-hidden="true" />
              <span>Enviar Pedido no WhatsApp</span>
            </a>
            <button
              type="button"
              onClick={onClearBag}
              className="w-full py-2 text-xs font-medium text-[#666B62] hover:text-[#293527] cursor-pointer"
            >
              Limpar Sacola
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
