import 'dotenv/config';
import express from 'express';
import type { Request, Response } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const HOST = '0.0.0.0';
const DEFAULT_ORIGIN_CEP = '23510405';
const SUPERFRETE_PROD_URL = 'https://api.superfrete.com/api/v0/calculator';
const SUPERFRETE_SANDBOX_URL = 'https://sandbox.superfrete.com/api/v0/calculator';

function normalizeCep(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  return raw.replace(/\D/g, '');
}

function clampNumber(raw: unknown, fallback: number, min: number, max: number): number {
  const num = Number(raw);
  if (!Number.isFinite(num)) return fallback;
  return Math.min(max, Math.max(min, num));
}

function estimatePackageDimensions(pieceCountRaw: unknown, weightRaw: unknown) {
  const pieceCount = Math.round(clampNumber(pieceCountRaw, 1, 1, 50));
  const fallbackWeight = Number(Math.min(30, Math.max(0.3, pieceCount * 0.35)).toFixed(2));
  const parsedWeight = Number(weightRaw);
  const weight =
    Number.isFinite(parsedWeight) && parsedWeight > 0
      ? Number(Math.min(30, Math.max(0.1, parsedWeight)).toFixed(2))
      : fallbackWeight;

  if (weight > 15) return { height: 40, width: 45, length: 60, weight };
  if (weight > 8) return { height: 30, width: 40, length: 50, weight };
  if (weight > 3) return { height: 22, width: 32, length: 40, weight };
  if (weight > 1) return { height: Math.max(12, Math.min(40, 6 + pieceCount * 2)), width: 26, length: 32, weight };

  const height = Math.min(60, Math.max(4, 2 + pieceCount * 3));
  const width = pieceCount <= 3 ? 20 : pieceCount <= 8 ? 26 : 32;
  const length = pieceCount <= 3 ? 25 : pieceCount <= 8 ? 32 : 40;
  return { height, width, length, weight };
}

interface RawSuperFreteQuote {
  id?: number | string;
  name?: string;
  price?: number | string;
  custom_price?: number | string;
  delivery_time?: number | string;
  custom_delivery_time?: number | string;
  delivery_range?: { min?: number; max?: number };
  company?: { name?: string };
  error?: string;
}

function sanitizeQuotes(raw: unknown) {
  if (!Array.isArray(raw)) return [];
  const quotes = [];
  for (const item of raw as RawSuperFreteQuote[]) {
    if (!item || typeof item !== 'object' || item.error) continue;
    const rawPrice = item.custom_price ?? item.price;
    const price = Number(rawPrice);
    if (!Number.isFinite(price) || price <= 0) continue;
    const deliveryTime = Number(item.custom_delivery_time ?? item.delivery_time);
    quotes.push({
      id: String(item.id ?? ''),
      name: typeof item.name === 'string' ? item.name.trim() : 'Frete',
      company:
        typeof item.company?.name === 'string' ? item.company.name.trim() : 'Transportadora',
      price: Number(price.toFixed(2)),
      deliveryTime: Number.isFinite(deliveryTime) && deliveryTime > 0 ? Math.round(deliveryTime) : null,
      deliveryRange:
        item.delivery_range &&
        Number.isFinite(item.delivery_range.min) &&
        Number.isFinite(item.delivery_range.max)
          ? {
              min: Math.round(Number(item.delivery_range.min)),
              max: Math.round(Number(item.delivery_range.max)),
            }
          : null,
    });
  }
  quotes.sort((a, b) => a.price - b.price);
  return quotes;
}

