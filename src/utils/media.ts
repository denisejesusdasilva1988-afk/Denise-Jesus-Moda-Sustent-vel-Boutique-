import {
  isAdminEmailAddress,
  Peca,
  PecaMeasurements,
  PecaPart,
  SCHEMA_LIMITS,
  SizeStockItem,
  STORE_INFO,
} from '../types';

function renderDrawableToTargetDataUrl(
  source: CanvasImageSource,
  rawWidth: number,
  rawHeight: number,
  maxDimension: number,
  initialQuality: number,
  targetMaxChars: number,
): string {
  const safeRawWidth = Math.max(1, rawWidth || maxDimension);
  const safeRawHeight = Math.max(1, rawHeight || maxDimension);
  let width = safeRawWidth;
  let height = safeRawHeight;
  if (width > maxDimension || height > maxDimension) {
    if (width > height) {
      height = Math.round((height * maxDimension) / width);
      width = maxDimension;
    } else {
      width = Math.round((width * maxDimension) / height);
      height = maxDimension;
    }
  }

  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, width);
  canvas.height = Math.max(1, height);
  try {
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Navegador não suporta processamento de imagem.');
    }
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(source, 0, 0, canvas.width, canvas.height);

    let quality = initialQuality;
    let dataUrl = canvas.toDataURL('image/jpeg', quality);

    while (dataUrl.length > targetMaxChars && quality > 0.36) {
      quality = Math.max(0.36, quality - 0.1);
      dataUrl = canvas.toDataURL('image/jpeg', quality);
    }

    const fallbackDims = [600, 480, 380, 300, 240];
    for (const dim of fallbackDims) {
      if (dataUrl.length <= targetMaxChars) break;
      const curMax = Math.max(canvas.width, canvas.height);
      if (curMax <= dim && quality <= 0.42) continue;
      const nextMax = Math.min(curMax, dim);
      const scale = nextMax / curMax;
      const smallCanvas = document.createElement('canvas');
      smallCanvas.width = Math.max(1, Math.round(canvas.width * scale));
      smallCanvas.height = Math.max(1, Math.round(canvas.height * scale));
      try {
        const smallCtx = smallCanvas.getContext('2d');
        if (smallCtx) {
          smallCtx.fillStyle = '#FFFFFF';
          smallCtx.fillRect(0, 0, smallCanvas.width, smallCanvas.height);
          smallCtx.drawImage(canvas, 0, 0, smallCanvas.width, smallCanvas.height);
          for (const q of [0.62, 0.5, 0.4]) {
            dataUrl = smallCanvas.toDataURL('image/jpeg', q);
            if (dataUrl.length <= targetMaxChars) break;
          }
        }
      } finally {
        smallCanvas.width = 0;
        smallCanvas.height = 0;
      }
    }

    if (dataUrl.length > SCHEMA_LIMITS.MEDIA_SRC_MAX_CHARS) {
      throw new Error('A imagem continuou muito grande após compressão. Tente outra foto.');
    }

    return dataUrl;
  } finally {
    canvas.width = 0;
    canvas.height = 0;
  }
}

function withTimeout<T>(promise: Promise<T>, ms: number, timeoutMessage: string): Promise<T> {
  return new Promise((resolve, reject) => {
    const timer = window.setTimeout(() => {
      reject(new Error(timeoutMessage));
    }, ms);
    promise.then(
      (value) => {
        window.clearTimeout(timer);
        resolve(value);
      },
      (err) => {
        window.clearTimeout(timer);
        reject(err);
      },
    );
  });
}

function loadImageElement(src: string, errorMessage: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(errorMessage));
    img.src = src;
  });
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Não foi possível ler a imagem selecionada.'));
    reader.onload = () => resolve(String(reader.result || ''));
    reader.readAsDataURL(file);
  });
}

export async function compressImageToDataUrl(
  file: File,
  maxDimension = 860,
  initialQuality = 0.76,
  targetMaxChars = 84000,
): Promise<string> {
  if (!file || file.size === 0) {
    throw new Error('Arquivo de imagem vazio ou indisponível no aparelho.');
  }

  // 1. Prefer createImageBitmap (respects EXIF orientation & releases decoded RAM cleanly)
  if (typeof createImageBitmap === 'function') {
    let bitmap: ImageBitmap | null = null;
    try {
      bitmap = await withTimeout(
        createImageBitmap(file),
        12000,
        'Tempo esgotado ao abrir a foto.',
      );
      return renderDrawableToTargetDataUrl(
        bitmap,
        bitmap.width,
        bitmap.height,
        maxDimension,
        initialQuality,
        targetMaxChars,
      );
    } catch {
      // Fall through to HTMLImageElement + ObjectURL / FileReader
    } finally {
      if (bitmap && typeof bitmap.close === 'function') {
        bitmap.close();
      }
    }
  }

  // 2. ObjectURL fallback with timeout
  if (typeof URL !== 'undefined' && typeof URL.createObjectURL === 'function') {
    const objectUrl = URL.createObjectURL(file);
    try {
      const img = await withTimeout(
        loadImageElement(objectUrl, 'Falha ao carregar imagem via URL local.'),
        12000,
        'Tempo esgotado ao carregar a imagem.',
      );
      return renderDrawableToTargetDataUrl(
        img,
        img.naturalWidth || img.width,
        img.naturalHeight || img.height,
        maxDimension,
        initialQuality,
        targetMaxChars,
      );
    } catch {
      // Fall through to FileReader
    } finally {
      URL.revokeObjectURL(objectUrl);
    }
  }

  // 3. FileReader fallback with timeout
  const rawDataUrl = await withTimeout(
    readFileAsDataUrl(file),
    12000,
    'Tempo esgotado ao ler a foto do aparelho.',
  );
  const img = await withTimeout(
    loadImageElement(rawDataUrl, 'Arquivo de imagem inválido ou formato não suportado.'),
    12000,
    'Tempo esgotado ao processar a foto.',
  );
  return renderDrawableToTargetDataUrl(
    img,
    img.naturalWidth || img.width,
    img.naturalHeight || img.height,
    maxDimension,
    initialQuality,
    targetMaxChars,
  );
}

