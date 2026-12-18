import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Images,
  MessageCircle,
  Pencil,
  RotateCcw,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { SCHEMA_LIMITS, STORE_INFO, StorefrontConfig, VitrineSlide } from '../types';
import { buildWhatsAppLink } from '../utils/media';

interface HeroProps {
  logoUrl: string;
  availableCount: number;
  slides: VitrineSlide[];
  storefront: StorefrontConfig;
  isAdminMode: boolean;
  onOpenVitrineManager: () => void;
  onOpenStorefrontEditor: () => void;
  onToggleSlideSold: (slide: VitrineSlide) => void;
  onDeleteSlide: (slide: VitrineSlide) => void;
}

export const Hero: React.FC<HeroProps> = ({
  logoUrl,
  availableCount,
  slides,
  storefront,
  isAdminMode,
  onOpenVitrineManager,
  onOpenStorefrontEditor,
  onToggleSlideSold,
  onDeleteSlide,
}) => {
  const [logoError, setLogoError] = useState(false);
  const [activeSlideIdx, setActiveSlideIdx] = useState(0);
  const [brokenSlides, setBrokenSlides] = useState<Record<string, boolean>>({});
  const trackRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setLogoError(false);
  }, [logoUrl]);

  useEffect(() => {
    setBrokenSlides({});
  }, [slides]);

  useEffect(() => {
    if (activeSlideIdx >= slides.length && slides.length > 0) {
      setActiveSlideIdx(0);
    }
  }, [slides.length, activeSlideIdx]);

  const scrollToSlide = (targetIdx: number) => {
    if (slides.length === 0) return;
    const bounded = (targetIdx + slides.length) % slides.length;
    setActiveSlideIdx(bounded);
    const el = trackRef.current;
    if (el) {
      el.scrollTo({
        left: bounded * el.clientWidth,
        behavior: 'smooth',
      });
    }
  };

  const handleTrackScroll = () => {
    const el = trackRef.current;
    if (!el || el.clientWidth === 0) return;
    const idx = Math.round(el.scrollLeft / el.clientWidth);
    if (idx >= 0 && idx < slides.length && idx !== activeSlideIdx) {
      setActiveSlideIdx(idx);
    }
  };

  const currentSlide = slides[activeSlideIdx] || slides[0];

  const generalWhatsLink = buildWhatsAppLink(
    STORE_INFO.whatsappNumber,
    'Olá Denise! Vim pela vitrine do brechó e quero ver as peças disponíveis.',
  );

  const highlightLeft = storefront.promoHighlightLeft.trim();
  const highlightRight = storefront.promoHighlightRight.trim();
  const hasHighlight = Boolean(highlightLeft || highlightRight);

  return (
    <section id="topo" className="max-w-[1200px] mx-auto px-4 sm:px-6 pt-5 sm:pt-7 pb-6">
      <div className="bg-[#FFFDF9] border border-[#E2D9C8] rounded-2xl overflow-hidden">
        <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
          {/* Editorial Copy & Brand Mark */}
          <div className="lg:col-span-6 p-6 sm:p-10 lg:p-12 flex flex-col justify-between gap-6">
            <div>
              <div className="flex items-center gap-4 mb-6">
                <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl bg-white border border-[#E2D9C8] overflow-hidden shrink-0 flex items-center justify-center p-1">
                  {!logoError ? (
                    <img
                      src={logoUrl}
                      alt={`Logomarca ${storefront.brandName}`}
                      referrerPolicy="no-referrer"
                      onError={() => setLogoError(true)}
                      className="w-full h-full object-contain rounded-xl"
                    />
                  ) : (
                    <div className="w-full h-full rounded-xl bg-[#F7F3EB] flex items-center justify-center font-serif text-2xl font-bold text-[#3B4A38]">
                      DJ
                    </div>
                  )}
                </div>
                <div>
                  {storefront.heroEyebrow.trim() && (
                    <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#3B4A38]">
                      {storefront.heroEyebrow}
                    </p>
                  )}
                  <p className="text-sm text-[#666B62] mt-1">
                    {storefront.heroLocation}
                    {availableCount > 0 && (
                      <>
                        {storefront.heroLocation.trim() ? ' · ' : ''}
                        <span className="tabular-nums font-medium text-[#293527]">
                          {availableCount} disponíveis
                        </span>
                      </>
                    )}
                  </p>
                </div>
              </div>

              <h1 className="font-serif text-[clamp(2.1rem,3.6vw,3.35rem)] leading-[1.08] font-bold text-[#293527] text-balance mb-4">
                {storefront.heroTitle}
              </h1>

              {storefront.heroSubtitle.trim() && (
                <p className="text-[15px] sm:text-base text-[#666B62] leading-relaxed max-w-xl">
                  {storefront.heroSubtitle}
                </p>
              )}
            </div>

            <div id="destaque-kit" className="space-y-5">
              {hasHighlight && (
                <div className="bg-[#FBF5F6] border border-[#F4D0D6] rounded-xl px-4 py-3 text-sm text-[#293527] flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                    {highlightLeft && (
                      <span className="font-bold text-[#3B4A38]">{highlightLeft}</span>
                    )}
                    {highlightLeft && highlightRight && (
                      <span aria-hidden="true" className="text-[#C5A059]">
                        ·
                      </span>
                    )}
                    {highlightRight && <span className="font-semibold">{highlightRight}</span>}
                  </div>
                  {isAdminMode && (
                    <button
                      type="button"
                      onClick={onOpenStorefrontEditor}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-[#C5A059] text-[#3B4A38] text-[11px] font-semibold hover:bg-[#F7F3EB] cursor-pointer shrink-0"
                    >
                      <Pencil className="w-3 h-3" aria-hidden="true" />
                      <span>Editar 4+1</span>
                    </button>
                  )}
                </div>
              )}

              <div className="flex flex-wrap items-center gap-3">
                <a
                  href="#vitrine"
                  className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-[#3B4A38] text-white text-sm font-semibold hover:bg-[#293527] transition-colors whitespace-nowrap"
                >
                  <Sparkles className="w-4 h-4" aria-hidden="true" />
                  <span>Explorar Vitrine</span>
                </a>
                <a
                  href={generalWhatsLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-[#25D366] text-white text-sm font-semibold hover:bg-[#1EBE5B] transition-colors whitespace-nowrap"
                >
                  <MessageCircle className="w-4 h-4" aria-hidden="true" />
                  <span>Falar no WhatsApp</span>
                </a>
                {isAdminMode && (
                  <button
                    type="button"
                    onClick={onOpenStorefrontEditor}
                    className="inline-flex items-center justify-center gap-1.5 px-4 py-3 rounded-xl border border-[#C5A059] bg-[#F7F3EB] text-[#293527] text-xs font-semibold hover:bg-[#EAE2D3] transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Editar Textos da Capa</span>
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Horizontal Showcase Carousel (up to 10 items sliding sideways) */}
          <div className="lg:col-span-6 bg-[#F7F3EB] border-t lg:border-t-0 lg:border-l border-[#E2D9C8] p-4 sm:p-6 flex flex-col justify-center gap-3">
            <div className="relative w-full aspect-square max-w-[520px] mx-auto rounded-2xl overflow-hidden bg-[#FFFDF9] border border-[#E2D9C8]">
              {slides.length > 0 ? (
                <div
                  ref={trackRef}
                  onScroll={handleTrackScroll}
                  className="w-full h-full flex overflow-x-auto snap-x snap-mandatory scroll-smooth [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
                >
                  {slides.map((slide) => (
                    <div
                      key={slide.id}
                      className="w-full h-full shrink-0 snap-center relative bg-[#F7F3EB]"
                    >
                      {!brokenSlides[slide.id] ? (
                        <img
                          src={slide.imageUrl}
                          alt={slide.caption || 'Destaque da vitrine Denise Jesus'}
                          referrerPolicy="no-referrer"
                          onError={() =>
                            setBrokenSlides((prev) => ({ ...prev, [slide.id]: true }))
                          }
                          className={`w-full h-full object-contain ${
                            slide.sold ? 'opacity-75' : ''
                          }`}
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center p-8 text-center bg-[#EAE2D3] text-[#3B4A38] font-serif text-xl">
                          Denise Jesus — Garimpo &amp; Brechó
                        </div>
                      )}

                      {slide.badgeText && slide.badgeText.trim().length > 0 && (
                        <span className="absolute top-3 left-3 z-10 px-3 py-1 rounded-lg bg-[#293527]/90 text-[#F7E7C4] border border-[#C5A059] text-xs font-bold tracking-wide">
                          {slide.badgeText}
                        </span>
                      )}

                      {slide.sold && (
                        <div className="absolute inset-0 bg-[#293527]/55 flex items-center justify-center pointer-events-none z-20">
                          <span className="bg-[#991B1B] text-white font-bold text-base tracking-[0.16em] px-5 py-2 rounded-lg border-2 border-white -rotate-6">
                            VENDIDO
                          </span>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <div className="w-full h-full flex items-center justify-center p-8 text-center bg-[#EAE2D3] text-[#3B4A38] font-serif text-xl">
                  Denise Jesus — Garimpo &amp; Brechó
                </div>
              )}

              {slides.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={() => scrollToSlide(activeSlideIdx - 1)}
                    aria-label="Destaque anterior"
                    className="absolute left-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-[#293527]/80 text-white flex items-center justify-center hover:bg-[#293527] transition-colors cursor-pointer z-30"
                  >
                    <ChevronLeft className="w-5 h-5" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => scrollToSlide(activeSlideIdx + 1)}
                    aria-label="Próximo destaque"
                    className="absolute right-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-[#293527]/80 text-white flex items-center justify-center hover:bg-[#293527] transition-colors cursor-pointer z-30"
                  >
                    <ChevronRight className="w-5 h-5" aria-hidden="true" />
                  </button>
                </>
              )}
            </div>

            {/* Dots + caption + admin controls */}
            <div className="max-w-[520px] w-full mx-auto flex flex-col items-center gap-2">
              <div className="flex items-center justify-center gap-2 text-xs text-[#666B62] font-medium">
                {slides.length > 0 && (
                  <span className="tabular-nums text-[#3B4A38] font-semibold">
                    {activeSlideIdx + 1}/{slides.length}
                  </span>
                )}
                {currentSlide?.caption && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="line-clamp-1">{currentSlide.caption}</span>
                  </>
                )}
              </div>

              {slides.length > 1 && (
                <div className="flex items-center gap-1.5 flex-wrap justify-center" role="tablist" aria-label="Destaques da vitrine">
                  {slides.map((slide, idx) => (
                    <button
                      key={slide.id}
                      type="button"
                      role="tab"
                      aria-selected={idx === activeSlideIdx}
                      aria-label={`Ver destaque ${idx + 1}`}
                      onClick={() => scrollToSlide(idx)}
                      className={`h-2 rounded-full transition-all cursor-pointer ${
                        idx === activeSlideIdx
                          ? 'w-6 bg-[#3B4A38]'
                          : 'w-2 bg-[#C5A059]/60 hover:bg-[#3B4A38]/60'
                      }`}
                    />
                  ))}
                </div>
              )}

              {isAdminMode && (
                <div className="mt-1 flex flex-wrap items-center justify-center gap-2">
                  <button
                    type="button"
                    onClick={onOpenVitrineManager}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg border border-[#3B4A38] bg-[#FFFDF9] text-[#3B4A38] text-xs font-semibold hover:bg-[#3B4A38] hover:text-white transition-colors cursor-pointer"
                  >
                    <Images className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>
                      Gerenciar Vitrine ({slides.length}/{SCHEMA_LIMITS.VITRINE_MAX_SLIDES})
                    </span>
                  </button>

                  {currentSlide && (
                    <>
                      <button
                        type="button"
                        onClick={() => onToggleSlideSold(currentSlide)}
                        className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer transition-colors ${
                          currentSlide.sold
                            ? 'bg-[#DCFCE7] text-[#166534] border-[#22C55E]'
                            : 'bg-[#FEF3C7] text-[#92400E] border-[#F59E0B]'
                        }`}
                      >
                        {currentSlide.sold ? (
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
                        onClick={() => onDeleteSlide(currentSlide)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#FEE2E2] text-[#991B1B] border border-[#FCA5A5] text-xs font-semibold hover:bg-[#FECACA] cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Excluir Foto</span>
                      </button>
                    </>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
