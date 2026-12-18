import { PdvConfig, Peca } from '../types';
import { getPecaAvailability, parseBrlPrice } from './media';

export type PdvWebhookEvent = 'piece.created' | 'piece.updated' | 'piece.sold';

export interface PdvSaleContext {
  paymentMethod?: string;
  customerName?: string;
}

export interface PdvWebhookResult {
  ok: boolean;
  skipped?: boolean;
  status?: number;
  message?: string;
}

export interface PdvOutboundRecord {
  externalId?: string;
  sku?: string;
  name?: string;
  status?: string;
  event?: string;
  partId?: string;
  partName?: string;
}

export function isValidPdvEndpointUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl.trim());
    if (parsed.protocol !== 'https:') return false;
    const host = parsed.hostname.toLowerCase();
    return host === 'calculadoracerebro.com.br' || host.endsWith('.calculadoracerebro.com.br');
  } catch {
    return false;
  }
}

function getFirstImageUrl(peca: Peca): string {
  const mediaList = Array.isArray(peca.media) ? peca.media : [];
  const firstImage = mediaList.find(
    (m) => m.type === 'image' && typeof m.src === 'string' && m.src.trim().length > 0,
  );
  return firstImage ? firstImage.src.trim() : '';
}

export function getPecaSku(peca: Peca): string {
  const explicit = (peca.sku || '').trim();
  if (explicit) return explicit;
  return peca.id.slice(0, 8).toUpperCase();
}

export function buildPdvWebhookPayload(
  storeId: string,
  event: PdvWebhookEvent,
  peca: Peca,
  saleInfo?: PdvSaleContext,
) {
  const availability = getPecaAvailability(peca);
  const resolvedSold = event === 'piece.sold' || availability.isFullySold;
  const remainingSum = availability.isPartiallySold
    ? availability.availableParts.reduce((acc, p) => acc + (parseBrlPrice(p.price) ?? 0), 0)
    : null;
  const salePriceNumber =
    remainingSum !== null && remainingSum > 0 ? remainingSum : (parseBrlPrice(peca.price) ?? 0);

  return {
    storeId: storeId.trim(),
    event,
    piece: {
      externalId: peca.id,
      sku: getPecaSku(peca),
      name: peca.title,
      size: peca.size,
      brand: (peca.brand || '').trim(),
      buyCost: parseBrlPrice(peca.buyCost || '') ?? 0,
      salePrice: salePriceNumber,
      status: resolvedSold ? 'sold' : 'available',
      paymentMethod: (saleInfo?.paymentMethod || 'pix').trim() || 'pix',
      customerName: (saleInfo?.customerName || '').trim(),
      imageUrl: getFirstImageUrl(peca),
    },
  };
}

export async function sendPdvWebhook(
  config: PdvConfig,
  event: PdvWebhookEvent,
  peca: Peca,
  saleInfo?: PdvSaleContext,
): Promise<PdvWebhookResult> {
  const token = config.pdvToken.trim();
  const storeId = config.storeId.trim();
  if (!token) {
    return {
      ok: false,
      skipped: true,
      message: 'Token X-Brecho-Token ainda não foi preenchido.',
    };
  }
  if (!storeId) {
    return {
      ok: false,
      skipped: true,
      message: 'ID da loja (storeId) não informado.',
    };
  }
  if (!isValidPdvEndpointUrl(config.webhookUrl)) {
    return {
      ok: false,
      message: 'URL do webhook do PDV inválida. Use https://calculadoracerebro.com.br/...',
    };
  }

  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), 12000);
  try {
    const payload = buildPdvWebhookPayload(storeId, event, peca, saleInfo);
    const response = await fetch(config.webhookUrl.trim(), {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Brecho-Token': token,
        'X-Brecho-Store': storeId,
      },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });

    if (!response.ok) {
      let serverMsg = '';
      try {
        const text = await response.text();
        if (text) {
          const parsed = JSON.parse(text) as { error?: string; message?: string };
          serverMsg = parsed.error || parsed.message || '';
        }
      } catch {
        // Ignore non-JSON error body
      }
      if (response.status === 401 || response.status === 403) {
        return {
          ok: false,
          status: response.status,
          message: 'Token X-Brecho-Token recusado pelo PDV. Gere/confira o token no app Calculadora Cérebro.',
        };
      }
      return {
        ok: false,
        status: response.status,
        message: serverMsg || `PDV respondeu com erro HTTP ${response.status}.`,
      };
    }

    return { ok: true, status: response.status };
  } catch (err) {
    if (err instanceof Error && err.name === 'AbortError') {
      return {
        ok: false,
        message: 'Tempo esgotado ao enviar para o Calculadora Cérebro PDV.',
      };
    }
    return {
      ok: false,
      message: 'Não foi possível conectar ao Calculadora Cérebro PDV agora.',
    };
  } finally {
    window.clearTimeout(timer);
  }
}

function normalizeText(val: unknown): string {
  return typeof val === 'string' ? val.trim() : '';
}