async function createServer() {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '16kb' }));

  app.post('/api/frete', async (req: Request, res: Response) => {
    const token = (process.env.SUPERFRETE_TOKEN || '').trim();
    if (!token) {
      res.status(503).json({
        ok: false,
        code: 'NOT_CONFIGURED',
        message:
          'O cálculo automático pela SuperFrete ainda aguarda a chave secreta no servidor. Você pode concluir o pedido no WhatsApp para confirmar o frete.',
      });
      return;
    }

    const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<
      string,
      unknown
    >;
    const cepDestino = normalizeCep(body.cepDestino);
    if (!/^\d{8}$/.test(cepDestino)) {
      res.status(400).json({
        ok: false,
        code: 'INVALID_CEP',
        message: 'Digite um CEP válido com 8 números.',
      });
      return;
    }

    const requestedWeight = Number(body.weight);
    if (Number.isFinite(requestedWeight) && requestedWeight > 30) {
      res.status(400).json({
        ok: false,
        code: 'OVERWEIGHT',
        message:
          'O peso total passa de 30 kg (limite por envio nos Correios/SuperFrete). Chame no WhatsApp para combinar envio de fardo/atacado.',
      });
      return;
    }

    const envOrigin = normalizeCep(process.env.SUPERFRETE_ORIGIN_CEP || DEFAULT_ORIGIN_CEP);
    const requestedOrigin = normalizeCep(body.originCep);
    const originCep = /^\d{8}$/.test(requestedOrigin)
      ? requestedOrigin
      : /^\d{8}$/.test(envOrigin)
        ? envOrigin
        : DEFAULT_ORIGIN_CEP;

    const defaults = estimatePackageDimensions(body.pieceCount, body.weight);
    const pkg = {
      height: Math.round(clampNumber(body.height, defaults.height, 1, 100)),
      width: Math.round(clampNumber(body.width, defaults.width, 11, 100)),
      length: Math.round(clampNumber(body.length, defaults.length, 16, 100)),
      weight: defaults.weight,
    };

    if (pkg.height + pkg.width + pkg.length > 200) {
      res.status(400).json({
        ok: false,
        code: 'OVERSIZED',
        message:
          'A soma de comprimento + largura + altura passa de 200 cm (limite dos Correios/SuperFrete). Chame no WhatsApp para combinar o frete.',
      });
      return;
    }

    const isSandbox = (process.env.SUPERFRETE_ENV || '').trim().toLowerCase() === 'sandbox';
    const endpoint = isSandbox ? SUPERFRETE_SANDBOX_URL : SUPERFRETE_PROD_URL;
    const userAgent =
      (process.env.SUPERFRETE_USER_AGENT || '').trim() ||
      'ComprasInteligentePDV/1.0 (denisejesusdasilva1988@gmail.com)';

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 12000);

    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'User-Agent': userAgent,
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({
          from: { postal_code: originCep },
          to: { postal_code: cepDestino },
          services: '1,2,17,3,31',
          package: pkg,
        }),
        signal: controller.signal,
      });

      if (!response.ok) {
        if (response.status === 401 || response.status === 403) {
          res.status(502).json({
            ok: false,
            code: 'AUTH_FAILED',
            message:
              'A SuperFrete recusou o token configurado no servidor. Confira se o token é de produção.',
          });
          return;
        }
        res.status(502).json({
          ok: false,
          code: 'UPSTREAM_ERROR',
          message: 'Não foi possível consultar a SuperFrete agora. Tente novamente em instantes.',
        });
        return;
      }

      const data = (await response.json()) as unknown;
      const quotes = sanitizeQuotes(data);
      if (quotes.length === 0) {
        res.status(200).json({
          ok: true,
          originCep,
          cepDestino,
          quotes: [],
          message:
            'Nenhuma opção automática disponível para este CEP. Confirme o frete pelo WhatsApp.',
        });
        return;
      }

      res.status(200).json({
        ok: true,
        originCep,
        cepDestino,
        quotes,
      });
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') {
        res.status(504).json({
          ok: false,
          code: 'TIMEOUT',
          message: 'Tempo esgotado ao consultar a SuperFrete. Tente novamente.',
        });
        return;
      }
      res.status(502).json({
        ok: false,
        code: 'NETWORK_ERROR',
        message: 'Erro de conexão com a SuperFrete. Tente novamente em instantes.',
      });
    } finally {
      clearTimeout(timeout);
    }
  });

  if (process.env.NODE_ENV === 'production') {
    const distDir = path.resolve(__dirname, 'dist');
    const indexHtml = path.join(distDir, 'index.html');
    app.use(express.static(distDir));
    app.use((req: Request, res: Response) => {
      if (req.path.startsWith('/api/')) {
        res.status(404).json({ ok: false, message: 'Rota não encontrada.' });
        return;
      }
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(404).send('Build not found.');
      }
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, HOST, () => {
    console.log(`Compras Inteligente PDV server listening on http://${HOST}:${PORT}`);
  });
}

void createServer();
