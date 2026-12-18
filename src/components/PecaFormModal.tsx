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
  formatSaveErrorMessage,
  normalizeVideoUrlInput,
  parseVideoSource,
  shrinkImageDataUrl,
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
    sku: string;
    brand: string;
    buyCost: string;
    media: MediaItem[];
    parts: PecaPart[];
    sold: boolean;
  }) => Promise<void>;
  onReauthGoogle?: () => Promise<boolean>;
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
  onReauthGoogle,
}) => {
  const [title, setTitle] = useState('');
  const [size, setSize] = useState('');
  const [price, setPrice] = useState('R$ 10,00');
  const [category, setCategory] = useState<PecaCategory>(defaultCategory);
  const [desc, setDesc] = useState('');
  const [badgeText, setBadgeText] = useState('');
  const [sku, setSku] = useState('');
  const [brand, setBrand] = useState('');
  const [buyCost, setBuyCost] = useState('');
  const [media, setMedia] = useState<MediaItem[]>([]);
  const [isSetMode, setIsSetMode] = useState(false);
  const [autoSyncSetPrice, setAutoSyncSetPrice] = useState(true);
  const [parts, setParts] = useState<PecaPart[]>([]);
  const [videoUrlInput, setVideoUrlInput] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [showConvertToSingleHint, setShowConvertToSingleHint] = useState(false);
  const [showReauthHint, setShowReauthHint] = useState(false);
  const [isReauthing, setIsReauthing] = useState(false);
  const [videoNote, setVideoNote] = useState<string | null>(null);
  const [videoProgress, setVideoProgress] = useState<number | null>(null);
  const [photoProgress, setPhotoProgress] = useState<{ current: number; total: number } | null>(
    null,
  );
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
      setSku(editingItem.sku || '');
      setBrand(editingItem.brand || '');
      setBuyCost(editingItem.buyCost || '');
      setMedia(editingItem.media || []);
      setIsSetMode(existingParts.length > 0);
      setParts(existingParts.map((p) => ({ ...p })));
      setAutoSyncSetPrice(false);
    } else {
      setTitle('');
      setSize('');
      setPrice(defaultCategory === 'achadinhos' ? 'R$ 50,00' : 'R$ 10,00');
      setCategory(defaultCategory);
      setDesc('');
      setBadgeText(defaultBadgeText);
      setSku('');
      setBrand('');
      setBuyCost('');
      setMedia([]);
      setIsSetMode(false);
      setParts([]);
      setAutoSyncSetPrice(true);
    }
    setVideoUrlInput('');
    setErrorMsg(null);
    setShowConvertToSingleHint(false);
    setShowReauthHint(false);
    setVideoNote(null);
    setVideoProgress(null);
  }, [isOpen, editingItem, defaultCategory, defaultBadgeText]);

  const partsTotalPrice = useMemo(() => sumPartsPrice(parts), [parts]);

  useEffect(() => {
    if (isSetMode && autoSyncSetPrice && partsTotalPrice) {
      setPrice(partsTotalPrice);
    }
  }, [isSetMode, autoSyncSetPrice, partsTotalPrice]);

  const estimatedCapacityPct = useMemo(() => {
    if (media.length === 0) return 0;
    const payloadStr = JSON.stringify({
      title,
      size,
      price,
      category,
      desc,
      badgeText,
      sku,
      brand,
      buyCost,
      media,
      parts,
    });
    const bytes = new Blob([payloadStr]).size;
    return Math.min(100, Math.round((bytes / 780000) * 100));
  }, [title, size, price, category, desc, badgeText, sku, brand, buyCost, media, parts]);

  if (!isOpen) return null;

  const handleEnableSetMode = () => {
    setIsSetMode(true);
    setShowConvertToSingleHint(false);
    setErrorMsg(null);
    if (!editingItem) {
      setAutoSyncSetPrice(true);
    }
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
    if (!editingItem && category === 'vestidos') {
      setCategory('blusas');
    }
  };

  const handleAddPart = (presetName = '') => {
    if (parts.length >= SCHEMA_LIMITS.PARTS_MAX_ITEMS) {
      setErrorMsg(`Máximo de ${SCHEMA_LIMITS.PARTS_MAX_ITEMS} partes por conjunto.`);
      return;
    }
    setErrorMsg(null);
    setShowConvertToSingleHint(false);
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
    const targetPart = parts[index];
    setParts((prev) => prev.map((p, idx) => (idx === index ? { ...p, ...patch } : p)));
    if (targetPart && typeof patch.name === 'string') {
      const nextLabel = patch.name.trim().slice(0, SCHEMA_LIMITS.MEDIA_LABEL_MAX);
      setMedia((prev) =>
        prev.map((m) => (m.partId === targetPart.id ? { ...m, label: nextLabel } : m)),
      );
    }
  };

  const handleRemovePart = (index: number) => {
    const removed = parts[index];
    setParts((prev) => prev.filter((_, idx) => idx !== index));
    if (removed) {
      setMedia((prev) =>
        prev.map((m) =>
          m.partId === removed.id ? { type: m.type, src: m.src } : m,
        ),
      );
    }
  };

  const handlePartPhotoSelect = async (
    part: PecaPart,
    e: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const inputEl = e.currentTarget;
    const files = Array.from(inputEl.files || []);
    if (files.length === 0) return;

    const remainingSlots = SCHEMA_LIMITS.MEDIA_MAX_ITEMS - media.length;
    if (remainingSlots <= 0) {
      inputEl.value = '';
      setErrorMsg(`Máximo de ${SCHEMA_LIMITS.MEDIA_MAX_ITEMS} mídias por peça atingido.`);
      return;
    }

    const hasInlineVideo = media.some((m) => m.type === 'video' && m.src.startsWith('data:video/'));
    const projectedCount = Math.min(SCHEMA_LIMITS.MEDIA_MAX_ITEMS, media.length + files.length);
    const photoTargetChars = hasInlineVideo
      ? 32000
      : projectedCount >= 11
        ? 36000
        : projectedCount >= 6
          ? 48000
          : 68000;
    const partLabel = (part.name.trim() || 'Peça do conjunto').slice(0, SCHEMA_LIMITS.MEDIA_LABEL_MAX);

    setErrorMsg(null);
    setIsProcessingMedia(true);
    try {
      const selected = files.slice(0, remainingSlots);
      setPhotoProgress({ current: 0, total: selected.length });
      const compressed: MediaItem[] = [];
      let failedCount = 0;
      for (let i = 0; i < selected.length; i++) {
        setPhotoProgress({ current: i + 1, total: selected.length });
        try {
          const dataUrl = await compressImageToDataUrl(selected[i], 820, 0.72, photoTargetChars);
          compressed.push({
            type: 'image',
            src: dataUrl,
            partId: part.id,
            label: partLabel,
          });
        } catch {
          failedCount += 1;
        }
      }
      if (compressed.length > 0) {
        setMedia((prev) => [...prev, ...compressed].slice(0, SCHEMA_LIMITS.MEDIA_MAX_ITEMS));
      }
      if (failedCount > 0 && compressed.length === 0) {
        setErrorMsg('Não foi possível carregar a foto selecionada. Tente outra imagem (JPG/PNG).');
      } else if (failedCount > 0) {
        setErrorMsg(
          `${compressed.length} foto(s) carregada(s), mas ${failedCount} arquivo(s) não pôde ser lido pelo celular.`,
        );
      } else if (files.length > remainingSlots) {
        setErrorMsg(
          `Apenas ${remainingSlots} foto(s) adicionada(s) para respeitar o limite de ${SCHEMA_LIMITS.MEDIA_MAX_ITEMS} mídias.`,
        );
      }
    } finally {
      inputEl.value = '';
      setPhotoProgress(null);
      setIsProcessingMedia(false);
    }
  };

  const handleAssignMediaPart = (mediaIdx: number, selectedPartId: string) => {
    const matchedPart = parts.find((p) => p.id === selectedPartId);
    setMedia((prev) =>
      prev.map((m, idx) => {
        if (idx !== mediaIdx) return m;
        if (!matchedPart) {
          return { type: m.type, src: m.src };
        }
        return {
          type: m.type,
          src: m.src,
          partId: matchedPart.id,
          label: (matchedPart.name.trim() || 'Peça do conjunto').slice(0, SCHEMA_LIMITS.MEDIA_LABEL_MAX),
        };
      }),
    );
  };

  const handlePhotoSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const inputEl = e.currentTarget;
    const files = Array.from(inputEl.files || []);
    if (files.length === 0) return;

    const remainingSlots = SCHEMA_LIMITS.MEDIA_MAX_ITEMS - media.length;
    if (remainingSlots <= 0) {
      inputEl.value = '';
      setErrorMsg(`Máximo de ${SCHEMA_LIMITS.MEDIA_MAX_ITEMS} mídias por peça atingido.`);
      return;
    }

    const hasInlineVideo = media.some((m) => m.type === 'video' && m.src.startsWith('data:video/'));
    const projectedCount = Math.min(SCHEMA_LIMITS.MEDIA_MAX_ITEMS, media.length + files.length);
    const photoTargetChars = hasInlineVideo
      ? 32000
      : projectedCount >= 11
        ? 36000
        : projectedCount >= 6
          ? 48000
          : 68000;

    setErrorMsg(null);
    setIsProcessingMedia(true);
    try {
      const selected = files.slice(0, remainingSlots);
      setPhotoProgress({ current: 0, total: selected.length });
      const compressed: MediaItem[] = [];
      let failedCount = 0;
      for (let i = 0; i < selected.length; i++) {
        setPhotoProgress({ current: i + 1, total: selected.length });
        try {
          const dataUrl = await compressImageToDataUrl(selected[i], 820, 0.72, photoTargetChars);
          compressed.push({ type: 'image', src: dataUrl });
        } catch {
          failedCount += 1;
        }
      }
      if (compressed.length > 0) {
        setMedia((prev) => [...prev, ...compressed].slice(0, SCHEMA_LIMITS.MEDIA_MAX_ITEMS));
      }
      if (failedCount > 0 && compressed.length === 0) {
        setErrorMsg('Não foi possível carregar as fotos selecionadas. Tente imagens em JPG/PNG.');
      } else if (failedCount > 0) {
        setErrorMsg(
          `${compressed.length} foto(s) carregada(s), mas ${failedCount} arquivo(s) não pôde ser lido pelo celular.`,
        );
      } else if (files.length > remainingSlots) {
        setErrorMsg(
          `Apenas ${remainingSlots} foto(s) adicionada(s) para respeitar o limite de ${SCHEMA_LIMITS.MEDIA_MAX_ITEMS} mídias.`,
        );
      }
    } finally {
      inputEl.value = '';
      setPhotoProgress(null);
      setIsProcessingMedia(false);
    }
  };

  const handleVideoFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const inputEl = e.currentTarget;
    const file = inputEl.files?.[0];
    if (!file) return;

    if (media.length >= SCHEMA_LIMITS.MEDIA_MAX_ITEMS) {
      inputEl.value = '';
      setErrorMsg(`Máximo de ${SCHEMA_LIMITS.MEDIA_MAX_ITEMS} mídias por peça atingido.`);
      return;
    }

    if (media.some((m) => m.type === 'video' && m.src.startsWith('data:video/'))) {
      inputEl.value = '';
      setErrorMsg(
        'Esta peça já tem 1 vídeo direto do celular. Para adicionar mais vídeos, cole o link do Reels, YouTube ou Google Drive abaixo.',
      );
      return;
    }

    setErrorMsg(null);
    setVideoNote(null);
    setVideoProgress(2);
    setIsProcessingMedia(true);
    try {
      const result = await compressVideoToDataUrl(file, (pct) => setVideoProgress(pct));
      const shrunkExisting = await Promise.all(
        media.map(async (m) =>
          m.type === 'image' && m.src.startsWith('data:image/')
            ? { ...m, src: await shrinkImageDataUrl(m.src, 680, 34000) }
            : m,
        ),
      );
      setMedia([...shrunkExisting, { type: 'video', src: result.dataUrl }]);
      if (result.trimmed) {
        setVideoNote(
          `Vídeo otimizado (${Math.round(result.usedDurationSec)}s iniciais) pronto para a vitrine!`,
        );
      } else {
        setVideoNote('Vídeo otimizado e anexado com sucesso!');
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Erro ao processar vídeo.');
    } finally {
      inputEl.value = '';
      setIsProcessingMedia(false);
      setVideoProgress(null);
    }
  };

  const handleAddVideoUrl = () => {
    const raw = videoUrlInput.trim();
    if (!raw) return;

    const normalized = normalizeVideoUrlInput(raw);
    if (!normalized) {
      setErrorMsg(
        'Não reconheci esse link. Cole o endereço completo começando com https:// (YouTube, Reels ou Google Drive).',
      );
      return;
    }
    if (media.length >= SCHEMA_LIMITS.MEDIA_MAX_ITEMS) {
      setErrorMsg(`Máximo de ${SCHEMA_LIMITS.MEDIA_MAX_ITEMS} mídias por peça atingido.`);
      return;
    }
    setErrorMsg(null);
    setMedia((prev) => [...prev, { type: 'video', src: normalized }]);
    setVideoUrlInput('');
    setVideoNote('Link de vídeo anexado! Agora pode publicar.');
  };

  const handleRemoveMedia = (index: number) => {
    setMedia((prev) => prev.filter((_, idx) => idx !== index));
  };

  const submitWithMode = async (useSetMode: boolean) => {
    const cleanTitle = title.trim().slice(0, SCHEMA_LIMITS.TITLE_MAX);
    const cleanDesc = desc.trim().slice(0, SCHEMA_LIMITS.DESC_MAX);
    const cleanBadge = badgeText.trim().slice(0, SCHEMA_LIMITS.BADGE_MAX);

    if (!cleanTitle) {
      setErrorMsg('Informe o nome da peça ou conjunto.');
      return;
    }

    // Auto-attach a pasted video URL even if user tapped "Publicar" directly without tapping "Anexar Link"
    let workingMedia = [...media];
    if (videoUrlInput.trim()) {
      const normalized = normalizeVideoUrlInput(videoUrlInput);
      if (!normalized) {
        setErrorMsg(
          'O link de vídeo digitado parece inválido. Confira o link ou limpe o campo antes de publicar.',
        );
        return;
      }
      if (workingMedia.length < SCHEMA_LIMITS.MEDIA_MAX_ITEMS) {
        workingMedia = [...workingMedia, { type: 'video', src: normalized }];
        setMedia(workingMedia);
        setVideoUrlInput('');
      }
    }

    if (workingMedia.length === 0) {
      setErrorMsg('Adicione pelo menos 1 foto ou vídeo para publicar na vitrine.');
      return;
    }

    let finalParts: PecaPart[] = [];
    const partIdRemap = new Map<string, string>();
    if (useSetMode) {
      finalParts = parts
        .map((p, idx) => {
          const cleanId = /^[a-zA-Z0-9_-]+$/.test(p.id) ? p.id.slice(0, 64) : createPartId(idx);
          partIdRemap.set(p.id, cleanId);
          return {
            id: cleanId,
            name: p.name.trim().slice(0, SCHEMA_LIMITS.PART_NAME_MAX),
            size: (p.size || '').trim().slice(0, SCHEMA_LIMITS.PART_SIZE_MAX),
            desc: (p.desc || '').trim().slice(0, SCHEMA_LIMITS.PART_DESC_MAX),
            price: (p.price.trim() || 'R$ 10,00').slice(0, SCHEMA_LIMITS.PART_PRICE_MAX),
            sold: Boolean(p.sold),
          };
        })
        .filter((p) => p.name.length > 0);

      if (finalParts.length < 2) {
        setShowConvertToSingleHint(true);
        setErrorMsg(
          'No modo Conjunto, preencha o nome de pelo menos 2 partes — ou toque abaixo para salvar como Peça Única.',
        );
        return;
      }
    }

    const derivedSetSizes = Array.from(
      new Set(finalParts.map((p) => p.size || '').filter((s) => s.length > 0)),
    ).join(' / ');

    const cleanSize = (
      size.trim() ||
      (useSetMode && derivedSetSizes ? derivedSetSizes : 'Tamanho Único')
    ).slice(0, SCHEMA_LIMITS.SIZE_MAX);

    const computedSum = useSetMode ? sumPartsPrice(finalParts) : null;
    const cleanPrice = (
      (useSetMode && autoSyncSetPrice && computedSum) ||
      price.trim() ||
      computedSum ||
      'R$ 10,00'
    ).slice(0, SCHEMA_LIMITS.PRICE_MAX);

    let finalMedia = useSetMode
      ? workingMedia.map((m) => {
          if (!m.partId) return { type: m.type, src: m.src };
          const mappedId = partIdRemap.get(m.partId) || m.partId;
          const matchedPart = finalParts.find((p) => p.id === mappedId);
          if (!matchedPart) return { type: m.type, src: m.src };
          return {
            type: m.type,
            src: m.src,
            partId: matchedPart.id,
            label: matchedPart.name.slice(0, SCHEMA_LIMITS.MEDIA_LABEL_MAX),
          };
        })
      : workingMedia.map((m) => ({ type: m.type, src: m.src }));

    const safeSku = sku.trim().slice(0, SCHEMA_LIMITS.SKU_MAX);
    const safeBrand = brand.trim().slice(0, SCHEMA_LIMITS.BRAND_MAX);
    const safeBuyCost = buyCost.trim().slice(0, SCHEMA_LIMITS.BUY_COST_MAX);
    const nextSold =
      finalParts.length > 0 ? finalParts.every((p) => p.sold) : editingItem ? editingItem.sold : false;

    const measureBytes = (mediaList: MediaItem[]) =>
      new Blob([
        JSON.stringify({
          title: cleanTitle,
          size: cleanSize,
          price: cleanPrice,
          category,
          desc: cleanDesc,
          badgeText: cleanBadge,
          sku: safeSku,
          brand: safeBrand,
          buyCost: safeBuyCost,
          sold: nextSold,
          media: mediaList,
          parts: finalParts,
        }),
      ]).size;

    const MAX_SAFE_DOC_BYTES = 780000;
    let payloadSizeBytes = measureBytes(finalMedia);
    if (payloadSizeBytes > MAX_SAFE_DOC_BYTES) {
      const inlineImages = finalMedia.filter(
        (m) => m.type === 'image' && m.src.startsWith('data:image/'),
      );
      const nonImages = finalMedia.filter(
        (m) => !(m.type === 'image' && m.src.startsWith('data:image/')),
      );
      const nonImageBytes = measureBytes(nonImages);
      const perImageTarget = Math.max(
        18000,
        Math.floor((MAX_SAFE_DOC_BYTES - 35000 - nonImageBytes) / Math.max(1, inlineImages.length)),
      );
      finalMedia = await Promise.all(
        finalMedia.map(async (m) =>
          m.type === 'image' && m.src.startsWith('data:image/')
            ? { ...m, src: await shrinkImageDataUrl(m.src, 640, perImageTarget) }
            : m,
        ),
      );
      payloadSizeBytes = measureBytes(finalMedia);
    }

    if (payloadSizeBytes > MAX_SAFE_DOC_BYTES) {
      const inlineImages = finalMedia.filter(
        (m) => m.type === 'image' && m.src.startsWith('data:image/'),
      );
      const nonImages = finalMedia.filter(
        (m) => !(m.type === 'image' && m.src.startsWith('data:image/')),
      );
      const nonImageBytes = measureBytes(nonImages);
      const tightTarget = Math.max(
        12000,
        Math.floor((MAX_SAFE_DOC_BYTES - 50000 - nonImageBytes) / Math.max(1, inlineImages.length)),
      );
      finalMedia = await Promise.all(
        finalMedia.map(async (m) =>
          m.type === 'image' && m.src.startsWith('data:image/')
            ? { ...m, src: await shrinkImageDataUrl(m.src, 480, tightTarget) }
            : m,
        ),
      );
      payloadSizeBytes = measureBytes(finalMedia);
    }

    if (payloadSizeBytes > 860000) {
      setErrorMsg(
        'As fotos e o vídeo juntos ultrapassaram o limite de tamanho deste anúncio. Remova 1 foto ou troque o vídeo por um link e tente novamente.',
      );
      return;
    }

    setErrorMsg(null);
    setShowConvertToSingleHint(false);
    setShowReauthHint(false);
    setIsSaving(true);
    try {
      await onSave({
        title: cleanTitle,
        size: cleanSize,
        price: cleanPrice,
        category,
        desc: cleanDesc,
        badgeText: cleanBadge,
        sku: safeSku,
        brand: safeBrand,
        buyCost: safeBuyCost,
        media: finalMedia,
        parts: finalParts,
        sold: nextSold,
      });
      onClose();
    } catch (err) {
      const formatted = formatSaveErrorMessage(err);
      setErrorMsg(formatted);
      const lower = formatted.toLowerCase();
      const needsReauth =
        (lower.includes('sessão') ||
          lower.includes('reconectada') ||
          lower.includes('autenticada') ||
          lower.includes('expirou') ||
          lower.includes('verif:false') ||
          lower.includes('adminemail:false')) &&
        !lower.includes('verif:true · adminemail:true');
      if (needsReauth) {
        setShowReauthHint(true);
      }
    } finally {
      setIsSaving(false);
    }
  };

  const handleReauthAndRetry = async () => {
    if (!onReauthGoogle || isReauthing || isSaving) return;
    setIsReauthing(true);
    try {
      const ok = await onReauthGoogle();
      if (ok) {
        await submitWithMode(isSetMode);
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      if (!msg.includes('popup-closed-by-user')) {
        setErrorMsg(msg || 'Não foi possível renovar o login Google. Tente novamente.');
      }
    } finally {
      setIsReauthing(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await submitWithMode(isSetMode);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/55 backdrop-blur-[2px] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="peca-modal-title"
    >
      <div className="bg-[#FFFDF9] border border-[#E2D9C8] rounded-2xl max-w-xl w-full max-h-[92dvh] sm:max-h-[90vh] flex flex-col overflow-hidden">
        <div className="flex items-center justify-between gap-4 px-5 py-4 sm:px-6 border-b border-[#E2D9C8] bg-[#FFFDF9] shrink-0">
          <h3 id="peca-modal-title" className="font-serif text-xl sm:text-2xl font-bold text-[#3B4A38]">
            {editingItem
              ? isSetMode
                ? 'Editar Conjunto da Vitrine'
                : 'Editar Peça da Vitrine'
              : 'Cadastrar Nova Peça'}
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

        <form id="peca-form" onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-4">
          {/* Tipo de Anúncio: Peça Única vs Conjunto */}
          <div className="bg-[#F7F3EB] border border-[#E2D9C8] rounded-xl p-3">
            <p className="text-xs font-semibold text-[#293527] mb-2 flex items-center gap-1.5">
              <Layers className="w-3.5 h-3.5 text-[#3B4A38]" aria-hidden="true" />
              <span>O que você está cadastrando?</span>
            </p>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  setIsSetMode(false);
                  setShowConvertToSingleHint(false);
                  setErrorMsg(null);
                }}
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
                Conjunto (2+ peças)
              </button>
            </div>
          </div>

          <div>
            <label htmlFor="peca-title" className="block text-xs font-semibold text-[#293527] mb-1.5">
              {isSetMode ? 'Nome do Conjunto / Look *' : 'Nome da Peça *'}
            </label>
            <input
              id="peca-title"
              type="text"
              maxLength={SCHEMA_LIMITS.TITLE_MAX}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={
                isSetMode
                  ? 'Ex: Look Verão (Blusa + Short) ou Conjunto Zara'
                  : 'Ex: Bolsa La Spezia em Couro ou Vestido Midi'
              }
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#E2D9C8] bg-white text-sm text-[#2D312B] focus:outline-none focus:border-[#3B4A38]"
              required
            />
          </div>

          {/* Partes do Conjunto — logo após o título para preencher rápido */}
          {isSetMode && (
            <div className="bg-[#F7F3EB] border border-[#C5A059] rounded-xl p-3.5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-xs font-bold text-[#293527]">
                    Peças do Conjunto ({parts.length}/{SCHEMA_LIMITS.PARTS_MAX_ITEMS})
                  </p>
                  <p className="text-[11px] text-[#666B62]">
                    O preço total soma sozinho. Você também pode marcar <strong>Vendido</strong> só
                    nas partes que já saíram.
                  </p>
                </div>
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
                      <span className="text-[11px] font-bold text-[#3B4A38] shrink-0">
                        {idx + 1}ª
                      </span>
                      <input
                        type="text"
                        maxLength={SCHEMA_LIMITS.PART_NAME_MAX}
                        value={part.name}
                        onChange={(e) => handleUpdatePart(idx, { name: e.target.value })}
                        placeholder={`Nome (ex: Blusa, Saia, Sandália...)`}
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
                        title={
                          part.sold ? 'Reativar esta parte' : 'Marcar só esta parte como vendida'
                        }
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
                      {parts.length > 1 && (
                        <button
                          type="button"
                          onClick={() => handleRemovePart(idx)}
                          aria-label={`Remover parte ${idx + 1}`}
                          className="p-1.5 rounded-lg text-[#991B1B] hover:bg-[#FEE2E2] cursor-pointer shrink-0"
                        >
                          <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                      )}
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <input
                        type="text"
                        maxLength={SCHEMA_LIMITS.PART_SIZE_MAX}
                        value={part.size || ''}
                        onChange={(e) => handleUpdatePart(idx, { size: e.target.value })}
                        placeholder="Tamanho (ex: M, 37)"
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
                      placeholder="Detalhe dessa peça (cor, tecido — opcional)"
                      aria-label={`Descrição da parte ${idx + 1}`}
                      className="w-full px-2.5 py-1.5 rounded-lg border border-[#E2D9C8] bg-white text-xs text-[#2D312B] focus:outline-none focus:border-[#3B4A38]"
                    />

                    {/* Fotos individuais desta parte */}
                    <div className="pt-1 flex flex-wrap items-center gap-2">
                      <label className="relative inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-dashed border-[#3B4A38] bg-[#F7F3EB] text-[#3B4A38] text-[11px] font-semibold hover:bg-[#EAE2D3] cursor-pointer">
                        <ImagePlus className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        <span>+ Foto desta peça</span>
                        <input
                          type="file"
                          accept="image/*"
                          multiple
                          onChange={(e) => handlePartPhotoSelect(part, e)}
                          disabled={isProcessingMedia}
                          className="sr-only"
                        />
                      </label>

                      {media
                        .map((m, mIdx) => ({ m, mIdx }))
                        .filter(({ m }) => m.partId === part.id)
                        .map(({ m, mIdx }) => (
                          <div
                            key={`${part.id}-thumb-${mIdx}`}
                            className="relative w-10 h-12 rounded-lg overflow-hidden border border-[#E2D9C8] bg-[#EAE2D3]"
                          >
                            {m.type === 'image' ? (
                              <img
                                src={m.src}
                                alt={part.name || `Foto ${mIdx + 1}`}
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center bg-[#293527] text-white">
                                <Video className="w-3.5 h-3.5" aria-hidden="true" />
                              </div>
                            )}
                            <button
                              type="button"
                              onClick={() => handleRemoveMedia(mIdx)}
                              aria-label="Remover foto desta parte"
                              className="absolute top-0.5 right-0.5 w-4 h-4 rounded-full bg-black/75 text-white flex items-center justify-center hover:bg-[#991B1B] cursor-pointer"
                            >
                              <X className="w-2.5 h-2.5" aria-hidden="true" />
                            </button>
                          </div>
                        ))}
                    </div>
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
                <span>Adicionar Mais Uma Peça ao Conjunto</span>
              </button>
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="peca-size" className="block text-xs font-semibold text-[#293527] mb-1.5">
                {isSetMode ? 'Tamanhos (opcional)' : 'Tamanho'}
              </label>
              <input
                id="peca-size"
                type="text"
                maxLength={SCHEMA_LIMITS.SIZE_MAX}
                value={size}
                onChange={(e) => setSize(e.target.value)}
                placeholder={isSetMode ? 'Preenche sozinho' : 'Ex: Tam. M ou Único'}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#E2D9C8] bg-white text-sm text-[#2D312B] focus:outline-none focus:border-[#3B4A38]"
              />
            </div>

            <div>
              <div className="flex items-center justify-between gap-1 mb-1.5">
                <label htmlFor="peca-price" className="block text-xs font-semibold text-[#293527]">
                  {isSetMode ? 'Preço Completo' : 'Preço'}
                </label>
                {isSetMode && !autoSyncSetPrice && partsTotalPrice && (
                  <button
                    type="button"
                    onClick={() => {
                      setAutoSyncSetPrice(true);
                      setPrice(partsTotalPrice);
                    }}
                    className="text-[10px] font-semibold text-[#3B4A38] underline cursor-pointer"
                  >
                    Somar ({partsTotalPrice})
                  </button>
                )}
              </div>
              <input
                id="peca-price"
                type="text"
                maxLength={SCHEMA_LIMITS.PRICE_MAX}
                value={price}
                onChange={(e) => {
                  setAutoSyncSetPrice(false);
                  setPrice(e.target.value);
                }}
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

          {/* Optional PDV & Accounting Fields */}
          <div className="bg-[#F7F3EB] border border-[#E2D9C8] rounded-xl p-3 space-y-2.5">
            <p className="text-[11px] font-bold uppercase tracking-wide text-[#3B4A38]">
              PDV &amp; Contabilidade (opcional)
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <div>
                <label htmlFor="peca-sku" className="block text-[11px] font-semibold text-[#293527] mb-1">
                  Código / SKU
                </label>
                <input
                  id="peca-sku"
                  type="text"
                  maxLength={SCHEMA_LIMITS.SKU_MAX}
                  value={sku}
                  onChange={(e) => setSku(e.target.value)}
                  placeholder="Automático"
                  className="w-full px-2.5 py-1.5 rounded-lg border border-[#E2D9C8] bg-white text-xs text-[#2D312B] focus:outline-none focus:border-[#3B4A38]"
                />
              </div>
              <div>
                <label htmlFor="peca-brand" className="block text-[11px] font-semibold text-[#293527] mb-1">
                  Marca
                </label>
                <input
                  id="peca-brand"
                  type="text"
                  maxLength={SCHEMA_LIMITS.BRAND_MAX}
                  value={brand}
                  onChange={(e) => setBrand(e.target.value)}
                  placeholder="Ex: Zara, Farm"
                  className="w-full px-2.5 py-1.5 rounded-lg border border-[#E2D9C8] bg-white text-xs text-[#2D312B] focus:outline-none focus:border-[#3B4A38]"
                />
              </div>
              <div>
                <label htmlFor="peca-buycost" className="block text-[11px] font-semibold text-[#293527] mb-1">
                  Preço de Custo
                </label>
                <input
                  id="peca-buycost"
                  type="text"
                  maxLength={SCHEMA_LIMITS.BUY_COST_MAX}
                  value={buyCost}
                  onChange={(e) => setBuyCost(e.target.value)}
                  placeholder="Ex: R$ 8,00"
                  className="w-full px-2.5 py-1.5 rounded-lg border border-[#E2D9C8] bg-white text-xs text-[#2D312B] tabular-nums focus:outline-none focus:border-[#3B4A38]"
                />
              </div>
            </div>
          </div>

          {/* Media Upload Area (up to 15 photos/videos) */}
          <div className="space-y-3 pt-1">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold text-[#293527]">
                Fotos e Vídeo ({media.length}/{SCHEMA_LIMITS.MEDIA_MAX_ITEMS}) *
              </span>
              {isProcessingMedia ? (
                <span className="text-xs text-[#3B4A38] font-semibold">
                  {videoProgress !== null
                    ? `Otimizando vídeo... ${videoProgress}%`
                    : photoProgress
                      ? `Otimizando foto ${photoProgress.current} de ${photoProgress.total}...`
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
              <label className="relative flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-dashed border-[#3B4A38] bg-[#F7F3EB] text-[#3B4A38] text-xs font-semibold hover:bg-[#EAE2D3] transition-colors cursor-pointer">
                <ImagePlus className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>
                  {photoProgress
                    ? `Carregando ${photoProgress.current}/${photoProgress.total}...`
                    : 'Selecionar até 15 Fotos'}
                </span>
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={handlePhotoSelect}
                  disabled={isProcessingMedia}
                  className="sr-only"
                />
              </label>

              <label className="relative flex flex-col items-center justify-center gap-0.5 px-4 py-2 rounded-xl border border-[#3B4A38]/40 bg-white text-[#293527] text-xs font-semibold hover:bg-[#F7F3EB] transition-colors cursor-pointer">
                <span className="inline-flex items-center gap-1.5">
                  <Video className="w-4 h-4 text-[#3B4A38] shrink-0" aria-hidden="true" />
                  <span>Subir Vídeo do Celular</span>
                </span>
                <span className="text-[10px] font-normal text-[#666B62]">
                  Clipe automático (até 15s)
                </span>
                <input
                  type="file"
                  accept="video/*"
                  onChange={handleVideoFileSelect}
                  disabled={isProcessingMedia}
                  className="sr-only"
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
                  type="text"
                  inputMode="url"
                  value={videoUrlInput}
                  onChange={(e) => setVideoUrlInput(e.target.value)}
                  placeholder="Ou cole link (Instagram Reels, YouTube, Drive...)"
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
              Vídeos do celular são compactados (até 15s sem áudio). Para vídeo ainda maior com som e zero peso na loja, poste no Instagram Reels, YouTube ou Google Drive e cole o link acima.
            </p>

            {videoNote && (
              <div className="p-2.5 rounded-xl bg-[#DCFCE7] border border-[#22C55E] text-[#166534] text-xs font-medium">
                {videoNote}
              </div>
            )}

            {media.length > 0 && (
              <div className="grid grid-cols-3 sm:grid-cols-5 gap-2 pt-1">
                {media.map((m, idx) => {
                  const parsedVid = m.type === 'video' ? parseVideoSource(m.src) : null;
                  return (
                    <div key={`${m.type}-${idx}`} className="space-y-1">
                      <div className="relative aspect-[3/4] rounded-xl overflow-hidden bg-[#EAE2D3] border border-[#E2D9C8]">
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
                        {m.label && (
                          <span className="absolute bottom-1 left-1 right-1 truncate px-1.5 py-0.5 rounded bg-black/75 text-white text-[9px] font-semibold">
                            {m.label}
                          </span>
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

                      {isSetMode && parts.length > 0 && (
                        <select
                          value={m.partId || ''}
                          onChange={(e) => handleAssignMediaPart(idx, e.target.value)}
                          aria-label={`Peça da foto ${idx + 1}`}
                          className="w-full px-1.5 py-1 rounded-lg border border-[#E2D9C8] bg-white text-[10px] font-medium text-[#293527] focus:outline-none focus:border-[#3B4A38]"
                        >
                          <option value="">Look completo</option>
                          {parts.map((p, pIdx) => (
                            <option key={p.id} value={p.id}>
                              {pIdx + 1}ª {p.name.trim() || `Peça ${pIdx + 1}`}
                            </option>
                          ))}
                        </select>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {errorMsg && (
            <div
              role="alert"
              className="p-3 rounded-xl bg-[#FEE2E2] border border-[#FCA5A5] text-[#991B1B] text-xs font-medium space-y-2"
            >
              <p>{errorMsg}</p>
              <div className="flex flex-wrap gap-2">
                {showReauthHint && onReauthGoogle && (
                  <button
                    type="button"
                    disabled={isReauthing || isSaving}
                    onClick={() => void handleReauthAndRetry()}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#3B4A38] text-white text-[11px] font-semibold cursor-pointer disabled:opacity-60"
                  >
                    {isReauthing
                      ? 'Conectando Google...'
                      : 'Renovar Login Google e Publicar (sem perder fotos)'}
                  </button>
                )}
                {showConvertToSingleHint && (
                  <button
                    type="button"
                    onClick={() => {
                      setIsSetMode(false);
                      void submitWithMode(false);
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#991B1B] text-white text-[11px] font-semibold cursor-pointer"
                  >
                    Salvar como Peça Única agora
                  </button>
                )}
              </div>
            </div>
          )}

        </form>

        <div className="flex items-center gap-3 px-5 py-3.5 sm:px-6 border-t border-[#E2D9C8] bg-[#FFFDF9] shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2.5 rounded-xl bg-[#EAE2D3] text-[#2D312B] text-sm font-semibold hover:bg-[#E2D9C8] transition-colors cursor-pointer"
          >
            Cancelar
          </button>
          <button
            type="submit"
            form="peca-form"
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
      </div>
    </div>
  );
};