export async function shrinkImageDataUrl(
  dataUrl: string,
  maxDimension = 720,
  targetMaxChars = 48000,
): Promise<string> {
  if (!dataUrl.startsWith('data:image/') || dataUrl.length <= targetMaxChars) {
    return dataUrl;
  }
  return new Promise((resolve) => {
    let settled = false;
    const timer = window.setTimeout(() => {
      if (!settled) {
        settled = true;
        resolve(dataUrl);
      }
    }, 10000);
    const finish = (val: string) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      resolve(val);
    };
    const img = new Image();
    img.onerror = () => finish(dataUrl);
    img.onload = () => {
      try {
        finish(
          renderDrawableToTargetDataUrl(
            img,
            img.naturalWidth || img.width,
            img.naturalHeight || img.height,
            maxDimension,
            0.68,
            targetMaxChars,
          ),
        );
      } catch {
        finish(dataUrl);
      }
    };
    img.src = dataUrl;
  });
}

export interface VideoCompressionResult {
  dataUrl: string;
  trimmed: boolean;
  originalDurationSec: number;
  usedDurationSec: number;
}

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Não foi possível ler o arquivo de vídeo.'));
    reader.onload = () => resolve(String(reader.result));
    reader.readAsDataURL(blob);
  });
}

function pickSupportedVideoMimeTypes(): (string | undefined)[] {
  if (typeof MediaRecorder === 'undefined' || typeof MediaRecorder.isTypeSupported !== 'function') {
    return [undefined];
  }
  const candidates = [
    'video/webm;codecs=vp8',
    'video/webm',
    'video/webm;codecs=vp9',
    'video/mp4;codecs=avc1',
    'video/mp4',
  ];
  const supported = candidates.filter((type) => {
    try {
      return MediaRecorder.isTypeSupported(type);
    } catch {
      return false;
    }
  });
  return [...supported, undefined];
}

function createSafeMediaRecorder(
  stream: MediaStream,
  videoBitsPerSecond: number,
): { recorder: MediaRecorder; mimeType?: string } {
  const types = pickSupportedVideoMimeTypes();
  for (const mimeType of types) {
    try {
      const recorder = mimeType
        ? new MediaRecorder(stream, { mimeType, videoBitsPerSecond })
        : new MediaRecorder(stream, { videoBitsPerSecond });
      return { recorder, mimeType };
    } catch {
      // Try next codec candidate
    }
  }
  return { recorder: new MediaRecorder(stream) };
}

