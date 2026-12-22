import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  RefreshCw,
  Send,
  Store,
  UploadCloud,
  X,
} from 'lucide-react';
import { DEFAULT_PDV_CONFIG, PdvConfig, SCHEMA_LIMITS } from '../types';
import { isValidPdvEndpointUrl } from '../utils/pdvSync';

interface PdvIntegrationModalProps {
  isOpen: boolean;
  config: PdvConfig;
  catalogCount: number;
  isSyncingOutbound: boolean;
  isPushingCatalog: boolean;
  pushProgress: { current: number; total: number } | null;
  lastSyncSummary: string | null;
  onClose: () => void;
  onSaveConfig: (nextConfig: PdvConfig) => Promise<void>;
  onSyncOutbound: (overrideConfig?: PdvConfig) => Promise<void>;
  onPushCatalog: (overrideConfig?: PdvConfig) => Promise<void>;
}

export const PdvIntegrationModal: React.FC<PdvIntegrationModalProps> = ({
  isOpen,
  config,
  catalogCount,
  isSyncingOutbound,
  isPushingCatalog,
  pushProgress,
  lastSyncSummary,
  onClose,
  onSaveConfig,
  onSyncOutbound,
  onPushCatalog,
}) => {
  const [storeId, setStoreId] = useState(config.storeId || DEFAULT_PDV_CONFIG.storeId);
  const [pdvToken, setPdvToken] = useState(config.pdvToken || '');
  const [webhookUrl, setWebhookUrl] = useState(
    config.webhookUrl || DEFAULT_PDV_CONFIG.webhookUrl,
  );
  const [outboundUrl, setOutboundUrl] = useState(
    config.outboundUrl || DEFAULT_PDV_CONFIG.outboundUrl,
  );
  const [autoSync, setAutoSync] = useState(config.autoSync);
  const [showToken, setShowToken] = useState(false);
  const [showAdvancedUrls, setShowAdvancedUrls] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);
  const [localSuccess, setLocalSuccess] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setStoreId(config.storeId || DEFAULT_PDV_CONFIG.storeId);
    setPdvToken(config.pdvToken || '');
    setWebhookUrl(config.webhookUrl || DEFAULT_PDV_CONFIG.webhookUrl);
    setOutboundUrl(config.outboundUrl || DEFAULT_PDV_CONFIG.outboundUrl);
    setAutoSync(config.autoSync);
    setShowToken(false);
    setLocalError(null);
    setLocalSuccess(null);
  }, [isOpen, config]);

  if (!isOpen) return null;

  const buildDraftConfig = (): PdvConfig | null => {
    const cleanStoreId = storeId.trim();
    const cleanToken = pdvToken.trim();
    const cleanWebhook = webhookUrl.trim() || DEFAULT_PDV_CONFIG.webhookUrl;
    const cleanOutbound = outboundUrl.trim() || DEFAULT_PDV_CONFIG.outboundUrl;

    if (!cleanStoreId || !/^[a-zA-Z0-9_-]+$/.test(cleanStoreId)) {
      setLocalError('Informe um ID da Loja (StoreID) válido com letras, números, _ ou -.');
      return null;
    }
    if (!isValidPdvEndpointUrl(cleanWebhook) || !isValidPdvEndpointUrl(cleanOutbound)) {
      setLocalError(
        'As URLs da integração devem começar com https://calculadoracerebro.com.br/.',
      );
      return null;
    }

    return {
      ...config,
      storeId: cleanStoreId,
      pdvToken: cleanToken.slice(0, SCHEMA_LIMITS.PDV_TOKEN_MAX),
      webhookUrl: cleanWebhook,
      outboundUrl: cleanOutbound,
      autoSync,
    };
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError(null);
    setLocalSuccess(null);
    const draft = buildDraftConfig();
    if (!draft) return;

    setIsSaving(true);
    try {
      await onSaveConfig(draft);
      setLocalSuccess('Configuração do PDV salva com segurança!');
    } catch (err) {
      setLocalError(err instanceof Error ? err.message : 'Erro ao salvar configuração do PDV.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleSyncClick = async () => {
    setLocalError(null);
    setLocalSuccess(null);
    const draft = buildDraftConfig();
    if (!draft) return;
    if (!draft.pdvToken) {
      setLocalError('Cole primeiro o Token Webhook gerado no app Calculadora Cérebro PDV.');
      return;
    }
    if (draft.pdvToken !== config.pdvToken || draft.storeId !== config.storeId) {
      try {
        await onSaveConfig(draft);
        setLocalSuccess('Token salvo! Buscando baixas no PDV...');
      } catch (err) {
        setLocalError(
          err instanceof Error
            ? `Não foi possível salvar o token: ${err.message}`
            : 'Não foi possível salvar o token antes de sincronizar.',
        );
        return;
      }
    }
    await onSyncOutbound(draft);
  };

  const handlePushClick = async () => {
    setLocalError(null);
    setLocalSuccess(null);
    const draft = buildDraftConfig();
    if (!draft) return;
    if (!draft.pdvToken) {
      setLocalError('Cole primeiro o Token Webhook gerado no app Calculadora Cérebro PDV.');
      return;
    }
    if (draft.pdvToken !== config.pdvToken || draft.storeId !== config.storeId) {
      try {
        await onSaveConfig(draft);
        setLocalSuccess('Token salvo! Enviando catálogo para o PDV...');
      } catch (err) {
        setLocalError(
          err instanceof Error
            ? `Não foi possível salvar o token: ${err.message}`
            : 'Não foi possível salvar o token antes de enviar.',
        );
        return;
      }
    }
    await onPushCatalog(draft);
  };

  const hasSavedToken = Boolean(config.pdvToken.trim());

  return (
    <div
      className="fixed inset-0 z-50 bg-black/55 backdrop-blur-[2px] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pdv-modal-title"
    >
      <div className="bg-linho-card border border-[#E2D9C8] rounded-2xl max-w-lg w-full max-h-[92dvh] flex flex-col overflow-hidden">
        <div className="flex items-center justify-between gap-3 px-5 py-4 border-b border-[#E2D9C8] bg-linho-card shrink-0">
          <div className="min-w-0">
            <h3 id="pdv-modal-title" className="font-serif text-xl font-bold text-oliva">
              Calculadora Cérebro PDV
            </h3>
            <p className="text-[11px] text-[#666B62] truncate">
              Estoque, baixas automáticas e contabilidade integrados
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar configuração do PDV"
            className="p-2 rounded-lg text-[#666B62] hover:text-oliva-escuro hover:bg-linho cursor-pointer"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {/* Status card */}
          <div
            className={`rounded-xl border p-3.5 flex items-start gap-2.5 text-xs ${
              hasSavedToken
                ? 'bg-[#DCFCE7]/60 border-[#22C55E] text-[#166534]'
                : 'bg-[#FEF3C7] border-[#F59E0B] text-[#92400E]'
            }`}
          >
            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
            <div className="space-y-1">
              <p className="font-bold">
                {hasSavedToken
                  ? 'Token salvo! Webhook ativo para cadastrar e dar baixa.'
                  : 'Falta colar e salvar o Token do Calculadora Cérebro PDV'}
              </p>
              <p className="leading-relaxed opacity-90">
                {hasSavedToken
                  ? `Token final: ...${config.pdvToken.trim().slice(-6)} · Agora toque em Sincronizar ou Enviar Catálogo abaixo.`
                  : 'Cole o X-Brecho-Token no campo abaixo e toque em Salvar Token e Configurações.'}
              </p>
            </div>
          </div>

          {localError && (
            <div
              role="alert"
              className="p-3 rounded-xl bg-[#FEE2E2] border border-[#FCA5A5] text-[#991B1B] text-xs font-semibold leading-relaxed"
            >
              {localError}
            </div>
          )}

          {localSuccess && (
            <div
              role="status"
              className="p-3 rounded-xl bg-[#DCFCE7] border border-[#22C55E] text-[#166534] text-xs font-semibold leading-relaxed"
            >
              {localSuccess}
            </div>
          )}

          {lastSyncSummary && (
            <div
              role="status"
              className="p-3 rounded-xl bg-white border border-dourado text-oliva-escuro text-xs font-semibold leading-relaxed"
            >
              {lastSyncSummary}
            </div>
          )}

          <form id="pdv-config-form" onSubmit={handleSave} className="space-y-3.5">
            <div>
              <label
                htmlFor="pdv-store-id"
                className="flex items-center gap-1.5 text-xs font-semibold text-oliva-escuro mb-1.5"
              >
                <Store className="w-3.5 h-3.5 text-oliva" aria-hidden="true" />
                <span>ID da Loja (StoreID)</span>
              </label>
              <input
                id="pdv-store-id"
                type="text"
                value={storeId}
                onChange={(e) => setStoreId(e.target.value)}
                maxLength={120}
                className="w-full px-3.5 py-2 rounded-xl border border-[#E2D9C8] bg-white text-xs font-mono text-texto focus:outline-none focus:border-oliva"
              />
            </div>

            <div>
              <label
                htmlFor="pdv-token"
                className="flex items-center gap-1.5 text-xs font-semibold text-oliva-escuro mb-1.5"
              >
                <KeyRound className="w-3.5 h-3.5 text-oliva" aria-hidden="true" />
                <span>Token Webhook (X-Brecho-Token) *</span>
              </label>
              <div className="relative">
                <input
                  id="pdv-token"
                  type={showToken ? 'text' : 'password'}
                  value={pdvToken}
                  onChange={(e) => setPdvToken(e.target.value)}
                  maxLength={SCHEMA_LIMITS.PDV_TOKEN_MAX}
                  placeholder="Cole aqui o token gerado no PDV"
                  autoComplete="off"
                  className="w-full pl-3.5 pr-10 py-2 rounded-xl border border-[#E2D9C8] bg-white text-xs font-mono text-texto focus:outline-none focus:border-oliva"
                />
                <button
                  type="button"
                  onClick={() => setShowToken((prev) => !prev)}
                  aria-label={showToken ? 'Ocultar token' : 'Mostrar token'}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#666B62] hover:text-oliva-escuro cursor-pointer"
                >
                  {showToken ? (
                    <EyeOff className="w-4 h-4" aria-hidden="true" />
                  ) : (
                    <Eye className="w-4 h-4" aria-hidden="true" />
                  )}
                </button>
              </div>
              <p className="text-[11px] text-[#666B62] mt-1">
                Guardado apenas para a sua conta de administradora (clientes não têm acesso).
              </p>
            </div>

            <label className="flex items-center gap-2.5 p-3 rounded-xl bg-linho border border-[#E2D9C8] cursor-pointer">
              <input
                type="checkbox"
                checked={autoSync}
                onChange={(e) => setAutoSync(e.target.checked)}
                className="w-4 h-4 accent-oliva rounded"
              />
              <span className="text-xs font-medium text-oliva-escuro">
                Enviar automaticamente ao PDV quando cadastrar, editar ou marcar Vendido no site
              </span>
            </label>

            <div>
              <button
                type="button"
                onClick={() => setShowAdvancedUrls((prev) => !prev)}
                className="text-[11px] font-semibold text-oliva underline cursor-pointer"
              >
                {showAdvancedUrls
                  ? 'Ocultar endereços avançados da API'
                  : 'Ver endereços da API do PDV'}
              </button>
              {showAdvancedUrls && (
                <div className="mt-2 space-y-2 p-3 rounded-xl bg-linho border border-[#E2D9C8]">
                  <div>
                    <label
                      htmlFor="pdv-webhook-url"
                      className="block text-[11px] font-semibold text-oliva-escuro mb-1"
                    >
                      POST Webhook URL
                    </label>
                    <input
                      id="pdv-webhook-url"
                      type="url"
                      value={webhookUrl}
                      onChange={(e) => setWebhookUrl(e.target.value)}
                      className="w-full px-3 py-1.5 rounded-lg border border-[#E2D9C8] bg-white text-[11px] font-mono text-texto"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="pdv-outbound-url"
                      className="block text-[11px] font-semibold text-oliva-escuro mb-1"
                    >
                      GET Baixas (Outbound) URL
                    </label>
                    <input
                      id="pdv-outbound-url"
                      type="url"
                      value={outboundUrl}
                      onChange={(e) => setOutboundUrl(e.target.value)}
                      className="w-full px-3 py-1.5 rounded-lg border border-[#E2D9C8] bg-white text-[11px] font-mono text-texto"
                    />
                  </div>
                </div>
              )}
            </div>

            <button
              type="submit"
              disabled={isSaving}
              className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-oliva text-white text-xs font-semibold hover:bg-oliva-escuro transition-colors disabled:opacity-60 cursor-pointer"
            >
              <UploadCloud className="w-4 h-4" aria-hidden="true" />
              <span>{isSaving ? 'Salvando...' : 'Salvar Token e Configurações'}</span>
            </button>
          </form>

          {/* Two-way Sync Actions */}
          <div className="pt-2 border-t border-[#E2D9C8] space-y-2.5">
            <p className="text-xs font-bold text-oliva-escuro">Ações de Sincronização</p>

            <button
              type="button"
              onClick={() => void handleSyncClick()}
              disabled={isSyncingOutbound || isPushingCatalog}
              className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-[#EAE2D3] border border-dourado text-oliva-escuro text-xs font-bold hover:bg-[#E2D9C8] transition-colors disabled:opacity-60 cursor-pointer"
            >
              <RefreshCw
                className={`w-4 h-4 ${isSyncingOutbound ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
              <span>
                {isSyncingOutbound
                  ? 'Buscando baixas do balcão...'
                  : 'Sincronizar Baixas da Loja Física'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => void handlePushClick()}
              disabled={isPushingCatalog || isSyncingOutbound || catalogCount === 0}
              className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl border border-oliva bg-white text-oliva text-xs font-semibold hover:bg-linho transition-colors disabled:opacity-60 cursor-pointer"
            >
              <Send className="w-3.5 h-3.5" aria-hidden="true" />
              <span>
                {isPushingCatalog && pushProgress
                  ? `Enviando catálogo (${pushProgress.current}/${pushProgress.total})...`
                  : `Enviar Catálogo Atual para o PDV (${catalogCount} peças)`}
              </span>
            </button>
          </div>

          {/* Collection Hint for Aba 2 */}
          <div className="rounded-xl bg-linho border border-[#E2D9C8] p-3 text-[11px] text-[#666B62] leading-relaxed">
            <p className="font-bold text-oliva-escuro mb-0.5">
              Dica se usar a Aba 2 (Conectar Firebase do Site) no PDV:
            </p>
            <p>
              Na tela do PDV, toque na opção de coleção{' '}
              <strong className="text-oliva">pecas</strong> (em vez de <em>pieces</em>) e
              mantenha seu login Google <strong>denisejesusdasilva1988@gmail.com</strong> ativo.
            </p>
          </div>

        </div>
      </div>
    </div>
  );
};
