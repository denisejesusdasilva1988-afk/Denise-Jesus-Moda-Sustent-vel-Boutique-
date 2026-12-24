export interface ShippingQuote {
  id: string;
  name: string;
  company: string;
  price: number;
  deliveryTime: number | null;
  deliveryRange: { min: number; max: number } | null;
}

export interface ShippingQuoteResult {
  ok: boolean;
  originCep?: string;
  cepDestino?: string;
  quotes: ShippingQuote[];
  message?: string;
}

export interface FreteConfig {
  enabled: boolean;
  originCep: string;
  proxyUrl: string;
}

export const DEFAULT_STORE_ORIGIN_CEP = '23510405';

export const DEFAULT_FLAGSHIP_FRETE_CONFIG: FreteConfig = {
  enabled: true,
  originCep: DEFAULT_STORE_ORIGIN_CEP,
  proxyUrl: '',
};

export const DEFAULT_PARTNER_FRETE_CONFIG: FreteConfig = {
  enabled: false,
  originCep: '',
  proxyUrl: '',
};

export function formatCep(raw: string): string {
  const digits = raw.replace(/\D/g, '').slice(0, 8);
  if (digits.length <= 5) return digits;
  return `${digits.slice(0, 5)}-${digits.slice(5)}`;
}

export function normalizeCepDigits(raw: string): string {
  return raw.replace(/\D/g, '');
}

export function formatBrlCurrency(value: number): string {
  return value.toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  });
}

export function isValidHttpsProxyUrl(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed) return false;
  if (trimmed.length > 300) return false;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export function resolveFreteEndpoint(options: {
  isFlagship: boolean;
  proxyUrl?: string;
}): string | null {
  const customProxy = (options.proxyUrl || '').trim();
  if (customProxy && isValidHttpsProxyUrl(customProxy)) {
    return customProxy;
  }
  const envProxy = (import.meta.env.VITE_FRETE_API_URL || '').trim();
  if (options.isFlagship) {
    if (envProxy && (envProxy.startsWith('https://') || envProxy.startsWith('http://localhost'))) {
      return envProxy;
    }
    return '/api/frete';
  }
  // Partner store without its own HTTPS proxy never uses flagship's token/endpoint
  return null;
}