async function transcodeVideoClip(
  file: File,
  options: {
    maxDimension: number;
    maxDurationSec: number;
    targetBytes: number;
    fps: number;
    onProgress?: (percent: number) => void;
  },
): Promise<VideoCompressionResult> {
  if (typeof MediaRecorder === 'undefined') {
    throw new Error(
      'Este navegador não permite compactar vídeo direto. Cole um link do YouTube, Instagram Reels ou Google Drive abaixo.',
    );
  }

  const objectUrl = URL.createObjectURL(file);
  const video = document.createElement('video');
  video.muted = true;
  video.defaultMuted = true;
  video.playsInline = true;
  video.setAttribute('muted', '');
  video.setAttribute('playsinline', 'true');
  video.preload = 'auto';
  video.style.cssText =
    'position:fixed;right:0;bottom:0;width:2px;height:2px;opacity:0.01;pointer-events:none;z-index:-1;';
  document.body.appendChild(video);
  video.src = objectUrl;

  let stream: MediaStream | null = null;
  const canvas = document.createElement('canvas');

  try {
    await new Promise<void>((resolve, reject) => {
      let settled = false;
      const timer = window.setTimeout(() => {
        if (!settled) {
          settled = true;
          reject(
            new Error(
              'Demorou muito para abrir este vídeo. Tente um clipe mais curto ou cole o link do Reels / YouTube / Google Drive abaixo.',
            ),
          );
        }
      }, 15000);

      const finish = () => {
        if (settled) return;
        if (video.readyState >= 2 || (video.videoWidth > 0 && video.videoHeight > 0)) {
          settled = true;
          window.clearTimeout(timer);
          resolve();
        }
      };

      video.onloadeddata = finish;
      video.oncanplay = finish;
      video.onerror = () => {
        if (settled) return;
        settled = true;
        window.clearTimeout(timer);
        reject(
          new Error(
            'Não foi possível ler o formato desse vídeo no celular. Dica: poste no Instagram Reels, YouTube ou Google Drive e cole o link abaixo.',
          ),
        );
      };
    });

    const rawWidth = video.videoWidth || 360;
    const rawHeight = video.videoHeight || 640;
    const scale = Math.min(1, options.maxDimension / Math.max(rawWidth, rawHeight));
    const width = Math.max(2, Math.round(rawWidth * scale) & ~1);
    const height = Math.max(2, Math.round(rawHeight * scale) & ~1);

    canvas.width = width;
    canvas.height = height;

    const captureFn =
      (canvas as HTMLCanvasElement & { captureStream?: (fps?: number) => MediaStream })
        .captureStream ||
      (canvas as HTMLCanvasElement & { mozCaptureStream?: (fps?: number) => MediaStream })
        .mozCaptureStream;

    if (typeof captureFn !== 'function') {
      throw new Error(
        'Este aparelho não permite compactar vídeo direto pelo navegador. Cole um link do YouTube, Reels ou Google Drive abaixo.',
      );
    }

    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Não foi possível preparar o processador de vídeo.');
    }

    const rawDuration =
      Number.isFinite(video.duration) && video.duration > 0
        ? video.duration
        : options.maxDurationSec;
    const usedDurationSec = Math.min(rawDuration, options.maxDurationSec);
    const trimmed = rawDuration > options.maxDurationSec + 0.35;

    stream = captureFn.call(canvas, options.fps);
    const videoBitsPerSecond = Math.max(
      110000,
      Math.min(360000, Math.floor((options.targetBytes * 8) / Math.max(usedDurationSec, 2))),
    );

    const { recorder, mimeType } = createSafeMediaRecorder(stream, videoBitsPerSecond);

    const chunks: Blob[] = [];
    recorder.ondataavailable = (ev) => {
      if (ev.data && ev.data.size > 0) {
        chunks.push(ev.data);
      }
    };

    const recordedBlobPromise = new Promise<Blob>((resolve, reject) => {
      recorder.onstop = () => {
        const finalType = mimeType || chunks[0]?.type || 'video/webm';
        resolve(new Blob(chunks, { type: finalType }));
      };
      recorder.onerror = () =>
        reject(
          new Error(
            'Não foi possível gravar a versão leve deste vídeo. Tente usar um link do Reels, YouTube ou Google Drive.',
          ),
        );
    });

    try {
      if (video.currentTime > 0.05) {
        video.currentTime = 0;
      }
    } catch {
      // Ignore seek error on unseekable streams
    }
    ctx.fillStyle = '#000000';
    ctx.fillRect(0, 0, width, height);
    ctx.drawImage(video, 0, 0, width, height);

    try {
      recorder.start(250);
    } catch {
      recorder.start();
    }

    try {
      await video.play();
    } catch {
      if (recorder.state !== 'inactive') {
        recorder.stop();
      }
      throw new Error(
        'O navegador bloqueou a leitura automática deste vídeo. Tente enviar novamente ou cole o link do Reels, YouTube ou Google Drive abaixo.',
      );
    }

    const startTime = performance.now();
    const maxMs = usedDurationSec * 1000;
    let stopped = false;
    let drawnFrames = 1;

    const stopRecording = () => {
      if (stopped) return;
      stopped = true;
      video.pause();
      if (recorder.state !== 'inactive') {
        try {
          recorder.stop();
        } catch {
          // Ignore stop race
        }
      }
    };

    await new Promise<void>((resolve) => {
      const safetyTimer = window.setTimeout(() => {
        stopRecording();
        resolve();
      }, maxMs + 450);

      let lastDraw = 0;
      const frameInterval = 1000 / options.fps;

      const tick = (now: number) => {
        if (stopped) {
          window.clearTimeout(safetyTimer);
          resolve();
          return;
        }
        const elapsed = now - startTime;
        if (elapsed >= maxMs || video.ended) {
          options.onProgress?.(95);
          window.clearTimeout(safetyTimer);
          stopRecording();
          resolve();
          return;
        }

        if (now - lastDraw >= frameInterval * 0.8) {
          ctx.drawImage(video, 0, 0, width, height);
          drawnFrames += 1;
          lastDraw = now;
        }

        options.onProgress?.(Math.min(92, Math.max(5, Math.round((elapsed / maxMs) * 92))));
        requestAnimationFrame(tick);
      };

      requestAnimationFrame(tick);
    });

    const recordedBlob = await recordedBlobPromise;
    if (recordedBlob.size < 1000 || drawnFrames < 2) {
      throw new Error(
        'Não foi possível gerar o vídeo neste aparelho. Dica: suba o vídeo no Instagram Reels, YouTube ou Google Drive e cole o link abaixo.',
      );
    }

    options.onProgress?.(98);
    const dataUrl = await blobToDataUrl(recordedBlob);
    options.onProgress?.(100);

    return {
      dataUrl,
      trimmed,
      originalDurationSec: rawDuration,
      usedDurationSec,
    };
  } finally {
    canvas.width = 0;
    canvas.height = 0;
    video.pause();
    video.removeAttribute('src');
    video.load();
    video.remove();
    if (stream) {
      stream.getTracks().forEach((track) => track.stop());
    }
    URL.revokeObjectURL(objectUrl);
  }
}

export async function compressVideoToDataUrl(
  file: File,
  onProgress?: (percent: number) => void,
): Promise<VideoCompressionResult> {
  // Fast path if the user already picked a compact video under ~500 KB (keeps original audio!)
  if (file.size <= 500 * 1024) {
    onProgress?.(50);
    const directUrl = await blobToDataUrl(file);
    if (directUrl.length <= SCHEMA_LIMITS.MEDIA_SRC_MAX_CHARS) {
      onProgress?.(100);
      return {
        dataUrl: directUrl,
        trimmed: false,
        originalDurationSec: 0,
        usedDurationSec: 0,
      };
    }
  }

  onProgress?.(4);
  const firstPass = await transcodeVideoClip(file, {
    maxDimension: 420,
    maxDurationSec: 20,
    targetBytes: 380000,
    fps: 15,
    onProgress,
  });

  if (firstPass.dataUrl.length <= 640000) {
    return firstPass;
  }

  // Fallback pass for dense footage so up to 15s stays comfortably inside a single media doc
  onProgress?.(5);
  const compactPass = await transcodeVideoClip(file, {
    maxDimension: 320,
    maxDurationSec: 15,
    targetBytes: 260000,
    fps: 12,
    onProgress,
  });

  if (compactPass.dataUrl.length > SCHEMA_LIMITS.MEDIA_SRC_MAX_CHARS) {
    throw new Error(
      'Este vídeo continuou pesado após a compactação. Envie um clipe de até 15 segundos ou cole o link do YouTube, Reels ou Google Drive abaixo.',
    );
  }

  return compactPass;
}

