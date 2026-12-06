import React, { useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, User } from 'firebase/auth';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { ImagePlus, Images, LogOut, MessageCircle, Plus, Search, Sparkles, X } from 'lucide-react';
import { BagDrawer, ResolvedBagItem } from './components/BagDrawer';
import { ConfirmModal } from './components/ConfirmModal';
import { FeaturedCategories } from './components/FeaturedCategories';
import { Hero } from './components/Hero';
import { InfoSection } from './components/InfoSection';
import { Navbar } from './components/Navbar';
import { PecaFormModal } from './components/PecaFormModal';
import { ProductCard } from './components/ProductCard';
import { ProductDetailModal } from './components/ProductDetailModal';
import { VitrineManagerModal } from './components/VitrineManagerModal';
import { auth, db, googleProvider, handleFirestoreError, OperationType } from './firebase';
import {
  BagSelection,
  DEFAULT_VITRINE_SLIDES,
  FilterOption,
  MediaItem,
  Peca,
  PecaCategory,
  PecaPart,
  SCHEMA_LIMITS,
  STORE_INFO,
  VITRINE_SLOT_IDS,
  VitrineSlide,
  VitrineSlotId,
} from './types';
import {
  buildWhatsAppLink,
  compressImageToDataUrl,
  formatSaveErrorMessage,
  getPecaAvailability,
  sumPartsPrice,
} from './utils/media';

