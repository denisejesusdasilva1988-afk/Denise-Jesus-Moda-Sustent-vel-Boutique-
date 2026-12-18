import React, { useState } from 'react';
import { BellRing, Megaphone, Send, Trash2, X } from 'lucide-react';
import { Comunicado, ComunicadoTag, SCHEMA_LIMITS } from '../types';

interface PushComunicadoModalProps {
  isOpen: boolean;
  comunicados: Comunicado[];
  onClose: () => void;
  onPublish: (payload: {
    title: string;
    body: string;
    tag: ComunicadoTag;
    targetHash: string;
  }) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
}

const PRESETS: { label: string; tag: ComunicadoTag; title: string; body: string; targetHash: string }[] = [
  {
    label: 'Novidades da Semana',
    tag: 'novidades',
    title: 'Brechó D.J · Loja do 10 — Novidades da Semana!',
    body: 'Acabaram de entrar peças disponíveis, Achadinhos Raros, Lotes e Fardos na vitrine. Confira em primeira mão!',
    targetHash: '#vitrine',
  },
  {
    label: 'Lotes & Fardos',
    tag: 'novidades',
    title: 'Chegaram Lotes & Fardos · Denise Jesus Brechó D.J',
    body: 'Novos lotes e fardos fechados disponíveis para revenda e atacado. Garanta pelo WhatsApp!',
    targetHash: '#vitrine',
  },
  {
    label: 'Comunicado Geral',
    tag: 'comunicado',
    title: 'Comunicado Importante · Brechó D.J / Loja do 10',
    body: 'Confira nosso recado atualizado e os horários disponíveis na agenda da loja física.',
    targetHash: '#loja-fisica',
  },
];