export async function calculateSuperFrete(params: {
  cepDestino: string;
  pieceCount: number;
  weightKg?: number;
  lengthCm?: number;
  widthCm?: number;
  heightCm?: number;
  originCep?: string;
  proxyUrl?: string;
  isFlagship?: boolean;
}): Promise<ShippingQuoteResult> {
  const cepDigits = normalizeCepDigits(params.cepDestino);
  if (!/^\d{8}$/.test(cepDigits)) {
    return {
      ok: false,
      quotes: [],
      message: 'Digite um CEP válido com 8 números.',
    };
  }

  if (typeof params.weightKg === 'number' && Number.isFinite(params.weightKg) && params.weightKg > 30) {
    return {
      ok: false,
      quotes: [],
      message:
        'O peso total passa de 30 kg (limite por envio nos Correios/SuperFrete). Envie seu CEP pelo WhatsApp para combinar frete de fardo/atacado.',
    };
  }

  const safeLength =
    typeof params.lengthCm === 'number' && Number.isFinite(params.lengthCm) && params.lengthCm > 0
      ? Math.round(Math.max(16, Math.min(100, params.lengthCm)))
      : undefined;
  const safeWidth =
    typeof params.widthCm === 'number' && Number.isFinite(params.widthCm) && params.widthCm > 0
      ? Math.round(Math.max(11, Math.min(100, params.widthCm)))
      : undefined;
  const safeHeight =
    typeof params.heightCm === 'number' && Number.isFinite(params.heightCm) && params.heightCm > 0
      ? Math.round(Math.max(1, Math.min(100, params.heightCm)))
      : undefined;

  if (safeLength && safeWidth && safeHeight && safeLength + safeWidth + safeHeight > 200) {
    return {
      ok: false,
      quotes: [],
      message:
        'A soma de comprimento + largura + altura passa de 200 cm (limite dos Correios/SuperFrete). Combine o frete de fardo pelo WhatsApp.',
    };
  }

  const isFlagship = params.isFlagship !== false;
  const endpoint = resolveFreteEndpoint({
    isFlagship,
    proxyUrl: params.proxyUrl,
  });

  if (!endpoint) {
    return {
      ok: false,
      quotes: [],
      message:
        'Esta loja ainda não conectou o servidor próprio da SuperFrete. Envie seu CEP pelo WhatsApp para confirmar o valor do envio.',
    };
  }

  const originDigits = normalizeCepDigits(
    params.originCep || (isFlagship ? DEFAULT_STORE_ORIGIN_CEP : ''),
  );
  const safeWeight =
    typeof params.weightKg === 'number' && Number.isFinite(params.weightKg) && params.weightKg > 0
      ? Number(Math.max(0.1, Math.min(30, params.weightKg)).toFixed(2))
      : undefined;
  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), 14000);

  try {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        cepDestino: cepDigits,
        pieceCount: Math.max(1, Math.min(50, Math.round(params.pieceCount || 1))),
        ...(safeWeight ? { weight: safeWeight } : {}),
        ...(safeLength ? { length: safeLength } : {}),
        ...(safeWidth ? { width: safeWidth } : {}),
        ...(safeHeight ? { height: safeHeight } : {}),
        originCep: /^\d{8}$/.test(originDigits) ? originDigits : undefined,
      }),
      signal: controller.signal,
    });

    const contentType = response.headers.get('content-type') || '';
    if (!contentType.includes('application/json')) {
      return {
        ok: false,
        quotes: [],
        message:
          'O servidor de frete ainda não está ativo neste endereço. Conclua o pedido no WhatsApp para confirmar o valor do envio.',
      };
    }

    const data = (await response.json()) as {
      ok?: boolean;
      originCep?: string;
      cepDestino?: string;
      quotes?: ShippingQuote[];
      message?: string;
    };

    if (!response.ok || !data.ok) {
      return {
        ok: false,
        quotes: [],
        message:
          data.message ||
          'Não foi possível calcular o frete agora. Confirme o valor pelo WhatsApp.',
      };
    }

    return {
      ok: true,
      originCep: data.originCep,
      cepDestino: data.cepDestino,
      quotes: Array.isArray(data.quotes) ? data.quotes : [],
      message: data.message,
    };
  } catch (err) {
    if (err instanceof Error && err.name === 'AbortError') {
      return {
        ok: false,
        quotes: [],
        message: 'Tempo esgotado ao calcular o frete. Tente novamente.',
      };
    }
    return {
      ok: false,
      quotes: [],
      message:
        'Não foi possível conectar ao cálculo de frete agora. Você pode confirmar pelo WhatsApp.',
    };
  } finally {
    window.clearTimeout(timeout);
  }
}

