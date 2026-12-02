import React, { useEffect, useState } from 'react';
import { ImagePlus, Link as LinkIcon, Tag, Trash2, Video, X } from 'lucide-react';
import {
  CATEGORY_LABELS,
  MediaItem,
  Peca,
  PecaCategory,
  SCHEMA_LIMITS,
} from '../types';
import {
  compressImageToDataUrl,
  isValidMediaUrl,
  readSmallVideoAsDataUrl,
} from '../utils/media';

interface PecaFormModalProps {
  isOpen: boolean;
  editingItem: Peca | null;
  defaultCategory?: PecaCategory;
  defaultBadgeText?: string;
  onClose: () => void;
  onSave: (payload: {
    title: string;
    size: string;
    price: string;
    category: PecaCategory;
    desc: string;
    badgeText: string;
    media: MediaItem[];
  }) => Promise<void>;
}

export const PecaFormModal: React.FC<PecaFormModalProps> = ({
  isOpen,
  editingItem,
  defaultCategory = 'vestidos',
  defaultBadgeText = '',
  onClose,
  onSave,
}) => {
  const [title, setTitle] = useState('');
  const [size, setSize] = useState('');
  const [price, setPrice] = useState('R$ 10,00');
  const [category, setCategory] = useState<PecaCategory>(defaultCategory);
  const [desc, setDesc] = useState('');
  const [badgeText, setBadgeText] = useState('');
  const [media, setMedia] = useState<MediaItem[]>([]);
  const [videoUrlInput, setVideoUrlInput] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isProcessingMedia, setIsProcessingMedia] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    if (editingItem) {
      setTitle(editingItem.title);
      setSize(editingItem.size);
      setPrice(editingItem.price);
      setCategory(editingItem.category);
      setDesc(editingItem.desc || '');
      setBadgeText(editingItem.badgeText || '');
      setMedia(editingItem.media || []);
    } else {
      setTitle('');
      setSize('');
      setPrice(defaultCategory === 'achadinhos' ? 'R$ 50,00' : 'R$ 10,00');
      setCategory(defaultCategory);
      setDesc('');
      setBadgeText(defaultBadgeText);
      setMedia([]);
    }
    setVideoUrlInput('');
    setErrorMsg(null);
  }, [isOpen, editingItem, defaultCategory, defaultBadgeText]);

  if (!isOpen) return null;

  const handlePhotoSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    e.target.value = '';
    if (files.length === 0) return;

    const remainingSlots = SCHEMA_LIMITS.MEDIA_MAX_ITEMS - media.length;
    if (remainingSlots <= 0) {
      setErrorMsg(`Máximo de ${SCHEMA_LIMITS.MEDIA_MAX_ITEMS} mídias por peça atingido.`);
      return;
    }

    setErrorMsg(null);
    setIsProcessingMedia(true);
    try {
      const selected = files.slice(0, remainingSlots);
      const compressed: MediaItem[] = [];
      for (const file of selected) {
        const dataUrl = await compressImageToDataUrl(file, 840, 0.74, 82000);
        compressed.push({ type: 'image', src: dataUrl });
      }
      setMedia((prev) => [...prev, ...compressed].slice(0, SCHEMA_LIMITS.MEDIA_MAX_ITEMS));
      if (files.length > remainingSlots) {
        setErrorMsg(
          `Apenas ${remainingSlots} foto(s) adicionada(s) para respeitar o limite de ${SCHEMA_LIMITS.MEDIA_MAX_ITEMS} fotos.`,
        );
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Erro ao processar fotos.');
    } finally {
      setIsProcessingMedia(false);
    }
  };

  const handleVideoFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    if (media.length >= SCHEMA_LIMITS.MEDIA_MAX_ITEMS) {
      setErrorMsg(`Máximo de ${SCHEMA_LIMITS.MEDIA_MAX_ITEMS} mídias por peça atingido.`);
      return;
    }

    setErrorMsg(null);
    setIsProcessingMedia(true);
    try {
      const dataUrl = await readSmallVideoAsDataUrl(file);
      setMedia((prev) => [...prev, { type: 'video', src: dataUrl }]);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Erro ao processar vídeo.');
    } finally {
      setIsProcessingMedia(false);
    }
  };

  const handleAddVideoUrl = () => {
    const trimmed = videoUrlInput.trim();
    if (!trimmed) return;
    if (!isValidMediaUrl(trimmed)) {
      setErrorMsg('Informe um link de vídeo válido iniciando com https://');
      return;
    }
    if (media.length >= SCHEMA_LIMITS.MEDIA_MAX_ITEMS) {
      setErrorMsg(`Máximo de ${SCHEMA_LIMITS.MEDIA_MAX_ITEMS} mídias por peça atingido.`);
      return;
    }
    setErrorMsg(null);
    setMedia((prev) => [...prev, { type: 'video', src: trimmed }]);
    setVideoUrlInput('');
  };

  const handleRemoveMedia = (index: number) => {
    setMedia((prev) => prev.filter((_, idx) => idx !== index));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTitle = title.trim().slice(0, SCHEMA_LIMITS.TITLE_MAX);
    const cleanSize = (size.trim() || 'Tamanho Único').slice(0, SCHEMA_LIMITS.SIZE_MAX);
    const cleanPrice = (price.trim() || 'R$ 10,00').slice(0, SCHEMA_LIMITS.PRICE_MAX);
    const cleanDesc = desc.trim().slice(0, SCHEMA_LIMITS.DESC_MAX);
    const cleanBadge = badgeText.trim().slice(0, SCHEMA_LIMITS.BADGE_MAX);

    if (!cleanTitle) {
      setErrorMsg('Informe o nome da peça.');
      return;
    }
    if (media.length === 0) {
      setErrorMsg('Selecione pelo menos uma foto da peça para ficar na capa.');
      return;
    }

    const totalSize = JSON.stringify(media).length;
    if (totalSize > 940000) {
      setErrorMsg(
        'As imagens juntas ficaram muito grandes para um único anúncio. Remova uma foto e tente novamente.',
      );
      return;
    }

    setErrorMsg(null);
    setIsSaving(true);
    try {
      await onSave({
        title: cleanTitle,
        size: cleanSize,
        price: cleanPrice,
        category,
        desc: cleanDesc,
        badgeText: cleanBadge,
        media,
      });
      onClose();
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Erro ao salvar peça na nuvem. Verifique sua conexão e permissão de administradora.',
      );
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/55 backdrop-blur-[2px] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="peca-modal-title"
    >
      <div className="bg-[#FFFDF9] border border-[#E2D9C8] rounded-2xl max-w-lg w-full max-h-[90vh] overflow-y-auto p-6">
        <div className="flex items-center justify-between gap-4 mb-5">
          <h3 id="peca-modal-title" className="font-serif text-2xl font-bold text-[#3B4A38]">
            {editingItem ? 'Editar Peça da Vitrine' : 'Cadastrar Nova Peça'}
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar janela"
            className="p-2 rounded-lg text-[#666B62] hover:text-[#293527] hover:bg-[#F7F3EB] cursor-pointer"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="peca-title" className="block text-xs font-semibold text-[#293527] mb-1.5">
              Nome da Peça *
            </label>
            <input
              id="peca-title"
              type="text"
              maxLength={SCHEMA_LIMITS.TITLE_MAX}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Ex: Bolsa La Spezia em Couro ou Vestido Midi"
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#E2D9C8] bg-white text-sm text-[#2D312B] focus:outline-none focus:border-[#3B4A38]"
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="peca-size" className="block text-xs font-semibold text-[#293527] mb-1.5">
                Tamanho
              </label>
              <input
                id="peca-size"
                type="text"
                maxLength={SCHEMA_LIMITS.SIZE_MAX}
                value={size}
                onChange={(e) => setSize(e.target.value)}
                placeholder="Ex: Tam. M ou Único"
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#E2D9C8] bg-white text-sm text-[#2D312B] focus:outline-none focus:border-[#3B4A38]"
              />
            </div>

            <div>
              <label htmlFor="peca-price" className="block text-xs font-semibold text-[#293527] mb-1.5">
                Preço
              </label>
              <input
                id="peca-price"
                type="text"
                maxLength={SCHEMA_LIMITS.PRICE_MAX}
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#E2D9C8] bg-white text-sm text-[#2D312B] tabular-nums focus:outline-none focus:border-[#3B4A38]"
              />
            </div>
          </div>

          <div>
            <label htmlFor="peca-category" className="block text-xs font-semibold text-[#293527] mb-1.5">
              Categoria
            </label>
            <select
              id="peca-category"
              value={category}
              onChange={(e) => setCategory(e.target.value as PecaCategory)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#E2D9C8] bg-white text-sm text-[#2D312B] focus:outline-none focus:border-[#3B4A38]"
            >
              {SCHEMA_LIMITS.ALLOWED_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {CATEGORY_LABELS[cat]}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="peca-badge" className="block text-xs font-semibold text-[#293527] mb-1.5">
              Escrever na imagem do produto (opcional)
            </label>
            <div className="flex gap-2">
              <input
                id="peca-badge"
                type="text"
                maxLength={SCHEMA_LIMITS.BADGE_MAX}
                value={badgeText}
                onChange={(e) => setBadgeText(e.target.value)}
                placeholder="Ex: Achadinho Raro"
                className="flex-1 px-3.5 py-2.5 rounded-xl border border-[#E2D9C8] bg-white text-sm text-[#2D312B] focus:outline-none focus:border-[#3B4A38]"
              />
              <button
                type="button"
                onClick={() =>
                  setBadgeText((prev) => (prev === 'Achadinho Raro' ? '' : 'Achadinho Raro'))
                }
                className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-semibold whitespace-nowrap cursor-pointer transition-colors ${
                  badgeText === 'Achadinho Raro'
                    ? 'bg-[#3B4A38] border-[#3B4A38] text-white'
                    : 'bg-[#F7F3EB] border-[#C5A059] text-[#3B4A38] hover:bg-[#EAE2D3]'
                }`}
              >
                <Tag className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Achadinho Raro</span>
              </button>
            </div>
          </div>

          <div>
            <label htmlFor="peca-desc" className="block text-xs font-semibold text-[#293527] mb-1.5">
              Descrição curta (opcional)
            </label>
            <textarea
              id="peca-desc"
              rows={2}
              maxLength={SCHEMA_LIMITS.DESC_MAX}
              value={desc}
              onChange={(e) => setDesc(e.target.value)}
              placeholder="Ex: Couro legítimo, estado impecável, comparativo de preço"
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#E2D9C8] bg-white text-sm text-[#2D312B] focus:outline-none focus:border-[#3B4A38] resize-none"
            />
          </div>

          {/* Media Upload Area (up to 10 photos) */}
          <div className="space-y-3 pt-1">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[#293527]">
                Fotos e Vídeo ({media.length}/{SCHEMA_LIMITS.MEDIA_MAX_ITEMS}) *
              </span>
              {isProcessingMedia && (
                <span className="text-xs text-[#3B4A38] font-medium">Otimizando mídia...</span>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <label className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-dashed border-[#3B4A38] bg-[#F7F3EB] text-[#3B4A38] text-xs font-semibold hover:bg-[#EAE2D3] transition-colors cursor-pointer">
                <ImagePlus className="w-4 h-4" aria-hidden="true" />
                <span>Selecionar até 10 Fotos</span>
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={handlePhotoSelect}
                  disabled={isProcessingMedia}
                  hidden
                />
              </label>

              <label className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-[#E2D9C8] bg-white text-[#293527] text-xs font-semibold hover:bg-[#F7F3EB] transition-colors cursor-pointer">
                <Video className="w-4 h-4" aria-hidden="true" />
                <span>Vídeo Curto (até 250 KB)</span>
                <input
                  type="file"
                  accept="video/*"
                  onChange={handleVideoFileSelect}
                  disabled={isProcessingMedia}
                  hidden
                />
              </label>
            </div>

            <div className="flex gap-2">
              <div className="relative flex-1">
                <LinkIcon
                  className="w-3.5 h-3.5 text-[#666B62] absolute left-3 top-1/2 -translate-y-1/2"
                  aria-hidden="true"
                />
                <input
                  type="url"
                  value={videoUrlInput}
                  onChange={(e) => setVideoUrlInput(e.target.value)}
                  placeholder="Ou cole o link do vídeo (https://...)"
                  className="w-full pl-8 pr-3 py-2 rounded-xl border border-[#E2D9C8] bg-white text-xs text-[#2D312B] focus:outline-none focus:border-[#3B4A38]"
                />
              </div>
              <button
                type="button"
                onClick={handleAddVideoUrl}
                className="px-3.5 py-2 rounded-xl bg-[#EAE2D3] text-[#293527] text-xs font-semibold hover:bg-[#E2D9C8] transition-colors cursor-pointer whitespace-nowrap"
              >
                Anexar Link
              </button>
            </div>

            {media.length > 0 && (
              <div className="grid grid-cols-5 gap-2 pt-1">
                {media.map((m, idx) => (
                  <div
                    key={`${m.type}-${idx}`}
                    className="relative aspect-[3/4] rounded-xl overflow-hidden bg-[#EAE2D3] border border-[#E2D9C8]"
                  >
                    {m.type === 'video' ? (
                      <div className="w-full h-full flex flex-col items-center justify-center text-[#3B4A38] p-1 text-center">
                        <Video className="w-5 h-5 mb-1" aria-hidden="true" />
                        <span className="text-[10px] font-semibold">Vídeo</span>
                      </div>
                    ) : (
                      <img
                        src={m.src}
                        alt={`Prévia ${idx + 1}`}
                        className="w-full h-full object-cover"
                      />
                    )}
                    <button
                      type="button"
                      onClick={() => handleRemoveMedia(idx)}
                      aria-label={`Remover mídia ${idx + 1}`}
                      className="absolute top-1 right-1 w-6 h-6 rounded-full bg-black/70 text-white flex items-center justify-center hover:bg-[#991B1B] cursor-pointer"
                    >
                      <Trash2 className="w-3 h-3" aria-hidden="true" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {errorMsg && (
            <div
              role="alert"
              className="p-3 rounded-xl bg-[#FEE2E2] border border-[#FCA5A5] text-[#991B1B] text-xs font-medium"
            >
              {errorMsg}
            </div>
          )}

          <div className="flex items-center gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl bg-[#EAE2D3] text-[#2D312B] text-sm font-semibold hover:bg-[#E2D9C8] transition-colors cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={isSaving || isProcessingMedia}
              className="flex-1 px-4 py-2.5 rounded-xl bg-[#3B4A38] text-white text-sm font-semibold hover:bg-[#293527] transition-colors disabled:opacity-60 cursor-pointer"
            >
              {isSaving
                ? 'Publicando na vitrine...'
                : editingItem
                  ? 'Salvar Alterações'
                  : 'Publicar Agora'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
