import React, { useState } from 'react';
import {
  Bell,
  BellRing,
  Download,
  ExternalLink,
  Megaphone,
  MessageCircle,
  Pencil,
  Send,
  Share2,
  X,
} from 'lucide-react';
import { Comunicado, StorefrontCommunityConfig } from '../types';
import { usePWAInstall } from '../utils/pushNotifications';

interface CommunityPushSectionProps {
  community: StorefrontCommunityConfig;
  latestComunicado: Comunicado | null;
  pushPermission: NotificationPermission | 'unsupported';
  isPushActive: boolean;
  isAdminMode: boolean;
  onActivatePush: () => Promise<void>;
  onTestPush: () => Promise<void>;
  onOpenEditor: () => void;
  onOpenPushComposer: () => void;
}

export const CommunityPushSection: React.FC<CommunityPushSectionProps> = ({
  community,
  latestComunicado,
  pushPermission,
  isPushActive,
  isAdminMode,
  onActivatePush,
  onTestPush,
  onOpenEditor,
  onOpenPushComposer,
}) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);
  const [isActivating, setIsActivating] = useState(false);

  if (!community.enabled && !isAdminMode) {
    return null;
  }

  const handlePushClick = async () => {
    setIsActivating(true);
    try {
      if (isPushActive) {
        await onTestPush();
      } else {
        await onActivatePush();
      }
    } finally {
      setIsActivating(false);
    }
  };

  const tagLabel =
    latestComunicado?.tag === 'novidades'
      ? 'Novidades da Semana'
      : latestComunicado?.tag === 'promocao'
        ? 'Promoção'
        : 'Comunicado Brechó D.J';

  return (
    <section
      id="comunidade-vip"
      aria-label="Grupo VIP WhatsApp, Facebook e Notificações Push"
      className={`max-w-[1200px] mx-auto px-4 sm:px-6 pb-8 ${
        !community.enabled ? 'opacity-65' : ''
      }`}
    >
      <div className="bg-[#FFFDF9] border border-[#E2D9C8] rounded-2xl p-5 sm:p-7 space-y-5">
        {/* Header */}
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            {community.eyebrow.trim() && (
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#3B4A38] mb-1">
                {community.eyebrow}
              </p>
            )}
            <h2 className="font-serif text-xl sm:text-2xl font-bold text-[#293527]">
              {community.title || 'Brechó D.J · Loja do 10 — Grupo VIP, Facebook & Avisos'}
            </h2>
          </div>

          {isAdminMode && (
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={onOpenPushComposer}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#3B4A38] text-white text-xs font-semibold hover:bg-[#293527] transition-colors cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Enviar Push / Comunicado</span>
              </button>

              <button
                type="button"
                onClick={onOpenEditor}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[#C5A059] bg-[#F7F3EB] text-[#3B4A38] text-xs font-semibold hover:bg-[#EAE2D3] transition-colors cursor-pointer"
              >
                <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Editar Redes &amp; VIP</span>
              </button>
            </div>
          )}
        </div>

        {/* Latest Announcement Strip */}
        {latestComunicado && (
          <div className="bg-[#FBF5F6] border border-[#F4D0D6] rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-start gap-2.5 min-w-0">
              <Megaphone className="w-4 h-4 text-[#991B1B] shrink-0 mt-0.5" aria-hidden="true" />
              <div className="min-w-0">
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#991B1B]">
                  {tagLabel} · Aviso Recente
                </p>
                <p className="text-xs sm:text-sm font-bold text-[#293527]">
                  {latestComunicado.title}
                </p>
                <p className="text-xs text-[#666B62] leading-relaxed">{latestComunicado.body}</p>
              </div>
            </div>

            {latestComunicado.targetHash && (
              <a
                href={latestComunicado.targetHash}
                className="px-3.5 py-2 rounded-lg bg-[#3B4A38] text-white text-xs font-semibold hover:bg-[#293527] whitespace-nowrap shrink-0"
              >
                Conferir Agora
              </a>
            )}
          </div>
        )}

        {/* 3 Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* Card 1: WhatsApp VIP Group */}
          <div className="bg-[#F7F3EB] border border-[#E2D9C8] rounded-xl p-5 flex flex-col justify-between gap-4">
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-[#166534] font-bold text-sm">
                <MessageCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                <h3>{community.whatsappGroupTitle || 'Grupo do WhatsApp VIP'}</h3>
              </div>
              <p className="text-xs text-[#666B62] leading-relaxed">
                {community.whatsappGroupDesc}
              </p>
            </div>

            {community.whatsappGroupUrl.trim() && (
              <a
                href={community.whatsappGroupUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#25D366] text-white text-xs font-semibold hover:bg-[#1EBE5B] transition-colors"
              >
                <MessageCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Entrar no Grupo VIP</span>
                <ExternalLink className="w-3.5 h-3.5 shrink-0 opacity-85" aria-hidden="true" />
              </a>
            )}
          </div>

          {/* Card 2: Official Facebook Page */}
          <div className="bg-[#F7F3EB] border border-[#E2D9C8] rounded-xl p-5 flex flex-col justify-between gap-4">
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-[#1D4ED8] font-bold text-sm">
                <Share2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                <h3>{community.facebookPageTitle || 'Facebook · Denise Jesus Brechó DJ'}</h3>
              </div>
              <p className="text-xs text-[#666B62] leading-relaxed">
                {community.facebookPageDesc}
              </p>
            </div>

            {community.facebookPageUrl.trim() && (
              <a
                href={community.facebookPageUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#1877F2] text-white text-xs font-semibold hover:bg-[#1465D1] transition-colors"
              >
                <span>Seguir Página no Facebook</span>
                <ExternalLink className="w-3.5 h-3.5 shrink-0 opacity-85" aria-hidden="true" />
              </a>
            )}
          </div>

          {/* Card 3: Browser Push Notifications + Install App */}
          <div className="bg-[#F7F3EB] border border-[#C5A059] rounded-xl p-5 flex flex-col justify-between gap-4">
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-[#3B4A38] font-bold text-sm">
                {isPushActive ? (
                  <BellRing className="w-4 h-4 shrink-0 text-[#166534]" aria-hidden="true" />
                ) : (
                  <Bell className="w-4 h-4 shrink-0" aria-hidden="true" />
                )}
                <h3>{community.pushTitle || 'Notificações Push · Brechó D.J'}</h3>
              </div>
              <p className="text-xs text-[#666B62] leading-relaxed">{community.pushDesc}</p>
            </div>

            <div className="space-y-2">
              <button
                type="button"
                onClick={handlePushClick}
                disabled={isActivating || pushPermission === 'denied'}
                className={`w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer disabled:opacity-60 ${
                  isPushActive
                    ? 'bg-[#DCFCE7] border border-[#22C55E] text-[#166534] hover:bg-[#BBF7D0]'
                    : 'bg-[#3B4A38] text-white hover:bg-[#293527]'
                }`}
              >
                {isPushActive ? (
                  <BellRing className="w-4 h-4 shrink-0" aria-hidden="true" />
                ) : (
                  <Bell className="w-4 h-4 shrink-0" aria-hidden="true" />
                )}
                <span>
                  {isActivating
                    ? 'Ativando avisos...'
                    : pushPermission === 'denied'
                      ? 'Avisos Bloqueados no Navegador'
                      : isPushActive
                        ? 'Avisos Ativos · Testar Push'
                        : 'Ativar Notificações Push'}
                </span>
              </button>

              {!isInstalled && isInstallable && (
                <button
                  type="button"
                  onClick={() => void install()}
                  className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl border border-[#3B4A38] bg-white text-[#3B4A38] text-xs font-semibold hover:bg-[#EAE2D3] transition-colors cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Instalar App Brechó D.J</span>
                </button>
              )}

              {!isInstalled && !isInstallable && isIOS && (
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(true)}
                  className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl border border-[#E2D9C8] bg-white text-[#293527] text-xs font-semibold hover:bg-[#EAE2D3] transition-colors cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Instalar no iPhone para Push</span>
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {showIOSGuide && (
        <div
          className="fixed inset-0 z-50 bg-black/55 backdrop-blur-[2px] flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="ios-install-title"
        >
          <div className="bg-[#FFFDF9] border border-[#E2D9C8] rounded-2xl max-w-sm w-full p-6 space-y-4">
            <div className="flex items-center justify-between gap-3">
              <h3 id="ios-install-title" className="font-serif text-xl font-bold text-[#3B4A38]">
                Instalar App no iPhone / iPad
              </h3>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                aria-label="Fechar instruções"
                className="p-1.5 rounded-lg text-[#666B62] hover:bg-[#F7F3EB] cursor-pointer"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
            <p className="text-xs text-[#2D312B] leading-relaxed">
              1. No Safari, toque no botão <strong>Compartilhar</strong>.<br />
              2. Role até encontrar <strong>Adicionar à Tela de Início</strong>.<br />
              3. Abra o ícone <strong>Brechó D.J</strong> na tela inicial e toque em{' '}
              <strong>Ativar Notificações Push</strong>.
            </p>
            <button
              type="button"
              onClick={() => setShowIOSGuide(false)}
              className="w-full py-2.5 rounded-xl bg-[#3B4A38] text-white text-xs font-semibold hover:bg-[#293527] cursor-pointer"
            >
              Entendi
            </button>
          </div>
        </div>
      )}
    </section>
  );
};