export type ParsedVideoSource =
  | { kind: 'native'; src: string }
  | { kind: 'embed'; provider: string; embedUrl: string; externalUrl: string }
  | { kind: 'external'; provider: string; externalUrl: string };

export function normalizeVideoUrlInput(rawInput: string): string | null {
  const trimmed = rawInput.trim();
  if (!trimmed) return null;

  // Extract first http(s) URL if pasted alongside share text from Instagram/YouTube/TikTok
  const urlMatch = trimmed.match(/https?:\/\/[^\s]+/i);
  let candidate = urlMatch ? urlMatch[0].replace(/[),.;]+$/, '') : trimmed;

  if (!/^https?:\/\//i.test(candidate) && !candidate.startsWith('data:')) {
    if (/^(www\.)?(youtu\.be|youtube\.com|instagram\.com|drive\.google\.com|tiktok\.com|vm\.tiktok\.com|vimeo\.com|fb\.watch|facebook\.com)\//i.test(candidate)) {
      candidate = `https://${candidate}`;
    }
  }

  return isValidMediaUrl(candidate) ? candidate : null;
}

export function parseVideoSource(src: string): ParsedVideoSource {
  const trimmed = src.trim();
  if (trimmed.startsWith('data:video/')) {
    return { kind: 'native', src: trimmed };
  }

  try {
    const parsed = new URL(trimmed);
    const host = parsed.hostname.replace(/^www\./, '').toLowerCase();
    const path = parsed.pathname;

    if (/\.(mp4|webm|mov|m4v|ogg)$/i.test(path)) {
      return { kind: 'native', src: trimmed };
    }

    // YouTube & YouTube Shorts
    if (host === 'youtu.be' || host.endsWith('youtube.com')) {
      let videoId = '';
      if (host === 'youtu.be') {
        videoId = path.split('/').filter(Boolean)[0] || '';
      } else if (path.startsWith('/shorts/')) {
        videoId = path.split('/')[2] || '';
      } else if (path.startsWith('/embed/')) {
        videoId = path.split('/')[2] || '';
      } else {
        videoId = parsed.searchParams.get('v') || '';
      }
      if (videoId && /^[a-zA-Z0-9_-]{6,20}$/.test(videoId)) {
        return {
          kind: 'embed',
          provider: 'YouTube',
          embedUrl: `https://www.youtube.com/embed/${videoId}?playsinline=1&rel=0`,
          externalUrl: trimmed,
        };
      }
    }

    // Google Drive
    if (host === 'drive.google.com') {
      const fileMatch = path.match(/\/file\/d\/([a-zA-Z0-9_-]+)/);
      const fileId = fileMatch?.[1] || parsed.searchParams.get('id') || '';
      if (fileId) {
        return {
          kind: 'embed',
          provider: 'Google Drive',
          embedUrl: `https://drive.google.com/file/d/${fileId}/preview`,
          externalUrl: trimmed,
        };
      }
    }

    // Instagram Reels / Posts (also supports /username/reel/CODE/)
    if (host.endsWith('instagram.com')) {
      const igMatch = path.match(/\/(reel|reels|p)\/([a-zA-Z0-9_-]+)/);
      if (igMatch) {
        const type = igMatch[1] === 'p' ? 'p' : 'reel';
        const code = igMatch[2];
        return {
          kind: 'embed',
          provider: 'Instagram',
          embedUrl: `https://www.instagram.com/${type}/${code}/embed/`,
          externalUrl: trimmed,
        };
      }
      return { kind: 'external', provider: 'Instagram', externalUrl: trimmed };
    }

    // TikTok
    if (host.endsWith('tiktok.com')) {
      const ttMatch = path.match(/\/video\/(\d+)/);
      if (ttMatch) {
        return {
          kind: 'embed',
          provider: 'TikTok',
          embedUrl: `https://www.tiktok.com/embed/v2/${ttMatch[1]}`,
          externalUrl: trimmed,
        };
      }
      return { kind: 'external', provider: 'TikTok', externalUrl: trimmed };
    }

    // Vimeo
    if (host === 'vimeo.com') {
      const vimeoMatch = path.match(/\/(\d+)/);
      if (vimeoMatch) {
        return {
          kind: 'embed',
          provider: 'Vimeo',
          embedUrl: `https://player.vimeo.com/video/${vimeoMatch[1]}`,
          externalUrl: trimmed,
        };
      }
    }

    return { kind: 'external', provider: 'Vídeo', externalUrl: trimmed };
  } catch {
    return { kind: 'native', src: trimmed };
  }
}

