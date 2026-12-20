import {
  DEFAULT_THEME_CONFIG,
  STORE_INFO,
  StorefrontConfig,
  StorefrontThemeConfig,
} from '../types';

const HEX_COLOR_RE = /^#[0-9a-fA-F]{6}$/;

export function normalizeHexColor(raw: unknown, fallback: string): string {
  if (typeof raw !== 'string') return fallback;
  const trimmed = raw.trim();
  return HEX_COLOR_RE.test(trimmed) ? trimmed.toUpperCase() : fallback;
}

export function resolveStorefrontTheme(raw?: Partial<StorefrontThemeConfig>): StorefrontThemeConfig {
  return {
    primary: normalizeHexColor(raw?.primary, DEFAULT_THEME_CONFIG.primary),
    primaryDark: normalizeHexColor(raw?.primaryDark, DEFAULT_THEME_CONFIG.primaryDark),
    accent: normalizeHexColor(raw?.accent, DEFAULT_THEME_CONFIG.accent),
    background: normalizeHexColor(raw?.background, DEFAULT_THEME_CONFIG.background),
    surface: normalizeHexColor(raw?.surface, DEFAULT_THEME_CONFIG.surface),
    text: normalizeHexColor(raw?.text, DEFAULT_THEME_CONFIG.text),
  };
}

export function applyStorefrontTheme(raw?: Partial<StorefrontThemeConfig>): void {
  if (typeof document === 'undefined') return;
  const theme = resolveStorefrontTheme(raw);
  const root = document.documentElement;
  root.style.setProperty('--color-oliva', theme.primary);
  root.style.setProperty('--color-oliva-escuro', theme.primaryDark);
  root.style.setProperty('--color-dourado', theme.accent);
  root.style.setProperty('--color-linho', theme.background);
  root.style.setProperty('--color-linho-card', theme.surface);
  root.style.setProperty('--color-texto', theme.text);

  const metaTheme = document.querySelector('meta[name="theme-color"]');
  if (metaTheme) {
    metaTheme.setAttribute('content', theme.primary);
  }
}

export function resolveStoreWhatsApp(config?: StorefrontConfig): {
  number: string;
  display: string;
} {
  const digits = (config?.contact?.whatsappNumber || '').replace(/\D+/g, '');
  const number = digits.length >= 10 && digits.length <= 15 ? digits : STORE_INFO.whatsappNumber;
  const display = (config?.contact?.whatsappDisplay || '').trim() || STORE_INFO.whatsappDisplay;
  return { number, display };
}
