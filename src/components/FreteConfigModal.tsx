import React, { useEffect, useState } from 'react';
import {
  Check,
  Copy,
  ExternalLink,
  Loader2,
  MapPin,
  Save,
  ShieldCheck,
  Truck,
  X,
} from 'lucide-react';
import {
  buildMerchantWorkerCode,
  formatCep,
  FreteConfig,
  isValidHttpsProxyUrl,
  normalizeCepDigits,
} from '../utils/shipping';

interface FreteConfigModalProps {
  isOpen: boolean;
  isFlagship: boolean;
  storeName: string;
  config: FreteConfig;
  onClose: () => void;
  onSave: (nextConfig: FreteConfig) => Promise<void>;
  onToast: (type: 'success' | 'error', text: string) => void;
}

export const FreteConfigModal: React.FC<FreteConfigModalProps> = ({
  isOpen,
  isFlagship,
  storeName,
  config,
  onClose,
  onSave,
  onToast,
}) => {
  const [enabled, setEnabled] = useState(config.enabled);
  const [originCepInput, setOriginCepInput] = useState(formatCep(config.originCep));
  const [proxyUrl, setProxyUrl] = useState(config.proxyUrl);
  const [isSaving, setIsSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [copiedWorker, setCopiedWorker] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setEnabled(config.enabled);
    setOriginCepInput(formatCep(config.originCep));
    setProxyUrl(config.proxyUrl);
    setErrorMsg(null);
    setCopiedWorker(false);
  }, [isOpen, config]);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const cleanOrigin = normalizeCepDigits(originCepInput);
  const cleanProxy = proxyUrl.trim();

  const handleCopyWorker = async () => {
    const code = buildMerchantWorkerCode(cleanOrigin || '00000000', storeName);
    try {
      await navigator.clipboard.writeText(code);
      setCopiedWorker(true);
      onToast(
        'success',
        'Código do mensageiro SuperFrete copiado! Cole na Cloudflare e adicione seu próprio secret SUPERFRETE_TOKEN.',
      );
      window.setTimeout(() => setCopiedWorker(false), 3000);
    } catch {
      onToast('error', 'Não foi possível copiar o código automaticamente.');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (enabled && cleanOrigin && !/^\d{8}$/.test(cleanOrigin)) {
      setErrorMsg('Digite um CEP de origem válido com 8 números.');
      return;
    }
    if (enabled && !cleanOrigin && !isFlagship) {
      setErrorMsg('Informe o CEP de onde suas peças saem para ativar o frete na sua loja.');
      return;
    }
    if (cleanProxy && !isValidHttpsProxyUrl(cleanProxy)) {
      setErrorMsg('A URL do servidor próprio precisa começar com https://');
      return;
    }

    setIsSaving(true);
    try {
      await onSave({
        enabled,
        originCep: cleanOrigin,
        proxyUrl: cleanProxy,
      });
      onToast('success', 'Configuração de frete salva para esta loja!');
      onClose();
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Não foi possível salvar a configuração de frete.',
      );
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-[2px] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="frete-config-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg bg-linho-card border border-[#E2D9C8] rounded-2xl overflow-hidden shadow-xl max-h-[90vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="bg-oliva-escuro text-white px-6 py-4 border-b-2 border-dourado flex items-center justify-between gap-3 shrink-0">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#F7E7C4] flex items-center gap-1.5">
              <Truck className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Frete Próprio &amp; Isolado</span>
            </p>
            <h2 id="frete-config-title" className="font-serif text-xl font-bold">
              SuperFrete desta Loja
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar configuração de frete"
            className="p-1.5 rounded-lg text-white/80 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        <form
          onSubmit={(e) => void handleSubmit(e)}
          className="p-5 overflow-y-auto space-y-4 flex-1"
        >
          <div className="bg-linho border border-dourado rounded-xl p-3.5 text-xs text-[#5E635A] leading-relaxed flex items-start gap-2.5">
            <ShieldCheck className="w-4 h-4 text-oliva shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              {isFlagship ? (
                <p>
                  Sua loja principal já usa o seu token secreto salvo no servidor (
                  <strong>/api/frete</strong>). Nenhum cliente ou outra loja tem acesso ao seu
                  token.
                </p>
              ) : (
                <p>
                  Cada loja usa a <strong>própria conta gratuita na SuperFrete</strong> e o{' '}
                  <strong>próprio CEP de origem</strong> — seu token nunca fica salvo aqui no site
                  nem aparece para clientes.
                </p>
              )}
            </div>
          </div>

          {errorMsg && (
            <div
              role="alert"
              className="p-3 rounded-xl bg-[#FEE2E2] border border-[#FCA5A5] text-[#991B1B] text-xs font-semibold"
            >
              {errorMsg}
            </div>
          )}

          <label className="flex items-center gap-3 p-3.5 rounded-xl bg-white border border-[#E2D9C8] cursor-pointer">
            <input
              type="checkbox"
              checked={enabled}
              onChange={(e) => setEnabled(e.target.checked)}
              className="w-4 h-4 accent-oliva rounded shrink-0"
            />
            <span className="text-xs font-bold text-oliva-escuro">
              Mostrar calculadora de frete (SuperFrete / Correios) na minha vitrine e sacola
            </span>
          </label>

          <div className="space-y-1">
            <label
              htmlFor="store-origin-cep"
              className="flex items-center gap-1.5 text-xs font-bold text-oliva-escuro"
            >
              <MapPin className="w-3.5 h-3.5 text-oliva" aria-hidden="true" />
              <span>CEP de origem desta loja (de onde saem as roupas)</span>
            </label>
            <input
              id="store-origin-cep"
              type="text"
              inputMode="numeric"
              value={originCepInput}
              onChange={(e) => setOriginCepInput(formatCep(e.target.value))}
              maxLength={9}
              placeholder="Ex: 23510-405"
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#D8CEBB] bg-white text-xs text-texto focus:outline-none focus:border-oliva"
            />
          </div>

          <div className="bg-white border border-[#E2D9C8] rounded-xl p-4 space-y-3">
            <div className="space-y-1">
              <label
                htmlFor="store-frete-proxy-url"
                className="block text-xs font-bold text-oliva-escuro"
              >
                {isFlagship
                  ? 'URL de servidor externo (opcional — só para GitHub Pages)'
                  : 'URL do seu servidor SuperFrete (opcional — para cotação automática)'}
              </label>
              <input
                id="store-frete-proxy-url"
                type="url"
                value={proxyUrl}
                onChange={(e) => setProxyUrl(e.target.value)}
                maxLength={300}
                placeholder="https://meu-frete.sua-conta.workers.dev"
                className="w-full px-3.5 py-2 rounded-xl border border-[#D8CEBB] bg-linho text-xs text-texto focus:outline-none focus:border-oliva"
              />
              <p className="text-[11px] text-[#666B62] leading-relaxed">
                {isFlagship
                  ? 'Pode deixar em branco: o app já usa automaticamente seu servidor /api/frete.'
                  : 'Se deixar em branco, sua loja mostra seu CEP de origem e envia o CEP da cliente direto pro seu WhatsApp para você confirmar o valor.'}
              </p>
            </div>

            {!isFlagship && (
              <div className="pt-2.5 border-t border-[#EFE8DA] space-y-2 text-[11px] text-[#5E635A] leading-relaxed">
                <p className="font-bold text-oliva-escuro">
                  Quer cálculo automático grátis com a SUA conta SuperFrete?
                </p>
                <ol className="list-decimal list-inside space-y-1">
                  <li>
                    Gere seu próprio token em{' '}
                    <a
                      href="https://web.superfrete.com/#/integrations"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-oliva font-semibold underline inline-flex items-center gap-0.5"
                    >
                      SuperFrete
                      <ExternalLink className="w-3 h-3" aria-hidden="true" />
                    </a>
                  </li>
                  <li>
                    Crie um Worker grátis em{' '}
                    <a
                      href="https://dash.cloudflare.com/"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-oliva font-semibold underline inline-flex items-center gap-0.5"
                    >
                      Cloudflare
                      <ExternalLink className="w-3 h-3" aria-hidden="true" />
                    </a>{' '}
                    e cole o código abaixo.
                  </li>
                  <li>
                    Salve seu token como secret <strong>SUPERFRETE_TOKEN</strong> lá na Cloudflare e
                    cole aqui a URL gerada.
                  </li>
                </ol>
                <button
                  type="button"
                  onClick={() => void handleCopyWorker()}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-dourado bg-linho text-oliva-escuro text-xs font-bold hover:bg-[#EAE2D3] cursor-pointer"
                >
                  {copiedWorker ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-[#166534]" aria-hidden="true" />
                      <span>Código copiado!</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Copiar código do servidor grátis</span>
                    </>
                  )}
                </button>
              </div>
            )}
          </div>

          <button
            type="submit"
            disabled={isSaving}
            className="w-full inline-flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-oliva text-white text-sm font-bold hover:bg-oliva-escuro transition-colors disabled:opacity-60 cursor-pointer"
          >
            {isSaving ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                <span>Salvando...</span>
              </>
            ) : (
              <>
                <Save className="w-4 h-4" aria-hidden="true" />
                <span>Salvar Configuração de Frete</span>
              </>
            )}
          </button>
        </form>
      </div>
    </div>
  );
};