export function isValidMediaUrl(url: string): boolean {
  const trimmed = url.trim();
  if (!trimmed || trimmed.length > SCHEMA_LIMITS.MEDIA_SRC_MAX_CHARS) return false;
  if (trimmed.startsWith('data:image/') || trimmed.startsWith('data:video/')) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function formatSaveErrorMessage(err: unknown): string {
  if (!(err instanceof Error)) {
    return 'Não foi possível salvar agora. Verifique sua conexão e tente novamente.';
  }

  let raw = err.message || '';
  let emailVerified: boolean | null | undefined;
  let authEmail: string | null | undefined;
  let operationType: string | undefined;
  let path: string | null | undefined;

  if (raw.startsWith('{')) {
    try {
      const parsed = JSON.parse(raw) as {
        error?: string;
        operationType?: string;
        path?: string | null;
        authInfo?: { emailVerified?: boolean | null; email?: string | null };
      };
      if (parsed.error) raw = parsed.error;
      emailVerified = parsed.authInfo?.emailVerified;
      authEmail = parsed.authInfo?.email;
      operationType = parsed.operationType;
      path = parsed.path;
    } catch {
      // Keep original message if not JSON
    }
  }

  const lower = raw.toLowerCase();
  if (lower.includes('exceeds') || lower.includes('maximum size') || lower.includes('too large')) {
    return 'As fotos e o vídeo juntos ultrapassaram o tamanho máximo deste anúncio. Remova 1 foto ou troque o vídeo por um link e tente novamente.';
  }
  if (lower.includes('permission') || lower.includes('missing or insufficient')) {
    const isAdminEmail =
      typeof authEmail === 'string' && isAdminEmailAddress(authEmail);

    if (emailVerified === false || (authEmail !== undefined && !isAdminEmail)) {
      return 'Sua sessão Google precisa ser reconectada com a conta da loja. Toque no botão abaixo para entrar com o Google sem perder suas fotos.';
    }
    const detailParts = [
      operationType ? `op:${operationType}` : '',
      path ? `alvo:${path}` : '',
    ].filter(Boolean);
    const detailSuffix = detailParts.length > 0 ? ` (${detailParts.join(' · ')})` : '';
    if (emailVerified === true && isAdminEmail) {
      return `O banco de dados recusou o envio porque algum campo ou regra excedeu o limite.${detailSuffix} Atualize a página e tente novamente.`;
    }
    return `O login de administradora expirou ou algum campo ultrapassou o limite. Toque no botão abaixo para renovar o Google e publicar sem perder suas fotos.${detailSuffix}`;
  }
  if (lower.includes('quota') || lower.includes('resource-exhausted')) {
    return 'O limite diário gratuito do banco de dados foi atingido hoje. A cota zera na virada do dia (meia-noite no Pacífico / cerca de 5h no Brasil).';
  }
  if (lower.includes('offline') || lower.includes('network') || lower.includes('unavailable')) {
    return 'Sem conexão no momento. Verifique sua internet e toque em Publicar novamente.';
  }

  return raw || 'Não foi possível salvar a peça. Tente novamente.';
}

export function buildWhatsAppLink(phone: string, message: string): string {
  return `https://wa.me/${phone}?text=${encodeURIComponent(message)}`;
}

export function parseBrlPrice(value: string): number | null {
  if (!value) return null;
  const cleaned = value.replace(/[^\d.,]/g, '').trim();
  if (!cleaned) return null;
  // Handle Brazilian formatting like "1.250,50" or "25,00" or "25.00"
  let normalized = cleaned;
  if (cleaned.includes(',') && cleaned.includes('.')) {
    normalized = cleaned.replace(/\./g, '').replace(',', '.');
  } else if (cleaned.includes(',')) {
    normalized = cleaned.replace(',', '.');
  }
  const num = Number.parseFloat(normalized);
  return Number.isFinite(num) && num >= 0 ? num : null;
}

export function formatBrlPrice(value: number): string {
  return value.toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  });
}

export function sumPartsPrice(parts: PecaPart[]): string | null {
  if (parts.length === 0) return null;
  let total = 0;
  for (const part of parts) {
    const parsed = parseBrlPrice(part.price);
    if (parsed === null) return null;
    total += parsed;
  }
  return formatBrlPrice(total);
}

export function normalizeStockBySize(raw: unknown): SizeStockItem[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<string>();
  const out: SizeStockItem[] = [];
  for (const entry of raw) {
    if (!entry || typeof entry !== 'object') continue;
    const obj = entry as { size?: unknown; qty?: unknown };
    const sizeLabel =
      typeof obj.size === 'string'
        ? obj.size.trim().slice(0, SCHEMA_LIMITS.STOCK_SIZE_LABEL_MAX)
        : '';
    if (!sizeLabel) continue;
    const key = sizeLabel.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    const num = Number(obj.qty);
    const qty = Number.isFinite(num)
      ? Math.max(0, Math.min(SCHEMA_LIMITS.STOCK_QTY_MAX, Math.trunc(num)))
      : 0;
    out.push({ size: sizeLabel, qty });
    if (out.length >= SCHEMA_LIMITS.STOCK_BY_SIZE_MAX) break;
  }
  return out;
}

export const MEASUREMENT_FIELDS: {
  key: Exclude<keyof PecaMeasurements, 'nota' | 'peso' | 'pacoteComp' | 'pacoteLarg' | 'pacoteAlt'>;
  label: string;
  placeholder: string;
}[] = [
  { key: 'ombro', label: 'Ombro', placeholder: 'Ex: 40' },
  { key: 'busto', label: 'Busto', placeholder: 'Ex: 96' },
  { key: 'cintura', label: 'Cintura', placeholder: 'Ex: 78' },
  { key: 'quadril', label: 'Quadril', placeholder: 'Ex: 104' },
  { key: 'comprimento', label: 'Comprimento', placeholder: 'Ex: 108' },
  { key: 'largura', label: 'Largura', placeholder: 'Ex: 52' },
  { key: 'perna', label: 'Perna / Barra', placeholder: 'Ex: 72' },
  { key: 'manga', label: 'Comp. da Manga', placeholder: 'Ex: 58' },
  { key: 'braco', label: 'Braço (Largura)', placeholder: 'Ex: 42' },
];