const FILTER_TABS: { id: FilterOption; label: string }[] = [
  { id: 'todos', label: 'Todas as Peças' },
  { id: 'achadinhos', label: 'Achadinhos Raros' },
  { id: 'moda-sustentavel', label: 'Moda Sustentável' },
  { id: 'boutique', label: 'Boutique' },
  { id: 'madureira', label: 'Madureira' },
  { id: 'kit-4-brinde', label: 'Kit 4 Peças + Brinde' },
  { id: 'vestidos', label: 'Vestidos & Macacões' },
  { id: 'blusas', label: 'Blusas & Conjuntos' },
  { id: 'destaques', label: 'Grife & Especiais' },
  { id: 'disponiveis', label: 'Só Disponíveis' },
];

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [isAdminMode, setIsAdminMode] = useState(false);
  const [isAuthLoading, setIsAuthLoading] = useState(false);

  const [items, setItems] = useState<Peca[]>([]);
  const [isLoadingCatalog, setIsLoadingCatalog] = useState(true);
  const [logoUrl, setLogoUrl] = useState<string>(STORE_INFO.defaultLogo);
  const [cloudSlides, setCloudSlides] = useState<Record<string, VitrineSlide>>({});
  const [isVitrineManagerOpen, setIsVitrineManagerOpen] = useState(false);

  const [activeFilter, setActiveFilter] = useState<FilterOption>('todos');
  const [searchQuery, setSearchQuery] = useState('');

  const [bagSelections, setBagSelections] = useState<BagSelection[]>([]);
  const [isBagOpen, setIsBagOpen] = useState(false);

  const [isFormOpen, setIsFormOpen] = useState(false);
  const [formDefaultCategory, setFormDefaultCategory] = useState<PecaCategory>('vestidos');
  const [formDefaultBadge, setFormDefaultBadge] = useState('');
  const [editingItem, setEditingItem] = useState<Peca | null>(null);
  const [detailItem, setDetailItem] = useState<Peca | null>(null);
  const [deletingItem, setDeletingItem] = useState<Peca | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isUploadingLogo, setIsUploadingLogo] = useState(false);

  const [pendingDeepLinkId, setPendingDeepLinkId] = useState<string | null>(() => {
    if (typeof window === 'undefined') return null;
    return new URLSearchParams(window.location.search).get('peca');
  });

  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null,
  );

  const showToast = (type: 'success' | 'error', text: string) => {
    setFeedback({ type, text });
  };

  useEffect(() => {
    if (!feedback) return;
    const timer = setTimeout(() => setFeedback(null), 5000);
    return () => clearTimeout(timer);
  }, [feedback]);

  // Monitor Firebase Auth state & verify admin role
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);
      if (!firebaseUser) {
        setIsAdmin(false);
        setIsAdminMode(false);
        return;
      }

      const emailLower = (firebaseUser.email || '').toLowerCase();
      const isOwnerEmail = emailLower === STORE_INFO.adminEmail.toLowerCase();

      if (isOwnerEmail && !firebaseUser.emailVerified) {
        try {
          await firebaseUser.reload();
        } catch {
          // Ignore reload error
        }
      }

      if (isOwnerEmail && firebaseUser.emailVerified) {
        setIsAdmin(true);
        return;
      }

      if (isOwnerEmail && !firebaseUser.emailVerified) {
        setIsAdmin(false);
        setIsAdminMode(false);
        showToast(
          'error',
          'Sua sessão precisa estar conectada pelo Google. Toque em Gerenciar Loja e entre com o Google.',
        );
        return;
      }

      try {
        const adminSnap = await getDoc(doc(db, 'admins', firebaseUser.uid));
        const hasAdminDoc = adminSnap.exists() && firebaseUser.emailVerified;
        setIsAdmin(hasAdminDoc);
        if (!hasAdminDoc) {
          setIsAdminMode(false);
        }
      } catch {
        setIsAdmin(false);
        setIsAdminMode(false);
      }
    });
    return () => unsubscribe();
  }, []);

  // Real-time catalog subscription
  useEffect(() => {
    const q = query(
      collection(db, 'pecas'),
      where('category', 'in', [...SCHEMA_LIMITS.ALLOWED_CATEGORIES]),
    );

    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const fetched = snapshot.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<Peca, 'id'>),
        }));

        fetched.sort((a, b) => {
          const aTime = a.createdAt?.toMillis?.() ?? 0;
          const bTime = b.createdAt?.toMillis?.() ?? 0;
          return bTime - aTime;
        });

        setItems(fetched);
        setIsLoadingCatalog(false);
      },
      (error) => {
        setIsLoadingCatalog(false);
        handleFirestoreError(error, OperationType.LIST, 'pecas');
      },
    );

    return () => unsubscribe();
  }, []);

  // Open piece directly when arriving from a WhatsApp ?peca= link
  useEffect(() => {
    if (isLoadingCatalog || !pendingDeepLinkId) return;
    const match = items.find((i) => i.id === pendingDeepLinkId);
    setPendingDeepLinkId(null);
    if (match) {
      setDetailItem(match);
    } else {
      showToast('error', 'A peça deste link já foi removida da vitrine.');
    }
  }, [isLoadingCatalog, pendingDeepLinkId, items]);

  // Real-time store logo subscription
  useEffect(() => {
    const configRef = doc(db, 'config', 'loja');
    const unsubscribe = onSnapshot(
      configRef,
      (snapshot) => {
        if (snapshot.exists()) {
          const data = snapshot.data();
          if (typeof data?.logoUrl === 'string' && data.logoUrl.length > 0) {
            setLogoUrl(data.logoUrl);
            return;
          }
        }
        setLogoUrl(STORE_INFO.defaultLogo);
      },
      (error) => {
        handleFirestoreError(error, OperationType.GET, 'config/loja');
      },
    );

    return () => unsubscribe();
  }, []);

  // Real-time showcase slides subscription (up to 10 horizontal vitrine items)
  useEffect(() => {
    const q = query(
      collection(db, 'vitrine'),
      where('order', '>=', 1),
      where('order', '<=', 10),
    );
    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const mapped: Record<string, VitrineSlide> = {};
        snapshot.docs.forEach((d) => {
          const data = d.data() as Omit<VitrineSlide, 'id'>;
          mapped[d.id] = {
            id: d.id as VitrineSlotId,
            ...data,
            isDefault: false,
          };
        });
        setCloudSlides(mapped);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, 'vitrine');
      },
    );

    return () => unsubscribe();
  }, []);

  const activeVitrineSlides = useMemo(() => {
    const merged: VitrineSlide[] = [];
    VITRINE_SLOT_IDS.forEach((slotId) => {
      const cloud = cloudSlides[slotId];
      const fallback = DEFAULT_VITRINE_SLIDES.find((s) => s.id === slotId);
      if (cloud) {
        if (cloud.visible !== false && cloud.imageUrl) {
          merged.push(cloud);
        }
      } else if (fallback) {
        merged.push(fallback);
      }
    });
    return merged.sort((a, b) => a.order - b.order);
  }, [cloudSlides]);

  const achadinhosItems = useMemo(
    () =>
      items.filter(
        (item) =>
          item.category === 'achadinhos' ||
          (item.badgeText || '').toLowerCase().includes('achadinho'),
      ),
    [items],
  );

  // Keep bag in sync with available items and available parts
  useEffect(() => {
    setBagSelections((prev) =>
      prev
        .map((sel) => {
          const item = items.find((i) => i.id === sel.pecaId);
          if (!item) return null;
          const availability = getPecaAvailability(item);
          if (availability.isFullySold) return null;
          if (!availability.isSet || !sel.selectedPartIds) return sel;
          const validPartIds = sel.selectedPartIds.filter((pid) =>
            availability.availableParts.some((p) => p.id === pid),
          );
          if (validPartIds.length === 0) return null;
          return { pecaId: sel.pecaId, selectedPartIds: validPartIds };
        })
        .filter((s): s is BagSelection => s !== null),
    );
  }, [items]);

  const bagItems = useMemo<ResolvedBagItem[]>(() => {
    return bagSelections
      .map((sel) => {
        const peca = items.find((i) => i.id === sel.pecaId);
        if (!peca) return null;
        const availability = getPecaAvailability(peca);
        if (availability.isFullySold) return null;

        if (!availability.isSet) {
          return {
            peca,
            isSet: false,
            isFullSet: false,
            selectedParts: [],
            displaySize: peca.size,
            displayPrice: peca.price,
            pieceCount: 1,
          };
        }

        const chosenParts = sel.selectedPartIds
          ? availability.availableParts.filter((p) => sel.selectedPartIds!.includes(p.id))
          : availability.availableParts;

        if (chosenParts.length === 0) return null;

        const isFullSet =
          !availability.isPartiallySold &&
          chosenParts.length === availability.parts.length;

        const displayPrice = isFullSet
          ? peca.price
          : sumPartsPrice(chosenParts) || peca.price;

        return {
          peca,
          isSet: true,
          isFullSet,
          selectedParts: chosenParts,
          displaySize: peca.size,
          displayPrice,
          pieceCount: chosenParts.length,
        };
      })
      .filter((entry): entry is ResolvedBagItem => entry !== null);
  }, [items, bagSelections]);

  const bagTotalPieces = useMemo(
    () => bagItems.reduce((sum, entry) => sum + entry.pieceCount, 0),
    [bagItems],
  );

  const availableCount = useMemo(
    () => items.filter((i) => !getPecaAvailability(i).isFullySold).length,
    [items],
  );

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return items.filter((item) => {
      const availability = getPecaAvailability(item);
      if (activeFilter === 'disponiveis' && availability.isFullySold) return false;
      if (
        activeFilter !== 'todos' &&
        activeFilter !== 'disponiveis' &&
        item.category !== activeFilter
      ) {
        return false;
      }
      if (!q) return true;
      const partsMatch = (item.parts || []).some(
        (p) => p.name.toLowerCase().includes(q) || (p.size || '').toLowerCase().includes(q),
      );
      return (
        item.title.toLowerCase().includes(q) ||
        item.size.toLowerCase().includes(q) ||
        (item.desc || '').toLowerCase().includes(q) ||
        (item.badgeText || '').toLowerCase().includes(q) ||
        partsMatch
      );
    });
  }, [items, activeFilter, searchQuery]);

  const handleToggleAdmin = async () => {
    if (isAdminMode) {
      setIsAdminMode(false);
      return;
    }

    if (user && isAdmin) {
      void user.getIdToken(false).catch(() => undefined);
      setIsAdminMode(true);
      return;
    }

    setIsAuthLoading(true);
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      const signedUser = cred.user;
      await signedUser.getIdToken(true);
      const matchesOwner =
        (signedUser.email || '').toLowerCase() === STORE_INFO.adminEmail.toLowerCase() &&
        signedUser.emailVerified;

      let hasAdminDoc = false;
      if (!matchesOwner) {
        try {
          const snap = await getDoc(doc(db, 'admins', signedUser.uid));
          hasAdminDoc = snap.exists() && signedUser.emailVerified;
        } catch {
          hasAdminDoc = false;
        }
      }

      if (matchesOwner || hasAdminDoc) {
        setIsAdmin(true);
        setIsAdminMode(true);
        showToast('success', 'Modo Gerenciar Loja ativado!');
      } else {
        await signOut(auth);
        showToast(
          'error',
          `Acesso restrito. Entre com a conta Google da loja (${STORE_INFO.adminEmail}).`,
        );
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      if (!msg.includes('popup-closed-by-user')) {
        showToast('error', 'Não foi possível concluir o login Google. Tente novamente.');
      }
    } finally {
      setIsAuthLoading(false);
    }
  };

  const handleSignOut = async () => {
    await signOut(auth);
    setIsAdminMode(false);
    setIsAdmin(false);
    showToast('success', 'Sessão de gerenciamento encerrada.');
  };

  const handleReauthGoogle = async (): Promise<boolean> => {
    const cred = await signInWithPopup(auth, googleProvider);
    const signedUser = cred.user;
    await signedUser.getIdToken(true);
    const matchesOwner =
      (signedUser.email || '').toLowerCase() === STORE_INFO.adminEmail.toLowerCase() &&
      signedUser.emailVerified;

    let hasAdminDoc = false;
    if (!matchesOwner) {
      try {
        const snap = await getDoc(doc(db, 'admins', signedUser.uid));
        hasAdminDoc = snap.exists() && signedUser.emailVerified;
      } catch {
        hasAdminDoc = false;
      }
    }

    if (matchesOwner || hasAdminDoc) {
      setUser(signedUser);
      setIsAdmin(true);
      setIsAdminMode(true);
      return true;
    }

    await signOut(auth);
    setIsAdmin(false);
    setIsAdminMode(false);
    throw new Error(
      `Essa conta não é a administradora. Entre com ${STORE_INFO.adminEmail}.`,
    );
  };

  const openNewPecaModal = (category: PecaCategory = 'vestidos', badge = '') => {
    setEditingItem(null);
    setFormDefaultCategory(category);
    setFormDefaultBadge(badge);
    setIsFormOpen(true);
  };

  const handleSavePeca = async (payload: {
    title: string;
    size: string;
    price: string;
    category: PecaCategory;
    desc: string;
    badgeText: string;
    media: MediaItem[];
    parts: PecaPart[];
    sold: boolean;
  }) => {
    const activeUser = auth.currentUser || user;
    if (!activeUser) {
      throw new Error('Sua sessão foi encerrada. Reconecte com o Google para publicar.');
    }

    let claimVerified = activeUser.emailVerified;
    let claimEmail = (activeUser.email || '').toLowerCase();
    try {
      const tokenResult = await activeUser.getIdTokenResult(true);
      claimVerified = tokenResult.claims.email_verified === true;
      if (typeof tokenResult.claims.email === 'string') {
        claimEmail = tokenResult.claims.email.toLowerCase();
      }
    } catch {
      // Fallback to activeUser flags if offline
    }

    if (!claimVerified) {
      throw new Error(
        'Sua conta atual não está autenticada pelo Google. Toque no botão abaixo para entrar com o Google sem perder suas fotos.',
      );
    }

    if (!isAdmin && claimEmail !== STORE_INFO.adminEmail.toLowerCase()) {
      throw new Error('Entre com a conta Google da loja para salvar alterações.');
    }

    const safeTitle = (payload.title.trim() || 'Peça da Vitrine').slice(0, SCHEMA_LIMITS.TITLE_MAX);
    const safeSize = (payload.size.trim() || 'Tamanho Único').slice(0, SCHEMA_LIMITS.SIZE_MAX);
    const safePrice = (payload.price.trim() || 'R$ 10,00').slice(0, SCHEMA_LIMITS.PRICE_MAX);
    const safeDesc = payload.desc.trim().slice(0, SCHEMA_LIMITS.DESC_MAX);
    const safeBadge = payload.badgeText.trim().slice(0, SCHEMA_LIMITS.BADGE_MAX);

    const sanitizedMedia: MediaItem[] = payload.media
      .slice(0, SCHEMA_LIMITS.MEDIA_MAX_ITEMS)
      .map((m) => {
        const cleanItem: MediaItem = { type: m.type, src: m.src };
        if (m.partId && m.partId.trim().length > 0) {
          cleanItem.partId = m.partId.trim().slice(0, 128);
        }
        if (m.label && m.label.trim().length > 0) {
          cleanItem.label = m.label.trim().slice(0, SCHEMA_LIMITS.MEDIA_LABEL_MAX);
        }
        return cleanItem;
      });

    const sanitizedParts: PecaPart[] = payload.parts
      .slice(0, SCHEMA_LIMITS.PARTS_MAX_ITEMS)
      .map((p, idx) => ({
        id: (p.id && p.id.trim().slice(0, 128)) || `parte_${Date.now()}_${idx}`,
        name: (p.name.trim() || `Peça ${idx + 1}`).slice(0, SCHEMA_LIMITS.PART_NAME_MAX),
        size: (p.size || '').trim().slice(0, SCHEMA_LIMITS.PART_SIZE_MAX),
        desc: (p.desc || '').trim().slice(0, SCHEMA_LIMITS.PART_DESC_MAX),
        price: (p.price.trim() || 'R$ 10,00').slice(0, SCHEMA_LIMITS.PART_PRICE_MAX),
        sold: Boolean(p.sold),
      }));

    const maxMediaLen = sanitizedMedia.reduce((max, m) => Math.max(max, m.src.length), 0);
    if (maxMediaLen > SCHEMA_LIMITS.MEDIA_SRC_MAX_CHARS) {
      throw new Error(
        'Uma das fotos ou o vídeo ultrapassou o limite individual. Tente escolher uma foto menor ou um link de vídeo.',
      );
    }

    const approxKB = Math.round(
      new Blob([
        JSON.stringify({
          title: safeTitle,
          size: safeSize,
          price: safePrice,
          desc: safeDesc,
          badgeText: safeBadge,
          media: sanitizedMedia,
          parts: sanitizedParts,
        }),
      ]).size / 1024,
    );

    const runWrite = async () => {
      if (editingItem) {
        const docRef = doc(db, 'pecas', editingItem.id);
        await updateDoc(docRef, {
          title: safeTitle,
          size: safeSize,
          price: safePrice,
          category: payload.category,
          desc: safeDesc,
          badgeText: safeBadge,
          media: sanitizedMedia,
          parts: sanitizedParts,
          sold: payload.sold,
          updatedAt: serverTimestamp(),
        });
        showToast('success', `"${safeTitle}" atualizada na vitrine.`);
      } else {
        await addDoc(collection(db, 'pecas'), {
          title: safeTitle,
          size: safeSize,
          price: safePrice,
          category: payload.category,
          desc: safeDesc,
          badgeText: safeBadge,
          sold: payload.sold,
          media: sanitizedMedia,
          parts: sanitizedParts,
          ownerId: activeUser.uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        showToast('success', `"${safeTitle}" publicada na vitrine!`);
      }
    };

    const throwWithDiag = (err: unknown): never => {
      try {
        handleFirestoreError(
          err,
          editingItem ? OperationType.UPDATE : OperationType.CREATE,
          editingItem ? `pecas/${editingItem.id}` : 'pecas',
        );
      } catch (wrapped) {
        const rawMsg = wrapped instanceof Error ? wrapped.message : String(wrapped);
        if (rawMsg.toLowerCase().includes('permission')) {
          throw new Error(
            `${formatSaveErrorMessage(wrapped)} [verif:${claimVerified} · adminEmail:${claimEmail === STORE_INFO.adminEmail.toLowerCase()} · partes:${sanitizedParts.length} · midias:${sanitizedMedia.length} · ${approxKB}KB]`,
          );
        }
        throw wrapped;
      }
    };

    try {
      await runWrite();
    } catch (firstErr) {
      const msg = firstErr instanceof Error ? firstErr.message.toLowerCase() : '';
      if (msg.includes('permission') && auth.currentUser) {
        try {
          await auth.currentUser.getIdToken(true);
          await runWrite();
          return;
        } catch (retryErr) {
          throwWithDiag(retryErr);
        }
      }
      throwWithDiag(firstErr);
    }
  };

  const handleToggleSold = async (item: Peca) => {
    if (!user || !isAdmin) return;
    const availability = getPecaAvailability(item);
    const nextSold = !availability.isFullySold;
    try {
      if (availability.isSet) {
        const updatedParts = availability.parts.map((p, idx) => ({
          id: (p.id && p.id.trim().slice(0, 128)) || `parte_${idx}`,
          name: p.name.slice(0, SCHEMA_LIMITS.PART_NAME_MAX),
          size: (p.size || '').slice(0, SCHEMA_LIMITS.PART_SIZE_MAX),
          desc: (p.desc || '').slice(0, SCHEMA_LIMITS.PART_DESC_MAX),
          price: p.price.slice(0, SCHEMA_LIMITS.PART_PRICE_MAX),
          sold: nextSold,
        }));
        await updateDoc(doc(db, 'pecas', item.id), {
          parts: updatedParts,
          sold: nextSold,
          updatedAt: serverTimestamp(),
        });
      } else {
        await updateDoc(doc(db, 'pecas', item.id), {
          sold: nextSold,
          updatedAt: serverTimestamp(),
        });
      }
      showToast(
        'success',
        nextSold
          ? `"${item.title}" marcada como vendida.`
          : `"${item.title}" voltou para disponíveis.`,
      );
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.UPDATE, `pecas/${item.id}`);
      } catch (wrappedErr) {
        showToast('error', formatSaveErrorMessage(wrappedErr));
      }
    }
  };

  const handleTogglePartSold = async (item: Peca, partId: string) => {
    if (!user || !isAdmin) return;
    const existingParts = Array.isArray(item.parts) ? item.parts : [];
    if (existingParts.length === 0) return;

    const target = existingParts.find((p) => p.id === partId);
    if (!target) return;

    const updatedParts = existingParts.map((p, idx) => ({
      id: (p.id && p.id.trim().slice(0, 128)) || `parte_${idx}`,
      name: p.name.slice(0, SCHEMA_LIMITS.PART_NAME_MAX),
      size: (p.size || '').slice(0, SCHEMA_LIMITS.PART_SIZE_MAX),
      desc: (p.desc || '').slice(0, SCHEMA_LIMITS.PART_DESC_MAX),
      price: p.price.slice(0, SCHEMA_LIMITS.PART_PRICE_MAX),
      sold: p.id === partId ? !p.sold : Boolean(p.sold),
    }));
    const allSold = updatedParts.every((p) => p.sold);

    try {
      await updateDoc(doc(db, 'pecas', item.id), {
        parts: updatedParts,
        sold: allSold,
        updatedAt: serverTimestamp(),
      });
      showToast(
        'success',
        !target.sold
          ? allSold
            ? `"${target.name}" vendida — conjunto inteiro marcado como vendido.`
            : `Apenas "${target.name}" foi marcada como vendida!`
          : `"${target.name}" voltou a ficar disponível.`,
      );
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.UPDATE, `pecas/${item.id}`);
      } catch (wrappedErr) {
        showToast('error', formatSaveErrorMessage(wrappedErr));
      }
    }
  };

  const handleConfirmDelete = async () => {
    if (!deletingItem || !user || !isAdmin) return;
    setIsDeleting(true);
    try {
      await deleteDoc(doc(db, 'pecas', deletingItem.id));
      showToast('success', `"${deletingItem.title}" removida da vitrine.`);
      setDeletingItem(null);
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.DELETE, `pecas/${deletingItem.id}`);
      } catch (wrappedErr) {
        showToast('error', formatSaveErrorMessage(wrappedErr));
      }
    } finally {
      setIsDeleting(false);
    }
  };

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !user || !isAdmin) return;

    setIsUploadingLogo(true);
    try {
      const compressed = await compressImageToDataUrl(file, 560, 0.85, 180000);
      await setDoc(doc(db, 'config', 'loja'), {
        logoUrl: compressed,
        updatedBy: user.uid,
        updatedAt: serverTimestamp(),
      });
      showToast('success', 'Logomarca atualizada na nuvem para todas as clientes!');
    } catch (err) {
      if (err instanceof Error && !err.message.includes('permission')) {
        showToast('error', err.message);
      } else {
        handleFirestoreError(err, OperationType.WRITE, 'config/loja');
      }
    } finally {
      setIsUploadingLogo(false);
    }
  };

  const handleSaveVitrineSlide = async (
    slotId: VitrineSlotId,
    order: number,
    imageUrl: string,
    caption: string,
    badgeText: string,
    sold: boolean,
    visible = true,
  ) => {
    if (!user || !isAdmin) {
      throw new Error('Entre como administradora para alterar as imagens da vitrine.');
    }
    try {
      await setDoc(doc(db, 'vitrine', slotId), {
        imageUrl: visible ? imageUrl : '',
        caption: visible ? caption : '',
        badgeText: visible ? badgeText : '',
        sold: visible ? sold : false,
        order,
        visible,
        updatedBy: user.uid,
        updatedAt: serverTimestamp(),
      });
      showToast(
        'success',
        visible
          ? `Item ${order} da vitrine atualizado na nuvem!`
          : `Item ${order} excluído da vitrine.`,
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `vitrine/${slotId}`);
    }
  };

  const handleRestoreDefaultVitrineSlide = async (slotId: VitrineSlotId) => {
    if (!user || !isAdmin) return;
    try {
      await deleteDoc(doc(db, 'vitrine', slotId));
      showToast('success', 'Item da vitrine atualizado.');
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `vitrine/${slotId}`);
    }
  };

  const handleQuickToggleSlideSold = async (slide: VitrineSlide) => {
    await handleSaveVitrineSlide(
      slide.id,
      slide.order,
      slide.imageUrl,
      slide.caption || '',
      slide.badgeText || '',
      !slide.sold,
      true,
    );
  };

  const handleQuickDeleteSlide = async (slide: VitrineSlide) => {
    const hasDefault = DEFAULT_VITRINE_SLIDES.some((d) => d.id === slide.id);
    if (hasDefault) {
      await handleSaveVitrineSlide(slide.id, slide.order, '', '', '', false, false);
    } else {
      await handleRestoreDefaultVitrineSlide(slide.id);
    }
  };

  const handleToggleBag = (item: Peca) => {
    setBagSelections((prev) => {
      const exists = prev.some((s) => s.pecaId === item.id);
      if (exists) {
        return prev.filter((s) => s.pecaId !== item.id);
      }
      const availability = getPecaAvailability(item);
      if (availability.isSet && availability.isPartiallySold) {
        return [
          ...prev,
          { pecaId: item.id, selectedPartIds: availability.availableParts.map((p) => p.id) },
        ];
      }
      return [...prev, { pecaId: item.id }];
    });
  };

  const handleSaveBagSelection = (item: Peca, selectedPartIds?: string[]) => {
    setBagSelections((prev) => {
      const filtered = prev.filter((s) => s.pecaId !== item.id);
      return [...filtered, { pecaId: item.id, selectedPartIds }];
    });
    showToast(
      'success',
      selectedPartIds
        ? `${selectedPartIds.length} parte(s) de "${item.title}" adicionadas à sacola.`
        : `"${item.title}" adicionada à sacola.`,
    );
  };

  const handleRemoveFromBag = (pecaId: string) => {
    setBagSelections((prev) => prev.filter((s) => s.pecaId !== pecaId));
  };

  const handleCloseDetailModal = () => {
    setDetailItem(null);
    if (typeof window !== 'undefined' && window.location.search.includes('peca=')) {
      const url = new URL(window.location.href);
      url.searchParams.delete('peca');
      window.history.replaceState(null, '', url.pathname + url.search + url.hash);
    }
  };

  const activeDetailItem = detailItem
    ? items.find((i) => i.id === detailItem.id) || detailItem
    : null;
  const activeDetailBagSelection = activeDetailItem
    ? bagSelections.find((s) => s.pecaId === activeDetailItem.id)
    : undefined;

  const handleSelectFeaturedCategory = (category: PecaCategory) => {
    setActiveFilter(category);
    const el = document.getElementById('vitrine');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const floatingWhatsLink = buildWhatsAppLink(
    STORE_INFO.whatsappNumber,
    'Olá Denise! Vim pela vitrine do brechó e quero ver as peças disponíveis.',
  );

  return (
    <div className="min-h-screen bg-[#F7F3EB] text-[#2D312B] pb-24">
      <Navbar
        isAdminMode={isAdminMode}
        isAuthLoading={isAuthLoading}
        bagCount={bagTotalPieces}
        onToggleAdmin={handleToggleAdmin}
        onOpenBag={() => setIsBagOpen(true)}
      />

      {feedback && (
        <div className="fixed top-20 right-4 z-50 max-w-sm">
          <div
            role="status"
            className={`flex items-start gap-3 px-4 py-3 rounded-xl border text-xs font-semibold shadow-sm ${
              feedback.type === 'success'
                ? 'bg-[#DCFCE7] border-[#22C55E] text-[#166534]'
                : 'bg-[#FEE2E2] border-[#EF4444] text-[#991B1B]'
            }`}
          >
            <span className="flex-1 leading-relaxed">{feedback.text}</span>
            <button
              type="button"
              onClick={() => setFeedback(null)}
              aria-label="Fechar aviso"
              className="opacity-70 hover:opacity-100 cursor-pointer"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}

      <main>
        <Hero
          logoUrl={logoUrl}
          availableCount={availableCount}
          slides={activeVitrineSlides}
          isAdminMode={isAdminMode && isAdmin}
          onOpenVitrineManager={() => setIsVitrineManagerOpen(true)}
          onToggleSlideSold={handleQuickToggleSlideSold}
          onDeleteSlide={handleQuickDeleteSlide}
        />

        {/* Featured Categories */}
        <FeaturedCategories
          activeFilter={activeFilter}
          onSelectCategory={handleSelectFeaturedCategory}
        />

        {/* Achadinhos Raros Section */}
        <section id="achadinhos" className="max-w-[1200px] mx-auto px-4 sm:px-6 pb-8">
          <div className="bg-[#FFFDF9] border border-[#E2D9C8] rounded-2xl p-5 sm:p-7">
            <div className="flex flex-wrap items-center justify-between gap-4 mb-5">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#3B4A38] mb-1">
                  Curadoria Especial · Até 15 fotos por peça
                </p>
                <h2 className="font-serif text-2xl sm:text-3xl font-bold text-[#293527]">
                  Achadinhos Raros
                </h2>
              </div>

              {isAdminMode && isAdmin && (
                <button
                  type="button"
                  onClick={() => openNewPecaModal('achadinhos', 'Achadinho Raro')}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#3B4A38] text-white text-xs font-semibold hover:bg-[#293527] transition-colors cursor-pointer"
                >
                  <Sparkles className="w-4 h-4" aria-hidden="true" />
                  <span>Adicionar Achadinho Raro</span>
                </button>
              )}
            </div>

            {achadinhosItems.length > 0 ? (
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-5">
                {achadinhosItems.map((item) => (
                  <ProductCard
                    key={`achado-${item.id}`}
                    item={item}
                    isAdminMode={isAdminMode && isAdmin}
                    inBag={bagSelections.some((s) => s.pecaId === item.id)}
                    onToggleBag={handleToggleBag}
                    onOpenDetail={setDetailItem}
                    onToggleSold={handleToggleSold}
                    onTogglePartSold={handleTogglePartSold}
                    onEdit={(target) => {
                      setEditingItem(target);
                      setIsFormOpen(true);
                    }}
                    onRequestDelete={setDeletingItem}
                    onShareFeedback={showToast}
                  />
                ))}
              </div>
            ) : (
              <div className="bg-[#F7F3EB] border border-dashed border-[#E2D9C8] rounded-xl p-6 text-center">
                <p className="text-sm text-[#666B62] max-w-lg mx-auto leading-relaxed">
                  Aqui ficam as peças especiais com até 15 fotos, etiqueta{' '}
                  <strong className="text-[#293527]">Achadinho Raro</strong> sobre a foto, botão de{' '}
                  <strong className="text-[#293527]">Vendido</strong> e exclusão direta.
                </p>
                {isAdminMode && isAdmin && (
                  <button
                    type="button"
                    onClick={() => openNewPecaModal('achadinhos', 'Achadinho Raro')}
                    className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#3B4A38] text-white text-xs font-semibold hover:bg-[#293527] transition-colors cursor-pointer"
                  >
                    <Plus className="w-4 h-4" aria-hidden="true" />
                    <span>Publicar Primeiro Achadinho Raro</span>
                  </button>
                )}
              </div>
            )}
          </div>
        </section>

        {/* Catalog Section */}
        <section id="vitrine" className="max-w-[1200px] mx-auto px-4 sm:px-6 pt-2">
          {/* Admin Toolbar */}
          {isAdminMode && isAdmin && (
            <div className="mb-6 bg-[#FFFDF9] border border-[#C5A059] rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[#3B4A38]">
                  Painel da Administradora
                </p>
                <p className="text-xs text-[#666B62] mt-0.5">Conectada como {user?.email}</p>
              </div>
              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => openNewPecaModal('vestidos', '')}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#3B4A38] text-white text-xs font-semibold hover:bg-[#293527] transition-colors cursor-pointer"
                >
                  <Plus className="w-4 h-4" aria-hidden="true" />
                  <span>Adicionar Peça</span>
                </button>

                <button
                  type="button"
                  onClick={() => setIsVitrineManagerOpen(true)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-[#3B4A38] text-[#3B4A38] text-xs font-semibold hover:bg-[#F7F3EB] transition-colors cursor-pointer"
                >
                  <Images className="w-4 h-4" aria-hidden="true" />
                  <span>
                    Fotos da Vitrine ({activeVitrineSlides.length}/
                    {SCHEMA_LIMITS.VITRINE_MAX_SLIDES})
                  </span>
                </button>

                <label className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-[#3B4A38] text-[#3B4A38] text-xs font-semibold hover:bg-[#F7F3EB] transition-colors cursor-pointer">
                  <ImagePlus className="w-4 h-4" aria-hidden="true" />
                  <span>{isUploadingLogo ? 'Enviando logo...' : 'Trocar Logo'}</span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleLogoUpload}
                    disabled={isUploadingLogo}
                    hidden
                  />
                </label>

                <button
                  type="button"
                  onClick={handleSignOut}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#EAE2D3] text-[#293527] text-xs font-semibold hover:bg-[#E2D9C8] transition-colors cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Sair</span>
                </button>
              </div>
            </div>
          )}

          {/* Filter Bar & Search */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
            <div
              role="tablist"
              aria-label="Filtrar peças por categoria"
              className="flex items-center gap-1.5 overflow-x-auto pb-1 md:pb-0"
            >
              {FILTER_TABS.map((tab) => {
                const isActive = activeFilter === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => setActiveFilter(tab.id)}
                    className={`px-3.5 py-2 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                      isActive
                        ? 'bg-[#3B4A38] text-white'
                        : 'bg-[#FFFDF9] border border-[#E2D9C8] text-[#2D312B] hover:bg-[#EAE2D3]'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            <div className="relative w-full md:w-64 shrink-0">
              <Search
                className="w-4 h-4 text-[#666B62] absolute left-3.5 top-1/2 -translate-y-1/2"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Buscar peça ou tamanho..."
                aria-label="Buscar peça ou tamanho"
                className="w-full pl-9 pr-4 py-2 rounded-xl bg-[#FFFDF9] border border-[#E2D9C8] text-xs text-[#2D312B] placeholder:text-[#666B62] focus:outline-none focus:border-[#3B4A38]"
              />
            </div>
          </div>

          {/* Product Grid */}
          {isLoadingCatalog ? (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-5">
              {[1, 2, 3, 4].map((n) => (
                <div
                  key={n}
                  className="bg-[#FFFDF9] border border-[#E2D9C8] rounded-2xl overflow-hidden animate-pulse"
                >
                  <div className="aspect-[3/4] bg-[#EAE2D3]" />
                  <div className="p-4 space-y-2.5">
                    <div className="h-3 w-24 bg-[#EAE2D3] rounded" />
                    <div className="h-4 w-3/4 bg-[#EAE2D3] rounded" />
                    <div className="h-5 w-16 bg-[#EAE2D3] rounded" />
                  </div>
                </div>
              ))}
            </div>
          ) : filteredItems.length === 0 ? (
            <div className="bg-[#FFFDF9] border border-dashed border-[#E2D9C8] rounded-2xl p-10 text-center">
              <h2 className="font-serif text-2xl font-bold text-[#3B4A38] mb-2">
                {items.length === 0
                  ? 'Vitrine pronta para receber suas peças'
                  : 'Nenhuma peça encontrada neste filtro'}
              </h2>
              <p className="text-sm text-[#666B62] max-w-md mx-auto mb-5 leading-relaxed">
                {items.length === 0
                  ? 'Clique em Gerenciar Loja no topo, faça login com sua conta Google e toque em Adicionar Peça para subir fotos direto do celular.'
                  : 'Tente limpar a busca ou selecionar outra categoria acima.'}
              </p>
              {items.length === 0 && isAdminMode && isAdmin && (
                <button
                  type="button"
                  onClick={() => openNewPecaModal('vestidos', '')}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#3B4A38] text-white text-sm font-semibold hover:bg-[#293527] transition-colors cursor-pointer"
                >
                  <Plus className="w-4 h-4" aria-hidden="true" />
                  <span>Adicionar Primeira Peça</span>
                </button>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-5">
              {filteredItems.map((item) => (
                <ProductCard
                  key={item.id}
                  item={item}
                  isAdminMode={isAdminMode && isAdmin}
                  inBag={bagSelections.some((s) => s.pecaId === item.id)}
                  onToggleBag={handleToggleBag}
                  onOpenDetail={setDetailItem}
                  onToggleSold={handleToggleSold}
                  onTogglePartSold={handleTogglePartSold}
                  onEdit={(target) => {
                    setEditingItem(target);
                    setIsFormOpen(true);
                  }}
                  onRequestDelete={setDeletingItem}
                  onShareFeedback={showToast}
                />
              ))}
            </div>
          )}

          <InfoSection />
        </section>
      </main>

      <footer className="max-w-[1200px] mx-auto px-4 sm:px-6 pt-10 pb-4 text-center text-xs text-[#666B62] space-y-1">
        <p className="font-semibold text-[#3B4A38]">{STORE_INFO.brandFull}</p>
        <p>
          WhatsApp: {STORE_INFO.whatsappDisplay} · Compra Inteligente &amp; Moda Sustentável
        </p>
      </footer>

      {/* Compact Sticky WhatsApp CTA */}
      <a
        href={floatingWhatsLink}
        target="_blank"
        rel="noopener noreferrer"
        className="fixed bottom-4 right-4 z-30 inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-[#25D366] text-white text-xs sm:text-sm font-semibold shadow-md hover:bg-[#1EBE5B] transition-colors"
      >
        <MessageCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
        <span>WhatsApp</span>
      </a>

      {/* Modals & Drawer */}
      <PecaFormModal
        isOpen={isFormOpen}
        editingItem={editingItem}
        defaultCategory={formDefaultCategory}
        defaultBadgeText={formDefaultBadge}
        onClose={() => {
          setIsFormOpen(false);
          setEditingItem(null);
        }}
        onSave={handleSavePeca}
        onReauthGoogle={handleReauthGoogle}
      />

      <ProductDetailModal
        item={activeDetailItem}
        isAdminMode={isAdminMode && isAdmin}
        inBag={Boolean(activeDetailBagSelection)}
        initialSelectedPartIds={activeDetailBagSelection?.selectedPartIds}
        onClose={handleCloseDetailModal}
        onSaveBagSelection={handleSaveBagSelection}
        onRemoveFromBag={handleRemoveFromBag}
        onTogglePartSold={handleTogglePartSold}
        onShareFeedback={showToast}
      />

      <BagDrawer
        isOpen={isBagOpen}
        items={bagItems}
        onClose={() => setIsBagOpen(false)}
        onRemoveItem={handleRemoveFromBag}
        onClearBag={() => setBagSelections([])}
        onShareFeedback={showToast}
      />

      <ConfirmModal
        isOpen={Boolean(deletingItem)}
        title="Excluir peça da vitrine?"
        description={
          deletingItem
            ? `Tem certeza que deseja excluir "${deletingItem.title}"? Esta ação não pode ser desfeita.`
            : ''
        }
        isSubmitting={isDeleting}
        onCancel={() => setDeletingItem(null)}
        onConfirm={handleConfirmDelete}
      />

      <VitrineManagerModal
        isOpen={isVitrineManagerOpen}
        cloudSlides={cloudSlides}
        onClose={() => setIsVitrineManagerOpen(false)}
        onSaveSlide={handleSaveVitrineSlide}
        onRestoreDefaultSlide={handleRestoreDefaultVitrineSlide}
      />
    </div>
  );
}
