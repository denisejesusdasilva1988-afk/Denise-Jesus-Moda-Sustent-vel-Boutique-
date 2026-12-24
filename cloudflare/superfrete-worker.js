/**
 * Cloudflare Worker gratuito para cotação REAL na SuperFrete (para usar junto com o GitHub Pages).
 *
 * Como configurar (sem colocar senha no código):
 * 1. Crie um Worker gratuito no painel da Cloudflare (Workers & Pages -> Create Worker).
 * 2. Cole este código no editor e clique em Deploy.
 * 3. Em Settings -> Variables and Secrets, adicione o SECRET:
 *    - SUPERFRETE_TOKEN = (cole seu NOVO token de produção da SuperFrete)
 * 4. (Opcional) Adicione variáveis normais:
 *    - SUPERFRETE_ORIGIN_CEP = 23510405
 *    - SUPERFRETE_USER_AGENT = ComprasInteligentePDV/1.0 (denisejesusdasilva1988@gmail.com)
 * 5. Copie a URL do Worker (ex: https://superfrete-proxy.seu-usuario.workers.dev)
 *    e informe na variável VITE_FRETE_API_URL ao compilar para o GitHub Pages.
 */

const ALLOWED_ORIGINS = new Set([
  'https://denisejesusdasilva1988-afk.github.io',
  'http://localhost:3000',
  'http://localhost:5173',
]);

const DEFAULT_ORIGIN_CEP = '23510405';
const SUPERFRETE_PROD_URL = 'https://api.superfrete.com/api/v0/calculator';
const SUPERFRETE_SANDBOX_URL = 'https://sandbox.superfrete.com/api/v0/calculator';

function buildCorsHeaders(origin) {
  const isAllowed = origin && (ALLOWED_ORIGINS.has(origin) || origin.endsWith('.run.app'));
  const headers = {
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    Vary: 'Origin',
  };
  if (isAllowed) {
    headers['Access-Control-Allow-Origin'] = origin;
  }
  return headers;
}

function normalizeCep(raw) {
  return typeof raw === 'string' ? raw.replace(/\D/g, '') : '';
}

function clampNumber(raw, fallback, min, max) {
  const num = Number(raw);
  if (!Number.isFinite(num)) return fallback;
  return Math.min(max, Math.max(min, num));
}

function estimatePackage(pieceCountRaw, weightRaw) {
  const pieceCount = Math.round(clampNumber(pieceCountRaw, 1, 1, 50));
  const fallbackWeight = Number(Math.min(30, Math.max(0.3, pieceCount * 0.35)).toFixed(2));
  const parsedWeight = Number(weightRaw);
  const weight =
    Number.isFinite(parsedWeight) && parsedWeight > 0
      ? Number(Math.min(30, Math.max(0.1, parsedWeight)).toFixed(2))
      : fallbackWeight;

  if (weight > 15) return { weight, height: 40, width: 45, length: 60 };
  if (weight > 8) return { weight, height: 30, width: 40, length: 50 };
  if (weight > 3) return { weight, height: 22, width: 32, length: 40 };
  if (weight > 1) {
    return {
      weight,
      height: Math.max(12, Math.min(40, 6 + pieceCount * 2)),
      width: 26,
      length: 32,
    };
  }
  return {
    weight,
    height: Math.min(60, Math.max(4, 2 + pieceCount * 3)),
    width: pieceCount <= 3 ? 20 : pieceCount <= 8 ? 26 : 32,
    length: pieceCount <= 3 ? 25 : pieceCount <= 8 ? 32 : 40,
  };
}

function jsonResponse(payload, status, corsHeaders) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      ...corsHeaders,
    },
  });
}

