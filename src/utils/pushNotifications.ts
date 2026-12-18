import { useEffect, useState } from 'react';

const PUSH_OPTIN_KEY = 'brecho_dj_push_enabled';
const LAST_SEEN_COMUNICADO_KEY = 'brecho_dj_last_seen_comunicado';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

const getBaseUrl = (): string => {
  const base = import.meta.env.BASE_URL || './';
  return base.endsWith('/') ? base : `${base}/`;
};

export const isPushSupported = (): boolean =>
  typeof window !== 'undefined' && 'Notification' in window;

export const getNotificationPermission = (): NotificationPermission | 'unsupported' => {
  if (!isPushSupported()) return 'unsupported';
  return Notification.permission;
};

export const isPushOptedIn = (): boolean => {
  if (typeof window === 'undefined') return false;
  try {
    return (
      window.localStorage.getItem(PUSH_OPTIN_KEY) === '1' &&
      getNotificationPermission() === 'granted'
    );
  } catch {
    return false;
  }
};

export const registerBrechoServiceWorker = async (): Promise<ServiceWorkerRegistration | null> => {
  if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) {
    return null;
  }
  try {
    const swUrl = `${getBaseUrl()}sw.js`;
    const reg = await navigator.serviceWorker.register(swUrl);
    return reg;
  } catch {
    return null;
  }
};

export const triggerStoreNotification = async (
  title: string,
  body: string,
  targetHash = '#vitrine',
): Promise<boolean> => {
  if (!isPushSupported() || Notification.permission !== 'granted') {
    return false;
  }
  const iconUrl = `${getBaseUrl()}pwa-192x192.png`;
  const options: NotificationOptions = {
    body,
    icon: iconUrl,
    badge: iconUrl,
    tag: 'brecho-dj-aviso',
    data: { url: targetHash.startsWith('#') ? `./${targetHash}` : './#vitrine' },
  };

  try {
    const reg = await registerBrechoServiceWorker();
    if (reg && 'showNotification' in reg) {
      await reg.showNotification(title, options);
      return true;
    }
  } catch {
    // Fallback to Notification constructor below
  }

  try {
    const notif = new Notification(title, options);
    notif.onclick = () => {
      window.focus();
      if (targetHash.startsWith('#')) {
        window.location.hash = targetHash;
      }
      notif.close();
    };
    return true;
  } catch {
    return false;
  }
};

export const requestPushPermissionAndSubscribe = async (): Promise<{
  ok: boolean;
  permission: NotificationPermission | 'unsupported';
  message: string;
}> => {
  if (!isPushSupported()) {
    return {
      ok: false,
      permission: 'unsupported',
      message:
        'Este navegador não suporta notificações push. Entre no Grupo VIP do WhatsApp para receber tudo em primeira mão!',
    };
  }

  try {
    const permission = await Notification.requestPermission();
    if (permission === 'granted') {
      try {
        window.localStorage.setItem(PUSH_OPTIN_KEY, '1');
      } catch {
        // Ignore storage quota error
      }
      await triggerStoreNotification(
        'Brechó D.J · Loja do 10 — Denise Jesus',
        'Notificações ativadas! Você será avisada das Novidades da Semana e comunicados.',
        '#vitrine',
      );
      return {
        ok: true,
        permission,
        message: 'Notificações push ativadas para Novidades da Semana e Comunicados!',
      };
    }

    if (permission === 'denied') {
      return {
        ok: false,
        permission,
        message:
          'Notificações bloqueadas no navegador. Libere nas configurações do site (ícone do cadeado) ou entre no Grupo VIP do WhatsApp.',
      };
    }

    return {
      ok: false,
      permission,
      message: 'Permissão de notificações não foi confirmada.',
    };
  } catch {
    return {
      ok: false,
      permission: getNotificationPermission(),
      message: 'Não foi possível ativar notificações neste dispositivo.',
    };
  }
};

export const getLastSeenComunicadoId = (): string | null => {
  if (typeof window === 'undefined') return null;
  try {
    return window.localStorage.getItem(LAST_SEEN_COMUNICADO_KEY);
  } catch {
    return null;
  }
};

export const setLastSeenComunicadoId = (id: string): void => {
  if (typeof window === 'undefined' || !id) return;
  try {
    window.localStorage.setItem(LAST_SEEN_COMUNICADO_KEY, id);
  } catch {
    // Ignore storage error
  }
};

export function usePWAInstall() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isInstalled, setIsInstalled] = useState(false);
  const [isIOS, setIsIOS] = useState(false);

  useEffect(() => {
    const isStandalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as unknown as { standalone?: boolean }).standalone === true;
    setIsInstalled(isStandalone);

    const ua = window.navigator.userAgent.toLowerCase();
    setIsIOS(/iphone|ipad|ipod/.test(ua));

    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };
    const handleAppInstalled = () => {
      setIsInstalled(true);
      setDeferredPrompt(null);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('appinstalled', handleAppInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('appinstalled', handleAppInstalled);
    };
  }, []);

  const install = async () => {
    if (!deferredPrompt) return false;
    await deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === 'accepted') {
      setIsInstalled(true);
      setDeferredPrompt(null);
      return true;
    }
    return false;
  };

  return {
    isInstallable: Boolean(deferredPrompt),
    isInstalled,
    isIOS,
    install,
  };
}