export const PushComunicadoModal: React.FC<PushComunicadoModalProps> = ({
  isOpen,
  comunicados,
  onClose,
  onPublish,
  onDelete,
}) => {
  const [tag, setTag] = useState<ComunicadoTag>('novidades');
  const [title, setTitle] = useState(PRESETS[0].title);
  const [body, setBody] = useState(PRESETS[0].body);
  const [targetHash, setTargetHash] = useState('#vitrine');
  const [isSending, setIsSending] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    if (title.trim().length < 2) {
      setErrorMsg('Informe o título do aviso.');
      return;
    }
    if (body.trim().length < 2) {
      setErrorMsg('Informe a mensagem do comunicado ou novidade.');
      return;
    }

    setIsSending(true);
    try {
      await onPublish({
        title: title.trim().slice(0, SCHEMA_LIMITS.COMUNICADO_TITLE_MAX),
        body: body.trim().slice(0, SCHEMA_LIMITS.COMUNICADO_BODY_MAX),
        tag,
        targetHash,
      });
      onClose();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Erro ao publicar comunicado.');
    } finally {
      setIsSending(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/55 backdrop-blur-[2px] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="push-comunicado-title"
    >
      <div className="bg-[#FFFDF9] border border-[#E2D9C8] rounded-2xl max-w-xl w-full max-h-[92dvh] flex flex-col overflow-hidden">
        <div className="flex items-center justify-between gap-4 px-5 py-4 sm:px-6 border-b border-[#E2D9C8] shrink-0">
          <div>
            <h3 id="push-comunicado-title" className="font-serif text-xl sm:text-2xl font-bold text-[#3B4A38]">
              Push &amp; Comunicados · Brechó D.J
            </h3>
            <p className="text-xs text-[#666B62]">
              Publique avisos das Novidades da Semana e comunicados da Loja do 10.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar janela de comunicados"
            className="p-2 rounded-lg text-[#666B62] hover:text-[#293527] hover:bg-[#F7F3EB] cursor-pointer"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-4">
          <div>
            <span className="block text-xs font-semibold text-[#293527] mb-1.5">
              Modelos Rápidos (toque para preencher):
            </span>
            <div className="flex flex-wrap gap-1.5">
              {PRESETS.map((p) => (
                <button
                  key={p.label}
                  type="button"
                  onClick={() => {
                    setTag(p.tag);
                    setTitle(p.title);
                    setBody(p.body);
                    setTargetHash(p.targetHash);
                  }}
                  className="px-3 py-1.5 rounded-lg border border-[#E2D9C8] bg-[#F7F3EB] text-[#3B4A38] text-xs font-semibold hover:bg-[#EAE2D3] cursor-pointer"
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="push-tag" className="block text-xs font-semibold text-[#293527] mb-1">
                Tipo do Aviso
              </label>
              <select
                id="push-tag"
                value={tag}
                onChange={(e) => setTag(e.target.value as ComunicadoTag)}
                className="w-full px-3 py-2 rounded-xl border border-[#E2D9C8] bg-white text-xs text-[#2D312B]"
              >
                <option value="novidades">Novidades da Semana</option>
                <option value="comunicado">Comunicado da Loja</option>
                <option value="promocao">Promoção</option>
              </select>
            </div>

            <div>
              <label htmlFor="push-target" className="block text-xs font-semibold text-[#293527] mb-1">
                Ao clicar, abrir qual parte?
              </label>
              <select
                id="push-target"
                value={targetHash}
                onChange={(e) => setTargetHash(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-[#E2D9C8] bg-white text-xs text-[#2D312B]"
              >
                <option value="#vitrine">Novidades da Semana (Vitrine)</option>
                <option value="#achadinhos">Achadinhos Raros</option>
                <option value="#loja-fisica">Loja Fixa &amp; Agenda</option>
                <option value="#comunidade-vip">Grupo VIP &amp; Facebook</option>
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="push-title" className="block text-xs font-semibold text-[#293527] mb-1">
              Título da Notificação / Comunicado *
            </label>
            <input
              id="push-title"
              type="text"
              maxLength={SCHEMA_LIMITS.COMUNICADO_TITLE_MAX}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-[#E2D9C8] bg-white text-xs font-semibold text-[#2D312B]"
            />
          </div>

          <div>
            <label htmlFor="push-body" className="block text-xs font-semibold text-[#293527] mb-1">
              Mensagem do Comunicado *
            </label>
            <textarea
              id="push-body"
              rows={3}
              maxLength={SCHEMA_LIMITS.COMUNICADO_BODY_MAX}
              value={body}
              onChange={(e) => setBody(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-[#E2D9C8] bg-white text-xs text-[#2D312B] resize-none"
            />
          </div>

          {errorMsg && (
            <div role="alert" className="p-3 rounded-xl bg-[#FEE2E2] border border-[#FCA5A5] text-[#991B1B] text-xs font-medium">
              {errorMsg}
            </div>
          )}

          <button
            type="submit"
            disabled={isSending}
            className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#3B4A38] text-white text-xs sm:text-sm font-semibold hover:bg-[#293527] disabled:opacity-60 cursor-pointer"
          >
            <Send className="w-4 h-4" aria-hidden="true" />
            <span>{isSending ? 'Publicando aviso...' : 'Publicar Comunicado & Disparar Push'}</span>
          </button>

          {comunicados.length > 0 && (
            <div className="pt-4 border-t border-[#E2D9C8] space-y-2">
              <div className="flex items-center gap-1.5 text-xs font-bold text-[#293527]">
                <BellRing className="w-3.5 h-3.5 text-[#3B4A38]" aria-hidden="true" />
                <span>Avisos Publicados ({comunicados.length})</span>
              </div>
              <div className="space-y-2">
                {comunicados.map((c) => (
                  <div
                    key={c.id}
                    className="p-3 rounded-xl bg-[#F7F3EB] border border-[#E2D9C8] flex items-start justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-[#293527] flex items-center gap-1.5">
                        <Megaphone className="w-3.5 h-3.5 text-[#3B4A38] shrink-0" aria-hidden="true" />
                        <span className="truncate">{c.title}</span>
                      </p>
                      <p className="text-[11px] text-[#666B62] mt-0.5 line-clamp-2">{c.body}</p>
                    </div>
                    <button
                      type="button"
                      disabled={deletingId === c.id}
                      onClick={async () => {
                        setDeletingId(c.id);
                        try {
                          await onDelete(c.id);
                        } finally {
                          setDeletingId(null);
                        }
                      }}
                      aria-label={`Excluir comunicado ${c.title}`}
                      className="p-1.5 rounded-lg text-[#991B1B] hover:bg-[#FEE2E2] shrink-0 cursor-pointer disabled:opacity-50"
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </form>
      </div>
    </div>
  );
};