export function parseWeightToKg(raw?: string | null): number | null {
  if (!raw || typeof raw !== 'string') return null;
  const cleaned = raw.trim().toLowerCase().replace(/\s+/g, ' ');
  if (!cleaned) return null;
  const match = cleaned.match(/^([0-9]+(?:[.,][0-9]+)?)\s*(kg|kilos?|quilos?|g|gr|gramas?)?$/i);
  if (!match) return null;
  const num = Number.parseFloat(match[1].replace(',', '.'));
  if (!Number.isFinite(num) || num <= 0) return null;
  const unit = (match[2] || '').toLowerCase();
  let kg: number;
  if (unit.startsWith('k') || unit.startsWith('q')) {
    kg = num;
  } else if (unit.startsWith('g')) {
    kg = num / 1000;
  } else {
    // Sem unidade: números >= 40 são interpretados como gramas (ex.: 350 -> 0,35 kg)
    kg = num >= 40 ? num / 1000 : num;
  }
  if (!Number.isFinite(kg) || kg <= 0 || kg > 200) return null;
  return Number(kg.toFixed(3));
}

export function formatKgLabel(kg: number): string {
  if (!Number.isFinite(kg) || kg <= 0) return '';
  if (kg < 1) {
    return `${Math.round(kg * 1000)} g`;
  }
  const formatted = Number(kg.toFixed(2)).toLocaleString('pt-BR', {
    maximumFractionDigits: 2,
  });
  return `${formatted} kg`;
}

export function formatWeightDisplay(raw?: string | null): string | null {
  const kg = parseWeightToKg(raw);
  if (kg !== null) return formatKgLabel(kg);
  const trimmed = (raw || '').trim();
  return trimmed ? trimmed : null;
}

export function getPecaWeightKg(
  item: Pick<Peca, 'measurements'>,
  pieceCount = 1,
): { kg: number; isEstimated: boolean } {
  const parsed = parseWeightToKg(item.measurements?.peso);
  if (parsed !== null) {
    return { kg: parsed, isEstimated: false };
  }
  return {
    kg: Number((Math.max(1, pieceCount) * 0.35).toFixed(2)),
    isEstimated: true,
  };
}

export function hasWeight(raw?: PecaMeasurements): boolean {
  return Boolean(raw?.peso && raw.peso.trim().length > 0);
}

export interface PackageDimensions {
  length?: number;
  width?: number;
  height?: number;
}

export function parseDimensionCm(raw?: string | null): number | null {
  if (!raw || typeof raw !== 'string') return null;
  const cleaned = raw.trim().toLowerCase().replace(/\s*cm\s*$/i, '').replace(',', '.');
  if (!cleaned) return null;
  const num = Number.parseFloat(cleaned);
  if (!Number.isFinite(num) || num <= 0 || num > 100) return null;
  return Math.round(num);
}

export function getPecaPackageDimensions(
  item: Pick<Peca, 'measurements'>,
): PackageDimensions {
  const length = parseDimensionCm(item.measurements?.pacoteComp) ?? undefined;
  const width = parseDimensionCm(item.measurements?.pacoteLarg) ?? undefined;
  const height = parseDimensionCm(item.measurements?.pacoteAlt) ?? undefined;
  return {
    ...(length ? { length } : {}),
    ...(width ? { width } : {}),
    ...(height ? { height } : {}),
  };
}

export function hasPackageDimensions(dims?: PackageDimensions | null): boolean {
  return Boolean(dims && (dims.length || dims.width || dims.height));
}

export function formatPackageDimensionsLabel(dims?: PackageDimensions | null): string | null {
  if (!dims || (!dims.length && !dims.width && !dims.height)) return null;
  if (dims.length && dims.width && dims.height) {
    return `${dims.length} × ${dims.width} × ${dims.height} cm`;
  }
  const parts: string[] = [];
  if (dims.length) parts.push(`C: ${dims.length} cm`);
  if (dims.width) parts.push(`L: ${dims.width} cm`);
  if (dims.height) parts.push(`A: ${dims.height} cm`);
  return parts.join(' · ');
}

export function combineBagPackageDimensions(
  entries: { pieceCount: number; packageDims?: PackageDimensions }[],
): PackageDimensions {
  if (entries.length === 0) return {};
  const anyCustom = entries.some((e) => hasPackageDimensions(e.packageDims));
  if (!anyCustom) return {};
  if (entries.length === 1) {
    return entries[0].packageDims || {};
  }
  let maxLen = 0;
  let maxWid = 0;
  let sumHei = 0;
  let hasLen = false;
  let hasWid = false;
  let hasHei = false;
  for (const e of entries) {
    const d = e.packageDims;
    if (d?.length) {
      hasLen = true;
      maxLen = Math.max(maxLen, d.length);
    }
    if (d?.width) {
      hasWid = true;
      maxWid = Math.max(maxWid, d.width);
    }
    if (d?.height) {
      hasHei = true;
      sumHei += d.height;
    } else {
      sumHei += Math.max(3, e.pieceCount * 3);
    }
  }
  return {
    ...(hasLen ? { length: Math.min(100, Math.max(16, Math.round(maxLen))) } : {}),
    ...(hasWid ? { width: Math.min(100, Math.max(11, Math.round(maxWid))) } : {}),
    ...(hasHei ? { height: Math.min(100, Math.max(1, Math.round(sumHei))) } : {}),
  };
}