export function buildMerchantWorkerCode(originCep: string, storeName: string): string {
  const cleanCep = normalizeCepDigits(originCep) || '00000000';
  const safeAgentName =
    storeName
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-zA-Z0-9]/g, '')
      .slice(0, 28) || 'MinhaLoja';

  return `// Worker gratuito da loja ${safeAgentName} para SuperFrete (sem expor seu token!)
// Em Settings -> Variables and Secrets, crie o SECRET: SUPERFRETE_TOKEN
export default {
  async fetch(request, env) {
    const origin = request.headers.get('Origin') || '';
    const allowed = origin.endsWith('.run.app') || origin.endsWith('.github.io') || origin.startsWith('http://localhost');
    const cors = {
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
      'Vary': 'Origin',
      ...(allowed ? { 'Access-Control-Allow-Origin': origin } : {}),
    };
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
    if (request.method !== 'POST') return new Response(JSON.stringify({ ok: false, message: 'Use POST.' }), { status: 405, headers: { 'Content-Type': 'application/json', ...cors } });

    const token = String(env.SUPERFRETE_TOKEN || '').trim();
    if (!token) return new Response(JSON.stringify({ ok: false, message: 'Configure o secret SUPERFRETE_TOKEN.' }), { status: 503, headers: { 'Content-Type': 'application/json', ...cors } });

    const body = await request.json().catch(() => ({}));
    const cepDestino = String(body.cepDestino || '').replace(/\\D/g, '');
    if (!/^\\d{8}$/.test(cepDestino)) return new Response(JSON.stringify({ ok: false, message: 'CEP inválido.' }), { status: 400, headers: { 'Content-Type': 'application/json', ...cors } });

    const rawWeight = Number(body.weight);
    if (Number.isFinite(rawWeight) && rawWeight > 30) {
      return new Response(JSON.stringify({ ok: false, message: 'Peso acima de 30 kg: combine envio de fardo/atacado pelo WhatsApp.' }), { status: 400, headers: { 'Content-Type': 'application/json', ...cors } });
    }
    const pieceCount = Math.min(50, Math.max(1, Math.round(Number(body.pieceCount) || 1)));
    const weight = Number.isFinite(rawWeight) && rawWeight > 0
      ? Number(Math.min(30, Math.max(0.1, rawWeight)).toFixed(2))
      : Number(Math.min(30, Math.max(0.3, pieceCount * 0.35)).toFixed(2));
    const defaults = weight > 15
      ? { weight, height: 40, width: 45, length: 60 }
      : weight > 8
        ? { weight, height: 30, width: 40, length: 50 }
        : weight > 3
          ? { weight, height: 22, width: 32, length: 40 }
          : weight > 1
            ? { weight, height: Math.max(12, Math.min(40, 6 + pieceCount * 2)), width: 26, length: 32 }
            : {
                weight,
                height: Math.min(60, Math.max(4, 2 + pieceCount * 3)),
                width: pieceCount <= 3 ? 20 : pieceCount <= 8 ? 26 : 32,
                length: pieceCount <= 3 ? 25 : pieceCount <= 8 ? 32 : 40,
              };
    const clampDim = (v, fb, mn, mx) => { const n = Number(v); return Number.isFinite(n) && n > 0 ? Math.round(Math.min(mx, Math.max(mn, n))) : fb; };
    const pkg = {
      weight: defaults.weight,
      height: clampDim(body.height, defaults.height, 1, 100),
      width: clampDim(body.width, defaults.width, 11, 100),
      length: clampDim(body.length, defaults.length, 16, 100),
    };
    if (pkg.height + pkg.width + pkg.length > 200) {
      return new Response(JSON.stringify({ ok: false, message: 'A soma de comprimento + largura + altura passa de 200 cm. Combine envio pelo WhatsApp.' }), { status: 400, headers: { 'Content-Type': 'application/json', ...cors } });
    }

    const res = await fetch('https://api.superfrete.com/api/v0/calculator', {
      method: 'POST',
      headers: {
        Authorization: 'Bearer ' + token,
        'User-Agent': '${safeAgentName}/1.0 (contato@loja.com)',
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({
        from: { postal_code: '${cleanCep}' },
        to: { postal_code: cepDestino },
        services: '1,2,17,3,31',
        package: pkg,
      }),
    });

    if (!res.ok) return new Response(JSON.stringify({ ok: false, message: 'Erro ao consultar SuperFrete.' }), { status: 502, headers: { 'Content-Type': 'application/json', ...cors } });
    const raw = await res.json();
    const quotes = Array.isArray(raw)
      ? raw
          .filter((q) => q && !q.error && Number(q.custom_price ?? q.price) > 0)
          .map((q) => ({
            id: String(q.id ?? ''),
            name: String(q.name || 'Frete').trim(),
            company: String(q.company?.name || 'Transportadora').trim(),
            price: Number(Number(q.custom_price ?? q.price).toFixed(2)),
            deliveryTime: Number(q.custom_delivery_time ?? q.delivery_time) > 0 ? Math.round(Number(q.custom_delivery_time ?? q.delivery_time)) : null,
            deliveryRange: null,
          }))
          .sort((a, b) => a.price - b.price)
      : [];

    return new Response(JSON.stringify({ ok: true, originCep: '${cleanCep}', cepDestino, quotes }), { status: 200, headers: { 'Content-Type': 'application/json', ...cors } });
  },
};`;
}
