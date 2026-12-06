import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  ImagePlus,
  Layers,
  Link as LinkIcon,
  Plus,
  RotateCcw,
  Tag,
  Trash2,
  Video,
  X,
} from 'lucide-react';
import {
  CATEGORY_LABELS,
  MediaItem,
  PART_PRESET_SUGGESTIONS,
  Peca,
  PecaCategory,
  PecaPart,
  SCHEMA_LIMITS,
} from '../types';
import {
  compressImageToDataUrl,
  compressVideoToDataUrl,
  isValidMediaUrl,
  parseVideoSource,
  sumPartsPrice,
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
    parts: PecaPart[];
    sold: boolean;
  }) => Promise<void>;
}

const createPartId = (index: number) =>
  `parte_${Date.now()}_${index}_${Math.random().toString(36).slice(2, 6)}`;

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
  const [isSetMode, setIsSetMode] = useState(false);
  const [parts, setParts] = useState<PecaPart[]>([]);
  const [videoUrlInput, setVideoUrlInput] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [videoNote, setVideoNote] = useState<string | null>(null);
  const [videoProgress, setVideoProgress] = useState<number | null>(null);
  const [isProcessingMedia, setIsProcessingMedia] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    if (editingItem) {
      const existingParts = Array.isArray(editingItem.parts) ? editingItem.parts : [];
      setTitle(editingItem.title);
      setSize(editingItem.size);
      setPrice(editingItem.price);
      setCategory(editingItem.category);
      setDesc(editingItem.desc || '');
      setBadgeText(editingItem.badgeText || '');
      setMedia(editingItem.media || []);
      setIsSetMode(existingParts.length > 0);
      setParts(existingParts.map((p) => ({ ...p })));
    } else {
      setTitle('');
      setSize('');
      setPrice(defaultCategory === 'achadinhos' ? 'R$ 50,00' : 'R$ 10,00');
      setCategory(defaultCategory);
      setDesc('');
      setBadgeText(defaultBadgeText);
      setMedia([]);
      setIsSetMode(false);
      setParts([]);
    }
    setVideoUrlInput('');
    setErrorMsg(null);
    setVideoNote(null);
    setVideoProgress(null);
  }, [isOpen, editingItem, defaultCategory, defaultBadgeText]);

  const partsTotalPrice = useMemo(() => sumPartsPrice(parts), [parts]);
  const estimatedCapacityPct = useMemo(() => {
    if (media.length === 0) return 0;
    const bytes = JSON.stringify({ media, parts }).length;
    return Math.min(100, Math.round((bytes / 940000) * 100));
  }, [media, parts]);

  if (!isOpen) return null;

  const handleEnableSetMode = () => {
    setIsSetMode(true);
    setParts((prev) => {
      if (prev.length > 0) return prev;
      return [
        {
          id: createPartId(0),
          name: 'Parte de cima',
          size: '',
          desc: '',
          price: 'R$ 15,00',
          sold: false,
        },
        {
          id: createPartId(1),
          name: 'Parte de baixo',
          size: '',
          desc: '',
          price: 'R$ 15,00',
          sold: false,
        },
      ];
    });
    if (category === 'vestidos') {
      setCategory('blusas');
    }
  };

  const handleAddPart = (presetName = '') => {
    if (parts.length >= SCHEMA_LIMITS.PARTS_MAX_ITEMS) {
      setErrorMsg(`Máximo de ${SCHEMA_LIMITS.PARTS_MAX_ITEMS} partes por conjunto.`);
      return;
    }
    setErrorMsg(null);
    setParts((prev) => [
      ...prev,
      {
        id: createPartId(prev.length),
        name: presetName,
        size: '',
        desc: '',
        price: 'R$ 10,00',
        sold: false,
      },
    ]);
  };

  const handleUpdatePart = (index: number, patch: Partial<PecaPart>) => {
    setParts((prev) => prev.map((p, idx) => (idx === index ? { ...p, ...patch } : p)));
  };

  const handleRemovePart = (index: number) => {
    setParts((prev) => prev.filter((_, idx) => idx !== index));
  };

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
    setVideoNote(null);
    setVideoProgress(2);
    setIsProcessingMedia(true);
    try {
      const result = await compressVideoToDataUrl(file, (pct) => setVideoProgress(pct));
      setMedia((prev) => [...prev, { type: 'video', src: result.dataUrl }]);
      if (result.trimmed) {
        setVideoNote(
          `Vídeo otimizado com os ${Math.round(result.usedDurationSec)}s iniciais para abrir rápido no celular de todas as clientes.`,
        );
      } else {
        setVideoNote('Vídeo otimizado e pronto! Agora toque em Publicar.');
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Erro ao processar vídeo.');
    } finally {
      setIsProcessingMedia(false);
      setVideoProgress(null);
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
      setErrorMsg('Informe o nome da peça ou conjunto.');
      return;
    }
    if (media.length === 0) {
      setErrorMsg('Adicione pelo menos 1 foto ou vídeo para publicar na vitrine.');
      return;
    }

    let finalParts: PecaPart[] = [];
    if (isSetMode) {
      finalParts = parts
        .map((p, idx) => ({
          id: /^[a-zA-Z0-9_-]+$/.test(p.id) ? p.id.slice(0, 64) : createPartId(idx),
          name: p.name.trim().slice(0, SCHEMA_LIMITS.PART_NAME_MAX),
          size: (p.size || '').trim().slice(0, SCHEMA_LIMITS.PART_SIZE_MAX),
          desc: (p.desc || '').trim().slice(0, SCHEMA_LIMITS.PART_DESC_MAX),
          price: (p.price.trim() || 'R$ 10,00').slice(0, SCHEMA_LIMITS.PART_PRICE_MAX),
          sold: Boolean(p.sold),
        }))
        .filter((p) => p.name.length > 0);

      if (finalParts.length < 2) {
        setErrorMsg(
          'No modo Conjunto, preencha o nome de pelo menos 2 partes (ou mude para Peça Única).',
        );
        return;
      }
    }

    const totalSize = JSON.stringify({ media, parts: finalParts }).length;
    if (totalSize > 940000) {
      setErrorMsg(
        'As fotos e o vídeo juntos ultrapassaram o espaço deste anúncio. Remova 1 ou 2 fotos (ou use um link de vídeo) para publicar.',
      );
      return;
    }

    const nextSold =
      finalParts.length > 0 ? finalParts.every((p) => p.sold) : editingItem ? editingItem.sold : false;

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
        parts: finalParts,
        sold: nextSold,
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
      <div className="bg-[#FFFDF9] border border-[#E2D9C8] rounded-2xl max-w-xl w-full max-h-[90vh] overflow-y-auto p-5 sm:p-6">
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
          {/* Tipo de Anúncio: Peça Única vs Conjunto */}
          <div className="bg-[#F7F3EB] border border-[#E2D9C8] rounded-xl p-3">
            <p className="text-xs font-semibold text-[#293527] mb-2 flex items-center gap-1.5">
              <Layers className="w-3.5 h-3.5 text-[#3B4A38]" aria-hidden="true" />
              <span>Tipo de Anúncio</span>
            </p>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setIsSetMode(false)}
                className={`py-2 px-3 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                  !isSetMode
                    ? 'bg-[#3B4A38] border-[#3B4A38] text-white'
                    : 'bg-white border-[#E2D9C8] text-[#293527] hover:bg-[#EAE2D3]'
                }`}
              >
                Peça Única
              </button>
              <button
                type="button"
                onClick={handleEnableSetMode}
                className={`py-2 px-3 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                  isSetMode
                    ? 'bg-[#3B4A38] border-[#3B4A38] text-white'
                    : 'bg-white border-[#E2D9C8] text-[#293527] hover:bg-[#EAE2D3]'
                }`}
              >
                Conjunto (2, 3+ partes)
              </button>
            </div>
          </div>

          <div>
            <label htmlFor="peca-title" className="block text-xs font-semibold text-[#293527] mb-1.5">
              {isSetMode ? 'Nome do Conjunto / Look Completo *' : 'Nome da Peça *'}
            </label>
            <input
              id="peca-title"
              type="text"
              maxLength={SCHEMA_LIMITS.TITLE_MAX}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={
                isSetMode
                  ? 'Ex: Look Verão (Blusa + Saia + Sandália + Bolsa)'
                  : 'Ex: Bolsa La Spezia em Couro ou Vestido Midi'
              }
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#E2D9C8] bg-white text-sm text-[#2D312B] focus:outline-none focus:border-[#3B4A38]"
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="peca-size" className="block text-xs font-semibold text-[#293527] mb-1.5">
                {isSetMode ? 'Tamanhos (Resumo)' : 'Tamanho'}
              </label>
              <input
                id="peca-size"
                type="text"
                maxLength={SCHEMA_LIMITS.SIZE_MAX}
                value={size}
                onChange={(e) => setSize(e.target.value)}
                placeholder={isSetMode ? 'Ex: Roupas M · Sapato 37' : 'Ex: Tam. M ou Único'}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#E2D9C8] bg-white text-sm text-[#2D312B] focus:outline-none focus:border-[#3B4A38]"
              />
            </div>

            <div>
              <label htmlFor="peca-price" className="block text-xs font-semibold text-[#293527] mb-1.5">
                {isSetMode ? 'Preço Conjunto Completo' : 'Preço'}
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

          {/* Partes do Conjunto */}
          {isSetMode && (
            <div className="bg-[#F7F3EB] border border-[#C5A059] rounded-xl p-3.5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-xs font-bold text-[#293527]">
                    Partes do Conjunto ({parts.length}/{SCHEMA_LIMITS.PARTS_MAX_ITEMS})
                  </p>
                  <p className="text-[11px] text-[#666B62]">
                    A cliente pode comprar o conjunto todo ou escolher só as partes que quiser.
                  </p>
                </div>
                {partsTotalPrice && (
                  <button
                    type="button"
                    onClick={() => setPrice(partsTotalPrice)}
                    className="text-[11px] font-semibold text-[#3B4A38] underline hover:text-[#293527] cursor-pointer"
                  >
                    Usar soma ({partsTotalPrice}) no preço total
                  </button>
                )}
              </div>

              {/* Quick preset buttons */}
              <div className="flex flex-wrap gap-1.5">
                {PART_PRESET_SUGGESTIONS.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => handleAddPart(preset)}
                    disabled={parts.length >= SCHEMA_LIMITS.PARTS_MAX_ITEMS}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-[#E2D9C8] text-[11px] font-semibold text-[#3B4A38] hover:bg-[#EAE2D3] disabled:opacity-50 cursor-pointer"
                  >
                    <Plus className="w-3 h-3" aria-hidden="true" />
                    <span>{preset}</span>
                  </button>
                ))}
              </div>

              {/* Editable parts list */}
              <div className="space-y-2.5">
                {parts.map((part, idx) => (
                  <div
                    key={part.id}
                    className={`rounded-xl border p-2.5 space-y-2 ${
                      part.sold
                        ? 'bg-[#FEE2E2]/45 border-[#FCA5A5]'
                        : 'bg-white border-[#E2D9C8]'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        maxLength={SCHEMA_LIMITS.PART_NAME_MAX}
                        value={part.name}
                        onChange={(e) => handleUpdatePart(idx, { name: e.target.value })}
                        placeholder={`Parte ${idx + 1} (ex: Parte de cima, Sandália...)`}
                        aria-label={`Nome da parte ${idx + 1}`}
                        className="flex-1 min-w-0 px-2.5 py-1.5 rounded-lg border border-[#E2D9C8] bg-white text-xs text-[#2D312B] focus:outline-none focus:border-[#3B4A38]"
                      />
                      <button
                        type="button"
                        onClick={() => handleUpdatePart(idx, { sold: !part.sold })}
                        className={`inline-flex items-center gap-1 px-2 py-1.5 rounded-lg text-[11px] font-semibold border cursor-pointer shrink-0 ${
                          part.sold
                            ? 'bg-[#991B1B] text-white border-[#991B1B]'
                            : 'bg-[#FEF3C7] text-[#92400E] border-[#F59E0B] hover:bg-[#FDE68A]'
                        }`}
                        title={part.sold ? 'Reativar esta parte' : 'Marcar só esta parte como vendida'}
                      >
                        {part.sold ? (
                          <>
                            <RotateCcw className="w-3 h-3" aria-hidden="true" />
                            <span>Vendido</span>
                          </>
                        ) : (
                          <>
                            <Check className="w-3 h-3" aria-hidden="true" />
                            <span>Disponível</span>
                          </>
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleRemovePart(idx)}
                        aria-label={`Remover parte ${idx + 1}`}
                        className="p-1.5 rounded-lg text-[#991B1B] hover:bg-[#FEE2E2] cursor-pointer shrink-0"
                      >
                        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <input
                        type="text"
                        maxLength={SCHEMA_LIMITS.PART_SIZE_MAX}
                        value={part.size || ''}
                        onChange={(e) => handleUpdatePart(idx, { size: e.target.value })}
                        placeholder="Tam. (ex: M, 37, Único)"
                        aria-label={`Tamanho da parte ${idx + 1}`}
                        className="px-2.5 py-1.5 rounded-lg border border-[#E2D9C8] bg-white text-xs text-[#2D312B] focus:outline-none focus:border-[#3B4A38]"
                      />
                      <input
                        type="text"
                        maxLength={SCHEMA_LIMITS.PART_PRICE_MAX}
                        value={part.price}
                        onChange={(e) => handleUpdatePart(idx, { price: e.target.value })}
                        placeholder="Preço (ex: R$ 20,00)"
                        aria-label={`Preço da parte ${idx + 1}`}
                        className="px-2.5 py-1.5 rounded-lg border border-[#E2D9C8] bg-white text-xs text-[#2D312B] tabular-nums focus:outline-none focus:border-[#3B4A38]"
                      />
                    </div>

                    <input
                      type="text"
                      maxLength={SCHEMA_LIMITS.PART_DESC_MAX}
                      value={part.desc || ''}
                      onChange={(e) => handleUpdatePart(idx, { desc: e.target.value })}
                      placeholder="Descrição desta parte (cor, tecido, detalhe — opcional)"
                      aria-label={`Descrição da parte ${idx + 1}`}
                      className="w-full px-2.5 py-1.5 rounded-lg border border-[#E2D9C8] bg-white text-xs text-[#2D312B] focus:outline-none focus:border-[#3B4A38]"
                    />
                  </div>
                ))}
              </div>

              <button
                type="button"
                onClick={() => handleAddPart('')}
                disabled={parts.length >= SCHEMA_LIMITS.PARTS_MAX_ITEMS}
                className="w-full inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg border border-dashed border-[#3B4A38] bg-white text-xs font-semibold text-[#3B4A38] hover:bg-[#EAE2D3] disabled:opacity-50 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Adicionar Outra Parte</span>
              </button>
            </div>
          )}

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
                placeholder={isSetMode ? 'Ex: Conjunto Completo ou Peças Avulsas' : 'Ex: Achadinho Raro'}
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
              placeholder={
                isSetMode
                  ? 'Ex: Pode levar o look completo ou escolher as partes separadas.'
                  : 'Ex: Couro legítimo, estado impecável, comparativo de preço'
              }
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#E2D9C8] bg-white text-sm text-[#2D312B] focus:outline-none focus:border-[#3B4A38] resize-none"
            />
          </div>

          {/* Media Upload Area (up to 10 photos/videos) */}
          <div className="space-y-3 pt-1">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold text-[#293527]">
                Fotos e Vídeo ({media.length}/{SCHEMA_LIMITS.MEDIA_MAX_ITEMS}) *
              </span>
              {isProcessingMedia ? (
                <span className="text-xs text-[#3B4A38] font-semibold">
                  {videoProgress !== null
                    ? `Otimizando vídeo... ${videoProgress}%`
                    : 'Otimizando fotos...'}
                </span>
              ) : media.length > 0 ? (
                <span
                  className={`text-[11px] font-semibold tabular-nums ${
                    estimatedCapacityPct >= 90 ? 'text-[#991B1B]' : 'text-[#666B62]'
                  }`}
                >
                  Espaço usado: {estimatedCapacityPct}%
                </span>
              ) : null}
            </div>

            {videoProgress !== null && (
              <div className="w-full h-2 rounded-full bg-[#EAE2D3] overflow-hidden">
                <div
                  className="h-full bg-[#3B4A38] transition-all duration-200"
                  style={{ width: `${videoProgress}%` }}
                />
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <label className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-dashed border-[#3B4A38] bg-[#F7F3EB] text-[#3B4A38] text-xs font-semibold hover:bg-[#EAE2D3] transition-colors cursor-pointer">
                <ImagePlus className="w-4 h-4 shrink-0" aria-hidden="true" />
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

              <label className="flex flex-col items-center justify-center gap-0.5 px-4 py-2 rounded-xl border border-[#3B4A38]/40 bg-white text-[#293527] text-xs font-semibold hover:bg-[#F7F3EB] transition-colors cursor-pointer">
                <span className="inline-flex items-center gap-1.5">
                  <Video className="w-4 h-4 text-[#3B4A38] shrink-0" aria-hidden="true" />
                  <span>Subir Vídeo do Celular</span>
                </span>
                <span className="text-[10px] font-normal text-[#666B62]">
                  Compactação automática (até 8s)
                </span>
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
                  placeholder="Ou cole link (YouTube, Reels, Google Drive...)"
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

            <p className="text-[11px] text-[#666B62] leading-relaxed">
              Dica: ao enviar vídeo direto do celular, ele é reduzido automaticamente (8s iniciais) para não pesar na vitrine — prefira deixar 1 foto na capa e até 4 ou 5 fotos junto. Para vídeos longos, cole um link do YouTube, Reels ou Google Drive.
            </p>

            {videoNote && (
              <div className="p-2.5 rounded-xl bg-[#DCFCE7] border border-[#22C55E] text-[#166534] text-xs font-medium">
                {videoNote}
              </div>
            )}

            {media.length > 0 && (
              <div className="grid grid-cols-5 gap-2 pt-1">
                {media.map((m, idx) => {
                  const parsedVid = m.type === 'video' ? parseVideoSource(m.src) : null;
                  return (
                    <div
                      key={`${m.type}-${idx}`}
                      className="relative aspect-[3/4] rounded-xl overflow-hidden bg-[#EAE2D3] border border-[#E2D9C8]"
                    >
                      {m.type === 'video' ? (
                        parsedVid?.kind === 'native' ? (
                          <div className="relative w-full h-full bg-black">
                            <video
                              src={parsedVid.src}
                              muted
                              playsInline
                              preload="metadata"
                              className="w-full h-full object-cover"
                            />
                            <span className="absolute bottom-1 left-1 px-1.5 py-0.5 rounded bg-black/75 text-white text-[9px] font-bold">
                              Vídeo
                            </span>
                          </div>
                        ) : (
                          <div className="w-full h-full flex flex-col items-center justify-center bg-[#293527] text-white p-1 text-center">
                            <Video className="w-4 h-4 mb-1 text-[#C5A059]" aria-hidden="true" />
                            <span className="text-[9px] font-semibold leading-tight">
                              {parsedVid?.provider || 'Vídeo'}
                            </span>
                          </div>
                        )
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
                  );
                })}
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