export function normalizeMeasurements(raw: unknown): PecaMeasurements {
  if (!raw || typeof raw !== 'object') return {};
  const obj = raw as Record<string, unknown>;
  const out: PecaMeasurements = {};
  for (const field of MEASUREMENT_FIELDS) {
    const val = obj[field.key];
    if (typeof val === 'string') {
      const cleaned = val.trim().slice(0, SCHEMA_LIMITS.MEASUREMENT_VALUE_MAX);
      if (cleaned) out[field.key] = cleaned;
    }
  }
  if (typeof obj.peso === 'string') {
    const cleanedPeso = obj.peso.trim().slice(0, SCHEMA_LIMITS.MEASUREMENT_VALUE_MAX);
    if (cleanedPeso) out.peso = cleanedPeso;
  }
  for (const dimKey of ['pacoteComp', 'pacoteLarg', 'pacoteAlt'] as const) {
    const val = obj[dimKey];
    if (typeof val === 'string') {
      const cleanedDim = val.trim().slice(0, SCHEMA_LIMITS.MEASUREMENT_VALUE_MAX);
      if (cleanedDim) out[dimKey] = cleanedDim;
    }
  }
  if (typeof obj.nota === 'string') {
    const cleanedNote = obj.nota.trim().slice(0, SCHEMA_LIMITS.MEASUREMENT_NOTE_MAX);
    if (cleanedNote) out.nota = cleanedNote;
  }
  return out;
}

export function getMeasurementEntries(raw?: PecaMeasurements): { label: string; value: string }[] {
  const norm = normalizeMeasurements(raw);
  const out: { label: string; value: string }[] = [];
  for (const field of MEASUREMENT_FIELDS) {
    const val = norm[field.key];
    if (!val) continue;
    const display = /cm/i.test(val) ? val : /^[0-9.,\s\-–/a]+$/i.test(val) ? `${val} cm` : val;
    out.push({ label: field.label, value: display });
  }
  return out;
}

export function hasMeasurements(raw?: PecaMeasurements): boolean {
  const norm = normalizeMeasurements(raw);
  return getMeasurementEntries(norm).length > 0 || Boolean(norm.nota);
}

export function formatMeasurementsLine(raw?: PecaMeasurements): string {
  const norm = normalizeMeasurements(raw);
  const entries = getMeasurementEntries(norm);
  const parts = entries.map((e) => `${e.label}: ${e.value}`);
  const weightDisplay = formatWeightDisplay(norm.peso);
  const weightLine = weightDisplay ? `\nPeso aproximado: ${weightDisplay}` : '';
  const dimsLabel = formatPackageDimensionsLabel({
    length: parseDimensionCm(norm.pacoteComp) ?? undefined,
    width: parseDimensionCm(norm.pacoteLarg) ?? undefined,
    height: parseDimensionCm(norm.pacoteAlt) ?? undefined,
  });
  const dimsLine = dimsLabel ? `\nPacote (C×L×A): ${dimsLabel}` : '';
  if (parts.length === 0 && !norm.nota && !weightLine && !dimsLine) return '';
  const line = parts.length > 0 ? `\nMedidas (cm): ${parts.join(' · ')}` : '';
  const noteLine = norm.nota ? `\nObs. medidas: ${norm.nota}` : '';
  return `${line}${noteLine}${weightLine}${dimsLine}`;
}

export function getPecaAvailability(item: Peca) {
  const parts = Array.isArray(item.parts) ? item.parts : [];
  const isSet = parts.length > 0;
  const stockBySize = normalizeStockBySize(item.stockBySize);
  const hasStockBySize = stockBySize.length > 0;
  const availableSizes = stockBySize.filter((s) => s.qty > 0);
  const totalStockQty = stockBySize.reduce((acc, s) => acc + s.qty, 0);

  if (!isSet) {
    const isFullySold = hasStockBySize ? item.sold || totalStockQty <= 0 : item.sold;
    return {
      isSet: false,
      parts: [] as PecaPart[],
      availableParts: [] as PecaPart[],
      soldParts: [] as PecaPart[],
      hasStockBySize,
      stockBySize,
      availableSizes,
      totalStockQty,
      isFullySold,
      isPartiallySold: false,
    };
  }

  const availableParts = parts.filter((p) => !p.sold);
  const soldParts = parts.filter((p) => p.sold);
  const isFullySold = item.sold || availableParts.length === 0;
  const isPartiallySold = !isFullySold && soldParts.length > 0;

  return {
    isSet: true,
    parts,
    availableParts,
    soldParts,
    hasStockBySize: false,
    stockBySize: [] as SizeStockItem[],
    availableSizes: [] as SizeStockItem[],
    totalStockQty: 0,
    isFullySold,
    isPartiallySold,
  };
}

export function buildPecaShareUrl(pecaId: string): string {
  const fallbackBase = STORE_INFO.publicUrl.endsWith('/')
    ? STORE_INFO.publicUrl
    : `${STORE_INFO.publicUrl}/`;

  if (typeof window === 'undefined') {
    return `${fallbackBase}?peca=${encodeURIComponent(pecaId)}`;
  }

  const host = window.location.hostname.toLowerCase();
  const isPrivatePreviewHost =
    host.endsWith('.run.app') || host === 'localhost' || host === '127.0.0.1';

  const cleanBase = isPrivatePreviewHost
    ? fallbackBase
    : `${window.location.origin}${window.location.pathname}`;

  return `${cleanBase}?peca=${encodeURIComponent(pecaId)}`;
}

