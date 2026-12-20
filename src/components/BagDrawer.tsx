import React, { useState } from 'react';
import { Gift, Image as ImageIcon, MessageCircle, Trash2, X } from 'lucide-react';
import { Peca, PecaPart, STORE_INFO } from '../types';
import { buildPecaShareUrl, buildWhatsAppLink, shareImagesWithText } from '../utils/media';

export interface ResolvedBagItem {
  peca: Peca;
  isSet: boolean;
  isFullSet: boolean;
  selectedParts: PecaPart[];
  displaySize: string;
  displayPrice: string;
  pieceCount: number;
}

interface BagDrawerProps {
  isOpen: boolean;
  items: ResolvedBagItem[];
  whatsappNumber?: string;
  storeName?: string;
  onClose: () => void;
  onRemoveItem: (pecaId: string) => void;
  onClearBag: () => void;
  onShareFeedback: (type: 'success' | 'error', text: string) => void;
}

export const BagDrawer: React.FC<BagDrawerProps> = ({
  isOpen,
  items,
  whatsappNumber = STORE_INFO.whatsappNumber,
  storeName,
  onClose,
  onRemoveItem,
  onClearBag,
  onShareFeedback,
}) => {
  const [isSharingPhotos, setIsSharingPhotos] = useState(false);

  if (!isOpen) return null;

  const totalPieces = items.reduce((acc, entry) => acc + entry.pieceCount, 0);
  const remainingForGift = Math.max(0, 4 - totalPieces);
  const giftEarned = totalPieces >= 4;

  const lines = items
    .map((entry, idx) => {
      const pieceUrl = buildPecaShareUrl(entry.peca.id);
      const itemDescTxt = entry.peca.desc?.trim()
        ? `\n   Descrição: ${entry.peca.desc.trim()}`
        : '';

      if (entry.isSet) {
        const partsDetail = entry.selectedParts
          .map((p) => {
            const sizeTxt = p.size?.trim() ? ` (Tam. ${p.size.trim()})` : '';
            const descTxt = p.desc?.trim() ? ` — ${p.desc.trim()}` : '';
            return `     • ${p.name}${sizeTxt} [${p.price}]${descTxt}`;
          })
          .join('\n');

        if (entry.isFullSet) {
          return `${idx + 1}. CONJUNTO COMPLETO: *${entry.peca.title}* (${entry.displaySize}) — ${entry.displayPrice}${itemDescTxt}\n${partsDetail}\n   Foto: ${pieceUrl}`;
        }
        return `${idx + 1}. PARTES DO CONJUNTO *${entry.peca.title}* (${entry.displayPrice}):${itemDescTxt}\n${partsDetail}\n   Foto: ${pieceUrl}`;
      }
      return `${idx + 1}. *${entry.peca.title}* (${entry.displaySize}) — ${entry.displayPrice}${itemDescTxt}\n   Foto: ${pieceUrl}`;
    })
    .join('\n');

  const brandLabel = (storeName || STORE_INFO.brandName).trim();
  const greeting = brandLabel.toLowerCase().includes('denise')
    ? 'Olá Denise!'
    : `Olá! Vim pela vitrine da *${brandLabel}*.`;

  const message = giftEarned
    ? `${greeting} Separei ${totalPieces} peças na vitrine (com direito ao Kit 4 Peças = Leve 1 de Brinde!):\n\n${lines}\n\nAinda estão disponíveis?`
    : `${greeting} Gostaria de reservar estas peças da vitrine:\n\n${lines}\n\nAinda estão disponíveis?`;

  const waLink = buildWhatsAppLink(whatsappNumber, message);

  const handleShareBagPhotos = async () => {
    if (isSharingPhotos || items.length === 0) return;
    setIsSharingPhotos(true);
    try {
      const imageEntries = items.map((entry) => ({
        title: entry.peca.title,
        imageSrc:
          entry.peca.media?.find((m) => m.type === 'image')?.src || STORE_INFO.defaultLogo,
      }));
      const result = await shareImagesWithText(imageEntries, message);
      if (result === 'downloaded') {
        onShareFeedback(
          'success',
          'Foto salva no aparelho! Agora toque em Enviar Pedido no WhatsApp e anexe as imagens.',
        );
      } else if (result === 'unsupported') {
        onShareFeedback('error', 'Não foi possível preparar as fotos da sacola.');
      }
    } finally {
      setIsSharingPhotos(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/50 backdrop-blur-[2px] flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-labelledby="bag-drawer-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md bg-linho-card h-full border-l border-[#E2D9C8] flex flex-col justify-between p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-4 pb-4 border-b border-[#E2D9C8]">
          <div>
            <h3 id="bag-drawer-title" className="font-serif text-2xl font-bold text-oliva-escuro">
              Minha Sacola
            </h3>
            <p className="text-xs text-[#666B62] tabular-nums">
              {totalPieces} {totalPieces === 1 ? 'peça selecionada' : 'peças selecionadas'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar sacola"
            className="p-2 rounded-lg text-[#666B62] hover:text-oliva-escuro hover:bg-linho cursor-pointer"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        {/* Promo progress */}
        <div className="my-4 p-3.5 rounded-xl bg-[#FBF5F6] border border-[#F4D0D6] flex items-start gap-2.5 text-xs text-oliva-escuro">
          <Gift className="w-4 h-4 text-oliva shrink-0 mt-0.5" aria-hidden="true" />
          <div>
            {giftEarned ? (
              <p className="font-semibold text-oliva">
                Você completou {totalPieces} peças e garantiu 1 peça de brinde do Kit 4+1!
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
            items.map((entry) => {
              const thumb =
                entry.peca.media?.find((m) => m.type === 'image')?.src || STORE_INFO.defaultLogo;
              return (
                <div
                  key={entry.peca.id}
                  className="flex items-start gap-3 p-2.5 rounded-xl bg-linho border border-[#E2D9C8]"
                >
                  <img
                    src={thumb}
                    alt={entry.peca.title}
                    referrerPolicy="no-referrer"
                    className="w-14 h-16 rounded-lg object-cover bg-[#EAE2D3] shrink-0"
                  />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-oliva-escuro truncate">
                      {entry.peca.title}
                    </p>
                    <p className="text-xs text-[#666B62]">
                      {entry.displaySize} ·{' '}
                      <span className="font-semibold text-oliva tabular-nums">
                        {entry.displayPrice}
                      </span>
                    </p>
                    {entry.isSet && (
                      <p className="text-[11px] text-oliva mt-1 leading-snug">
                        {entry.isFullSet ? (
                          <span className="font-semibold">
                            Conjunto completo ({entry.selectedParts.length} partes)
                          </span>
                        ) : (
                          <span>
                            Partes:{' '}
                            {entry.selectedParts.map((p) => `${p.name} (${p.price})`).join(', ')}
                          </span>
                        )}
                      </p>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => onRemoveItem(entry.peca.id)}
                    aria-label={`Remover ${entry.peca.title}`}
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
          <div className="pt-4 border-t border-[#E2D9C8] space-y-2">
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
              disabled={isSharingPhotos}
              onClick={handleShareBagPhotos}
              className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl border border-[#E2D9C8] bg-linho text-oliva-escuro text-xs font-semibold hover:bg-[#EAE2D3] transition-colors cursor-pointer disabled:opacity-60"
            >
              <ImageIcon className="w-4 h-4 text-oliva" aria-hidden="true" />
              <span>
                {isSharingPhotos
                  ? 'Preparando imagens...'
                  : 'Enviar Fotos das Peças (Celular)'}
              </span>
            </button>
            <button
              type="button"
              onClick={onClearBag}
              className="w-full py-2 text-xs font-medium text-[#666B62] hover:text-oliva-escuro cursor-pointer"
            >
              Limpar Sacola
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