export default {
  async fetch(request, env) {
    const corsHeaders = buildCorsHeaders(request.headers.get('Origin') || '');

    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: corsHeaders });
    }

    if (request.method !== 'POST') {
      return jsonResponse({ ok: false, message: 'Use POST.' }, 405, corsHeaders);
    }

    const token = String(env.SUPERFRETE_TOKEN || '').trim();
    if (!token) {
      return jsonResponse(
        { ok: false, code: 'NOT_CONFIGURED', message: 'Configure o secret SUPERFRETE_TOKEN.' },
        503,
        corsHeaders,
      );
    }

    let body = {};
    try {
      body = await request.json();
    } catch {
      return jsonResponse({ ok: false, message: 'JSON inválido.' }, 400, corsHeaders);
    }

    const cepDestino = normalizeCep(body.cepDestino);
    if (!/^\d{8}$/.test(cepDestino)) {
      return jsonResponse(
        { ok: false, code: 'INVALID_CEP', message: 'Digite um CEP válido com 8 números.' },
        400,
        corsHeaders,
      );
    }

    const requestedWeight = Number(body.weight);
    if (Number.isFinite(requestedWeight) && requestedWeight > 30) {
      return jsonResponse(
        {
          ok: false,
          code: 'OVERWEIGHT',
          message:
            'O peso total passa de 30 kg (limite por envio nos Correios/SuperFrete). Chame no WhatsApp para combinar envio de fardo/atacado.',
        },
        400,
        corsHeaders,
      );
    }

    const originCep = normalizeCep(env.SUPERFRETE_ORIGIN_CEP || DEFAULT_ORIGIN_CEP);
    const defaults = estimatePackage(body.pieceCount, body.weight);
    const pkg = {
      height: Math.round(clampNumber(body.height, defaults.height, 1, 100)),
      width: Math.round(clampNumber(body.width, defaults.width, 11, 100)),
      length: Math.round(clampNumber(body.length, defaults.length, 16, 100)),
      weight: defaults.weight,
    };

    if (pkg.height + pkg.width + pkg.length > 200) {
      return jsonResponse(
        {
          ok: false,
          code: 'OVERSIZED',
          message:
            'A soma de comprimento + largura + altura passa de 200 cm (limite dos Correios/SuperFrete). Chame no WhatsApp para combinar o frete.',
        },
        400,
        corsHeaders,
      );
    }

    const isSandbox = String(env.SUPERFRETE_ENV || '').toLowerCase() === 'sandbox';
    const endpoint = isSandbox ? SUPERFRETE_SANDBOX_URL : SUPERFRETE_PROD_URL;
    const userAgent =
      String(env.SUPERFRETE_USER_AGENT || '').trim() ||
      'ComprasInteligentePDV/1.0 (denisejesusdasilva1988@gmail.com)';

    const res = await fetch(endpoint, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'User-Agent': userAgent,
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({
        from: { postal_code: /^\d{8}$/.test(originCep) ? originCep : DEFAULT_ORIGIN_CEP },
        to: { postal_code: cepDestino },
        services: '1,2,17,3,31',
        package: pkg,
      }),
    });

    if (!res.ok) {
      return jsonResponse(
        { ok: false, message: 'Não foi possível consultar a SuperFrete agora.' },
        502,
        corsHeaders,
      );
    }

    const raw = await res.json();
    const quotes = Array.isArray(raw)
      ? raw
          .filter((q) => q && !q.error && Number(q.custom_price ?? q.price) > 0)
          .map((q) => ({
            id: String(q.id ?? ''),
            name: String(q.name || 'Frete').trim(),
            company: String(q.company?.name || 'Transportadora').trim(),
            price: Number(Number(q.custom_price ?? q.price).toFixed(2)),
            deliveryTime:
              Number(q.custom_delivery_time ?? q.delivery_time) > 0
                ? Math.round(Number(q.custom_delivery_time ?? q.delivery_time))
                : null,
            deliveryRange:
              q.delivery_range && Number.isFinite(q.delivery_range.min)
                ? { min: Math.round(q.delivery_range.min), max: Math.round(q.delivery_range.max) }
                : null,
          }))
          .sort((a, b) => a.price - b.price)
      : [];

    return jsonResponse({ ok: true, originCep, cepDestino, quotes }, 200, corsHeaders);
  },
};
