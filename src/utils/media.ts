import { SCHEMA_LIMITS } from '../types';

export async function compressImageToDataUrl(
  file: File,
  maxDimension = 860,
  initialQuality = 0.76,
  targetMaxChars = 84000,
): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Não foi possível ler a imagem selecionada.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Arquivo de imagem inválido ou corrompido.'));
      img.onload = () => {
        let { width, height } = img;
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
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Navegador não suporta processamento de imagem.'));
          return;
        }
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

        let quality = initialQuality;
        let dataUrl = canvas.toDataURL('image/jpeg', quality);

        while (dataUrl.length > targetMaxChars && quality > 0.35) {
          quality -= 0.08;
          dataUrl = canvas.toDataURL('image/jpeg', quality);
        }

        if (dataUrl.length > targetMaxChars && canvas.width > 640) {
          const scale = 640 / Math.max(canvas.width, canvas.height);
          const smallCanvas = document.createElement('canvas');
          smallCanvas.width = Math.max(1, Math.round(canvas.width * scale));
          smallCanvas.height = Math.max(1, Math.round(canvas.height * scale));
          const smallCtx = smallCanvas.getContext('2d');
          if (smallCtx) {
            smallCtx.fillStyle = '#FFFFFF';
            smallCtx.fillRect(0, 0, smallCanvas.width, smallCanvas.height);
            smallCtx.drawImage(canvas, 0, 0, smallCanvas.width, smallCanvas.height);
            dataUrl = smallCanvas.toDataURL('image/jpeg', 0.65);
          }
        }

        if (dataUrl.length > SCHEMA_LIMITS.MEDIA_SRC_MAX_CHARS) {
          reject(new Error('A imagem continuou muito grande após compressão. Tente outra foto.'));
          return;
        }

        resolve(dataUrl);
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export async function readSmallVideoAsDataUrl(file: File): Promise<string> {
  const maxBytes = 250 * 1024;
  if (file.size > maxBytes) {
    throw new Error(
      'O vídeo é muito pesado para envio direto (máx. 250 KB). Cole um link do vídeo (Reels, Drive ou MP4) no campo de link abaixo.',
    );
  }
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Não foi possível ler o arquivo de vídeo.'));
    reader.onload = () => {
      const result = String(reader.result);
      if (result.length > SCHEMA_LIMITS.MEDIA_SRC_MAX_CHARS) {
        reject(new Error('Vídeo excede o limite de armazenamento. Use um link de vídeo.'));
        return;
      }
      resolve(result);
    };
    reader.readAsDataURL(file);
  });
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

export function buildWhatsAppLink(phone: string, message: string): string {
  return `https://wa.me/${phone}?text=${encodeURIComponent(message)}`;
}