function extractOutboundArray(raw: unknown): unknown[] {
  if (Array.isArray(raw)) return raw;
  if (!raw || typeof raw !== 'object') return [];
  const obj = raw as Record<string, unknown>;
  const candidates = [
    obj.items,
    obj.sales,
    obj.pieces,
    obj.sold,
    obj.outbound,
    obj.events,
    obj.records,
    obj.data,
  ];
  for (const candidate of candidates) {
    if (Array.isArray(candidate)) return candidate;
  }
  return [];
}

function parseOutboundRecord(entry: unknown): PdvOutboundRecord | null {
  if (typeof entry === 'string') {
    const cleaned = entry.trim();
    return cleaned ? { externalId: cleaned, sku: cleaned, status: 'sold' } : null;
  }
  if (!entry || typeof entry !== 'object') return null;
  const obj = entry as Record<string, unknown>;
  const nested =
    obj.piece && typeof obj.piece === 'object' ? (obj.piece as Record<string, unknown>) : null;

  const externalId =
    normalizeText(obj.externalId) ||
    normalizeText(obj.pieceId) ||
    normalizeText(obj.docId) ||
    normalizeText(nested?.externalId) ||
    normalizeText(nested?.pieceId) ||
    normalizeText(nested?.id) ||
    normalizeText(obj.id);

  const sku =
    normalizeText(obj.sku) ||
    normalizeText(obj.codigoDaPeca) ||
    normalizeText(nested?.sku);

  const name =
    normalizeText(obj.name) ||
    normalizeText(obj.nomeDaPeca) ||
    normalizeText(obj.title) ||
    normalizeText(nested?.name);

  const status = normalizeText(obj.status) || normalizeText(nested?.status);
  const event = normalizeText(obj.event);
  const partId = normalizeText(obj.partId) || normalizeText(nested?.partId);
  const partName = normalizeText(obj.partName) || normalizeText(nested?.partName);

  if (!externalId && !sku && !name) return null;

  return {
    externalId: externalId || undefined,
    sku: sku || undefined,
    name: name || undefined,
    status: status || undefined,
    event: event || undefined,
    partId: partId || undefined,
    partName: partName || undefined,
  };
}

export async function fetchPdvOutboundSales(config: PdvConfig): Promise<{
  ok: boolean;
  records: PdvOutboundRecord[];
  message?: string;
}> {
  const token = config.pdvToken.trim();
  const storeId = config.storeId.trim();
  if (!token) {
    return {
      ok: false,
      records: [],
      message: 'Informe seu X-Brecho-Token nas configurações do PDV antes de sincronizar.',
    };
  }
  if (!storeId) {
    return {
      ok: false,
      records: [],
      message: 'ID da loja (storeId) não configurado.',
    };
  }
  if (!isValidPdvEndpointUrl(config.outboundUrl)) {
    return {
      ok: false,
      records: [],
      message: 'URL de baixas do PDV inválida. Use https://calculadoracerebro.com.br/...',
    };
  }

  const endpoint = new URL(config.outboundUrl.trim());
  endpoint.searchParams.set('storeId', storeId);

  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), 14000);
  try {
    const response = await fetch(endpoint.toString(), {
      method: 'GET',
      headers: {
        'X-Brecho-Token': token,
        'X-Brecho-Store': storeId,
      },
      signal: controller.signal,
    });

    if (!response.ok) {
      if (response.status === 401 || response.status === 403) {
        return {
          ok: false,
          records: [],
          message: 'Token X-Brecho-Token recusado pelo PDV. Confira o token nas configurações.',
        };
      }
      return {
        ok: false,
        records: [],
        message: `PDV retornou erro HTTP ${response.status} ao buscar baixas.`,
      };
    }

    const json = (await response.json()) as unknown;
    const rawItems = extractOutboundArray(json);
    const records = rawItems
      .map(parseOutboundRecord)
      .filter((r): r is PdvOutboundRecord => r !== null)
      .filter((r) => {
        const statusLower = (r.status || '').toLowerCase();
        const eventLower = (r.event || '').toLowerCase();
        if (statusLower === 'available' || eventLower === 'piece.available') {
          return false;
        }
        return true;
      });

    return { ok: true, records };
  } catch (err) {
    if (err instanceof Error && err.name === 'AbortError') {
      return {
        ok: false,
        records: [],
        message: 'Tempo esgotado ao consultar baixas no Calculadora Cérebro PDV.',
      };
    }
    return {
      ok: false,
      records: [],
      message: 'Erro de conexão ao consultar o Calculadora Cérebro PDV.',
    };
  } finally {
    window.clearTimeout(timer);
  }
}

export function matchPdvRecordToPeca(record: PdvOutboundRecord, catalog: Peca[]): Peca | null {
  if (record.externalId) {
    const byId = catalog.find((item) => item.id === record.externalId);
    if (byId) return byId;
  }

  if (record.sku) {
    const skuLower = record.sku.trim().toLowerCase();
    const bySku = catalog.find((item) => getPecaSku(item).toLowerCase() === skuLower);
    if (bySku) return bySku;
  }

  if (record.name) {
    const nameLower = record.name.trim().toLowerCase();
    const byName = catalog.find((item) => item.title.trim().toLowerCase() === nameLower);
    if (byName) return byName;
  }

  return null;
}