async function imageSrcToFile(src: string, filenameBase: string): Promise<File | null> {
  try {
    const response = await fetch(src);
    if (!response.ok) return null;
    const rawBlob = await response.blob();
    const mimeType =
      rawBlob.type && rawBlob.type.startsWith('image/') ? rawBlob.type : 'image/jpeg';
    const ext = mimeType.includes('png')
      ? 'png'
      : mimeType.includes('webp')
        ? 'webp'
        : 'jpg';
    const safeName =
      filenameBase
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-zA-Z0-9_-]+/g, '-')
        .replace(/^-+|-+$/g, '')
        .toLowerCase()
        .slice(0, 40) || 'peca-brecho';
    return new File([rawBlob], `${safeName}.${ext}`, { type: mimeType });
  } catch {
    return null;
  }
}

function triggerImageDownload(file: File) {
  const url = URL.createObjectURL(file);
  const link = document.createElement('a');
  link.href = url;
  link.download = file.name;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

export async function shareImagesWithText(
  items: { title: string; imageSrc: string }[],
  text: string,
): Promise<'shared' | 'cancelled' | 'downloaded' | 'unsupported'> {
  const files: File[] = [];
  for (let i = 0; i < Math.min(items.length, 10); i++) {
    const entry = items[i];
    if (!entry.imageSrc) continue;
    const file = await imageSrcToFile(entry.imageSrc, entry.title);
    if (file) files.push(file);
  }

  if (files.length === 0) {
    return 'unsupported';
  }

  const canShareFiles =
    typeof navigator !== 'undefined' &&
    typeof navigator.share === 'function' &&
    (!navigator.canShare || navigator.canShare({ files }));

  if (canShareFiles) {
    try {
      await navigator.share({
        title: items.length === 1 ? items[0].title : 'Peças — Denise Jesus Brechó',
        text,
        files,
      });
      return 'shared';
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') {
        return 'cancelled';
      }
      // Fall through to download fallback if browser blocked file sharing
    }
  }

  triggerImageDownload(files[0]);
  return 'downloaded';
}

export function buildPecaWhatsAppMessage(
  item: Peca,
  options?: {
    mode?: 'full' | 'parts';
    chosenParts?: PecaPart[];
    selectedSize?: string;
    storeName?: string;
    confirmedMeasurements?: boolean;
  },
): string {
  const availability = getPecaAvailability(item);
  const pieceLink = buildPecaShareUrl(item.id);
  const generalDesc = item.desc?.trim() ? `\nDescrição: ${item.desc.trim()}` : '';
  const measuresText = formatMeasurementsLine(item.measurements);
  const confirmedLine =
    options?.confirmedMeasurements && hasMeasurements(item.measurements)
      ? '\n✅ Conferi as medidas em cm antes de reservar.'
      : '';
  const cleanStoreName = options?.storeName?.trim() || '';
  const greeting =
    !cleanStoreName || cleanStoreName.toLowerCase().includes('denise')
      ? 'Olá Denise!'
      : `Olá! Vim pela vitrine da *${cleanStoreName}*.`;

  if (!availability.isSet) {
    const chosenSize = options?.selectedSize?.trim();
    const sizeLine = chosenSize
      ? `\nTamanho escolhido: *${chosenSize}*`
      : '';
    return `${greeting} Tenho interesse na peça:\n*${item.title}* (${item.size}) — ${item.price}${sizeLine}${measuresText}${confirmedLine}${generalDesc}\n\nVer foto: ${pieceLink}\nAinda está disponível?`;
  }

  const mode = options?.mode ?? (availability.isPartiallySold ? 'parts' : 'full');
  const chosenParts =
    options?.chosenParts && options.chosenParts.length > 0
      ? options.chosenParts
      : availability.availableParts;

  const formatPartLine = (p: PecaPart, includePrice: boolean) => {
    const sizeTxt = p.size?.trim() ? ` (Tam. ${p.size.trim()})` : '';
    const priceTxt = includePrice ? ` — ${p.price}` : '';
    const partDesc = p.desc?.trim() ? `\n  Obs.: ${p.desc.trim()}` : '';
    return `- *${p.name}*${sizeTxt}${priceTxt}${partDesc}`;
  };

  if (mode === 'full' && !availability.isPartiallySold) {
    const allLines = availability.availableParts.map((p) => formatPartLine(p, true)).join('\n');
    return `${greeting} Tenho interesse no *CONJUNTO COMPLETO*:\n*${item.title}* (${item.size}) — *${item.price}*${measuresText}${confirmedLine}${generalDesc}\n\nPartes inclusas:\n${allLines}\n\nVer foto: ${pieceLink}\nAinda está disponível?`;
  }

  const partsLines = chosenParts.map((p) => formatPartLine(p, true)).join('\n');
  const subtotal = sumPartsPrice(chosenParts);
  const subtotalTxt = subtotal ? `\nSubtotal das partes: *${subtotal}*` : '';

  return `${greeting} Do conjunto *${item.title}*, quero levar apenas:\n${partsLines}${subtotalTxt}${measuresText}${confirmedLine}${generalDesc}\n\nVer foto: ${pieceLink}\nAinda estão disponíveis?`;
}
