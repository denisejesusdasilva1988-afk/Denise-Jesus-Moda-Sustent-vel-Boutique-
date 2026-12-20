import React from 'react';
import { ExternalLink, Play, Video } from 'lucide-react';
import { parseVideoSource } from '../utils/media';

interface MediaVideoProps {
  src: string;
  title: string;
  variant: 'card' | 'detail';
  onOpenDetail?: () => void;
}

export const MediaVideo: React.FC<MediaVideoProps> = ({
  src,
  title,
  variant,
  onOpenDetail,
}) => {
  const parsed = parseVideoSource(src);

  if (parsed.kind === 'native') {
    return (
      <video
        src={parsed.src}
        controls
        playsInline
        muted={variant === 'card'}
        preload="metadata"
        onClick={(e) => e.stopPropagation()}
        className="w-full h-full object-cover bg-black"
      />
    );
  }

  if (variant === 'card') {
    if (parsed.kind === 'embed') {
      return (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onOpenDetail?.();
          }}
          className="w-full h-full flex flex-col items-center justify-center gap-2.5 p-4 bg-oliva-escuro text-white text-center cursor-pointer hover:bg-oliva transition-colors"
          aria-label={`Assistir vídeo de ${title} (${parsed.provider})`}
        >
          <span className="w-12 h-12 rounded-full bg-dourado text-oliva-escuro flex items-center justify-center shadow-md">
            <Play className="w-5 h-5 fill-current ml-0.5" aria-hidden="true" />
          </span>
          <span className="text-xs font-semibold leading-snug">
            Assistir Vídeo ({parsed.provider})
          </span>
        </button>
      );
    }

    return (
      <a
        href={parsed.externalUrl}
        target="_blank"
        rel="noopener noreferrer"
        onClick={(e) => e.stopPropagation()}
        className="w-full h-full flex flex-col items-center justify-center gap-2.5 p-4 bg-oliva-escuro text-white text-center hover:bg-oliva transition-colors"
      >
        <span className="w-12 h-12 rounded-full bg-dourado text-oliva-escuro flex items-center justify-center shadow-md">
          <ExternalLink className="w-5 h-5" aria-hidden="true" />
        </span>
        <span className="text-xs font-semibold leading-snug">Abrir Vídeo da Peça</span>
      </a>
    );
  }

  if (parsed.kind === 'embed') {
    return (
      <div className="relative w-full h-full bg-black">
        <iframe
          src={parsed.embedUrl}
          title={`Vídeo de ${title}`}
          allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
          allowFullScreen
          className="w-full h-full border-0"
        />
        <a
          href={parsed.externalUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="absolute bottom-3 left-3 z-10 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-black/75 text-white text-[11px] font-semibold hover:bg-black"
        >
          <ExternalLink className="w-3 h-3" aria-hidden="true" />
          <span>Abrir no {parsed.provider}</span>
        </a>
      </div>
    );
  }

  return (
    <div className="w-full h-full flex flex-col items-center justify-center gap-3 p-6 bg-oliva-escuro text-white text-center">
      <Video className="w-10 h-10 text-dourado" aria-hidden="true" />
      <p className="text-sm font-medium max-w-xs text-white/90">
        Este vídeo está hospedado em um link externo.
      </p>
      <a
        href={parsed.externalUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-dourado text-oliva-escuro text-xs font-bold hover:opacity-90 transition-opacity"
      >
        <ExternalLink className="w-4 h-4" aria-hidden="true" />
        <span>Assistir Vídeo Agora</span>
      </a>
    </div>
  );
};
