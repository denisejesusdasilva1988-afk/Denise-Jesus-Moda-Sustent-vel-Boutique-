import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  CreditCard,
  FileText,
  Lock,
  LogIn,
  MessageCircle,
  ShieldCheck,
  Sparkles,
  Store,
  Trash2,
  X,
} from 'lucide-react';
import { STORE_INFO } from '../types';
import { buildWhatsAppLink } from '../utils/media';

export type InfoPageTab = 'sobre' | 'termos' | 'privacidade' | 'excluir-conta';

interface InfoPagesModalProps {
  isOpen: boolean;
  initialTab?: InfoPageTab;
  brandName?: string;
  whatsappNumber?: string;
  whatsappDisplay?: string;
  onClose: () => void;
  onOpenLogin: () => void;
  onOpenCheckout?: () => void;
}

const TABS: { id: InfoPageTab; label: string; icon: React.ReactNode }[] = [
  { id: 'sobre', label: 'Sobre o App', icon: <Store className="w-3.5 h-3.5" aria-hidden="true" /> },
  { id: 'termos', label: 'Termos de Uso', icon: <FileText className="w-3.5 h-3.5" aria-hidden="true" /> },
  { id: 'privacidade', label: 'Privacidade (LGPD)', icon: <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" /> },
  { id: 'excluir-conta', label: 'Excluir Conta', icon: <Trash2 className="w-3.5 h-3.5" aria-hidden="true" /> },
];

export const InfoPagesModal: React.FC<InfoPagesModalProps> = ({
  isOpen,
  initialTab = 'sobre',
  brandName = STORE_INFO.brandName,
  whatsappNumber = STORE_INFO.whatsappNumber,
  whatsappDisplay = STORE_INFO.whatsappDisplay,
  onClose,
  onOpenLogin,
  onOpenCheckout,
}) => {
  const [activeTab, setActiveTab] = useState<InfoPageTab>(initialTab);

  useEffect(() => {
    if (isOpen) {
      setActiveTab(initialTab);
    }
  }, [isOpen, initialTab]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const waInterest = buildWhatsAppLink(
    whatsappNumber,
    'Olá! Vi a página de apresentação do Site Inteligente para Lojista + Calculadora Cérebro PDV e quero saber como ativar para a minha loja.',
  );

  const waDeletion = buildWhatsAppLink(
    whatsappNumber,
    'Olá! Gostaria de solicitar a exclusão da minha conta e dos meus dados cadastrados no aplicativo Site Inteligente para Lojista.',
  );

  const mailDeletion = `mailto:${STORE_INFO.adminEmail}?subject=${encodeURIComponent(
    'Solicitação de Exclusão de Conta e Dados',
  )}&body=${encodeURIComponent(
    'Olá! Solicito a exclusão da minha conta Google vinculada ao aplicativo Site Inteligente para Lojista e dos dados associados.\n\nE-mail da conta: \nMotivo (opcional): ',
  )}`;

  const lastUpdated = '20 de dezembro de 2026';

  return (
    <div
      className="fixed inset-0 z-50 bg-black/55 backdrop-blur-[2px] flex items-center justify-center p-3 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-labelledby="info-pages-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-4xl max-h-[90vh] bg-linho-card border border-[#E2D9C8] rounded-2xl overflow-hidden flex flex-col shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="bg-oliva-escuro text-white px-5 sm:px-7 py-4 flex items-center justify-between gap-4 border-b-2 border-dourado">
          <div className="min-w-0">
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#F7E7C4]">
              Ecossistema Cérebro PDV · Informações Oficiais
            </p>
            <h2
              id="info-pages-title"
              className="font-serif text-xl sm:text-2xl font-bold leading-tight truncate"
            >
              {activeTab === 'sobre' && 'Site Inteligente para Lojista'}
              {activeTab === 'termos' && 'Termos de Uso'}
              {activeTab === 'privacidade' && 'Política de Privacidade (LGPD)'}
              {activeTab === 'excluir-conta' && 'Exclusão de Conta e Dados'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar janela"
            className="p-2 rounded-lg text-white/80 hover:text-white hover:bg-white/10 transition-colors cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        {/* Tab Bar */}
        <div
          role="tablist"
          aria-label="Seções institucionais"
          className="px-4 sm:px-7 py-3 bg-linho border-b border-[#E2D9C8] flex items-center gap-2 overflow-x-auto"
        >
          {TABS.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  active
                    ? 'bg-oliva text-white'
                    : 'bg-linho-card border border-[#E2D9C8] text-texto hover:bg-[#EAE2D3]'
                }`}
              >
                {tab.icon}
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-5 sm:px-7 py-6 space-y-6 text-sm text-texto leading-relaxed">
          {activeTab === 'sobre' && (
            <>
              <div className="bg-linho border border-[#E2D9C8] rounded-2xl p-5 sm:p-6 space-y-3">
                <p className="text-xs font-semibold uppercase tracking-[0.14em] text-oliva">
                  Para Lojas de Roupa, Brechós, Lojas do 10 &amp; Atacado
                </p>
                <h3 className="font-serif text-2xl font-bold text-oliva-escuro text-balance">
                  Sua vitrine profissional no celular, integrada à gestão do seu negócio
                </h3>
                <p className="text-[#5E635A] text-sm leading-relaxed">
                  O <strong>Site Inteligente para Lojista</strong> é uma vitrine online única e
                  100% editável — funciona tanto para <strong>loja de roupa tradicional</strong>{' '}
                  (grade PP a G3 Plus Size, numeração 34 a 50 e controle de estoque) quanto para{' '}
                  <strong>brechó / loja do 10</strong>, conjuntos, lotes e fardos. Integrado à{' '}
                  <strong>Calculadora Cérebro PDV</strong>, ele conecta seu caixa físico às suas
                  vendas online sem comissão por pedido.
                </p>
                <div className="flex flex-wrap items-center gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenLogin();
                    }}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-oliva text-white text-xs sm:text-sm font-semibold hover:bg-oliva-escuro transition-colors cursor-pointer"
                  >
                    <LogIn className="w-4 h-4" aria-hidden="true" />
                    <span>Área do Lojista (Login)</span>
                  </button>
                  <a
                    href={waInterest}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#25D366] text-white text-xs sm:text-sm font-semibold hover:bg-[#1EBE5B] transition-colors"
                  >
                    <MessageCircle className="w-4 h-4" aria-hidden="true" />
                    <span>Quero para minha loja</span>
                  </a>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="bg-linho border border-[#E2D9C8] rounded-xl p-4 space-y-2">
                  <p className="text-xs font-bold uppercase tracking-wider text-oliva">
                    O que já está pronto hoje
                  </p>
                  <ul className="space-y-1.5 text-xs sm:text-[13px] text-texto">
                    {[
                      'Cores, logo, nome, banner, categorias, horários e rodapé editáveis.',
                      '1 toque para alternar entre Loja de Roupa Tradicional e Brechó.',
                      'Estoque por tamanho (PP–G3 Plus Size, 34–50 e personalizado).',
                      'Até 25 fotos e vídeos por peça + escolha da foto principal da capa.',
                      'Sacola de compras e envio do pedido com tamanho direto pro WhatsApp.',
                      'Agenda presencial com hora marcada e notificações push para clientes.',
                    ].map((line) => (
                      <li key={line} className="flex items-start gap-2">
                        <CheckCircle2
                          className="w-4 h-4 text-oliva shrink-0 mt-0.5"
                          aria-hidden="true"
                        />
                        <span>{line}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="bg-linho border border-dourado rounded-xl p-4 space-y-2">
                  <p className="text-xs font-bold uppercase tracking-wider text-oliva-escuro flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-dourado" aria-hidden="true" />
                    <span>Recursos Inteligentes &amp; Futuros</span>
                  </p>
                  <ul className="space-y-1.5 text-xs sm:text-[13px] text-texto">
                    {[
                      'Integração automática com a Calculadora Cérebro PDV (baixa de vendas).',
                      'Checkout online direto no site (Pix/Cartão com status estilo marketplace).',
                      'Provador Virtual com IA (opcional por créditos): cliente vê a peça na própria foto.',
                      'Modelos futuros: Mercadinho/Adega/Lanches e Salão de Beleza (Antes & Depois).',
                    ].map((line) => (
                      <li key={line} className="flex items-start gap-2">
                        <CheckCircle2
                          className="w-4 h-4 text-dourado shrink-0 mt-0.5"
                          aria-hidden="true"
                        />
                        <span>{line}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="space-y-3">
                <h4 className="font-serif text-xl font-bold text-oliva-escuro">
                  Planos e Recursos
                </h4>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
                  <div className="bg-oliva-escuro text-white border border-dourado rounded-xl p-4 space-y-1.5">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-dourado">
                      Disponível agora
                    </p>
                    <p className="font-serif text-lg font-bold">
                      Site Inteligente
                    </p>
                    <p className="text-sm font-bold text-[#F7E7C4] tabular-nums">
                      R$ 29,90 / mês
                    </p>
                    <p className="text-xs text-white/85">
                      Vitrine editável completa, medidas em cm (incluindo braço), resumo de estoque, agenda e pedidos no WhatsApp.
                    </p>
                  </div>

                  <div className="bg-linho border border-[#E2D9C8] rounded-xl p-4 space-y-1.5">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-[#5E635A]">
                      Sem mensalidade extra
                    </p>
                    <p className="font-serif text-lg font-bold text-oliva-escuro">
                      Provador &amp; Vídeos IA
                    </p>
                    <p className="text-sm font-bold text-oliva tabular-nums">
                      Foto R$ 1,00 · Vídeo 8s R$ 4,00
                    </p>
                    <p className="text-xs text-[#5E635A]">
                      Avulso ou pacote: foto no corpo R$ 1,00 · vídeo Lite de 8 segundos (com áudio/fala) R$ 4,00.
                    </p>
                  </div>

                  <div className="bg-linho border border-[#E2D9C8] rounded-xl p-4 space-y-1.5">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-[#5E635A]">
                      Em breve na Play Store
                    </p>
                    <p className="font-serif text-lg font-bold text-oliva-escuro">
                      Calculadora Cérebro PDV
                    </p>
                    <p className="text-sm font-bold text-oliva tabular-nums">
                      Lançamento futuro
                    </p>
                    <p className="text-xs text-[#5E635A]">
                      Caixa completo, despesas fixas, Pix/maquininha, precificação inteligente e suporte com IA.
                    </p>
                  </div>
                </div>
                <p className="text-[11px] text-[#5E635A]">
                  * O valor de <strong>R$ 29,90/mês</strong> é referente ao uso da vitrine online. Fotos e vídeos com IA são opcionais (compra avulsa ou pacote, sem mensalidade obrigatória).
                </p>
                {onOpenCheckout && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenCheckout();
                    }}
                    className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-oliva text-white text-sm font-bold hover:bg-oliva-escuro transition-colors cursor-pointer"
                  >
                    <CreditCard className="w-4 h-4" aria-hidden="true" />
                    <span>Pagar ou Escolher Pacote no Site</span>
                  </button>
                )}
              </div>
            </>
          )}

          {activeTab === 'termos' && (
            <div className="space-y-4">
              <p className="text-xs text-[#5E635A]">
                Última atualização: {lastUpdated} · Aplicativo{' '}
                <strong>Site Inteligente para Lojista ({brandName})</strong>
              </p>

              <section className="space-y-1.5">
                <h3 className="font-serif text-lg font-bold text-oliva-escuro">
                  1. Objeto e Aceitação
                </h3>
                <p className="text-xs sm:text-[13px]">
                  Estes Termos de Uso regulam a utilização da plataforma{' '}
                  <strong>Site Inteligente para Lojista</strong> e de suas integrações com a{' '}
                  <strong>Calculadora Cérebro PDV</strong>. Ao acessar a vitrine ou realizar login
                  como lojista, você declara ter lido e concordado com estes termos e com a Política
                  de Privacidade.
                </p>
              </section>

              <section className="space-y-1.5">
                <h3 className="font-serif text-lg font-bold text-oliva-escuro">
                  2. Responsabilidade de Cada Loja
                </h3>
                <p className="text-xs sm:text-[13px]">
                  O aplicativo fornece a <strong>ferramenta tecnológica</strong> de vitrine digital,
                  organização de estoque, agenda e integração. Preços, veracidade das descrições,
                  qualidade dos produtos, disponibilidade, pagamentos, entregas, trocas, garantias e
                  atendimento ao consumidor são de <strong>responsabilidade exclusiva de cada
                  lojista anunciante</strong>.
                </p>
              </section>

              <section className="space-y-1.5">
                <h3 className="font-serif text-lg font-bold text-oliva-escuro">
                  3. Ativação e Assinatura Mensal
                </h3>
                <p className="text-xs sm:text-[13px]">
                  O acesso ao painel administrativo e à vitrine pública do{' '}
                  <strong>Site Inteligente para Lojista</strong> é liberado mediante contratação e
                  confirmação do pagamento do plano mensal escolhido (com limites técnicos de peças,
                  fotos e vídeos). Em caso de não renovação ou cancelamento, o acesso é pausado
                  automaticamente, permanecendo os dados preservados por prazo razoável para
                  reativação ou exclusão mediante solicitação.
                </p>
              </section>

              <section className="space-y-1.5">
                <h3 className="font-serif text-lg font-bold text-oliva-escuro">
                  4. Recursos Opcionais com IA (Provador Virtual)
                </h3>
                <p className="text-xs sm:text-[13px]">
                  Funcionalidades baseadas em inteligência artificial generativa (como provador
                  virtual por foto ou vídeo de modelo virtual) são opcionais e oferecidas mediante
                  aquisição de pacotes de créditos ou plano específico. Resultados gerados por IA
                  são ilustrativos e podem variar em relação ao caimento real da peça.
                </p>
              </section>

              <section className="space-y-1.5">
                <h3 className="font-serif text-lg font-bold text-oliva-escuro">
                  5. Uso Adequado e Proibições
                </h3>
                <p className="text-xs sm:text-[13px]">
                  É proibido publicar produtos ilegais, conteúdo ofensivo, fotos de terceiros sem
                  autorização, violar direitos autorais ou tentar acessar contas, painéis ou dados
                  de outras lojas. O descumprimento pode resultar na suspensão imediata do acesso.
                </p>
              </section>

              <section className="space-y-1.5">
                <h3 className="font-serif text-lg font-bold text-oliva-escuro">
                  6. Contato e Atualizações
                </h3>
                <p className="text-xs sm:text-[13px]">
                  Estes termos podem ser atualizados para refletir melhorias no aplicativo ou
                  exigências legais. Dúvidas:{' '}
                  <a
                    href={`mailto:${STORE_INFO.adminEmail}`}
                    className="font-semibold text-oliva underline"
                  >
                    {STORE_INFO.adminEmail}
                  </a>{' '}
                  · WhatsApp {whatsappDisplay}.
                </p>
              </section>
            </div>
          )}

          {activeTab === 'privacidade' && (
            <div className="space-y-4">
              <p className="text-xs text-[#5E635A]">
                Última atualização: {lastUpdated} · Em conformidade com a LGPD (Lei nº 13.709/2018)
              </p>

              <section className="space-y-1.5">
                <h3 className="font-serif text-lg font-bold text-oliva-escuro">
                  1. Quais dados coletamos
                </h3>
                <ul className="list-disc pl-5 space-y-1 text-xs sm:text-[13px]">
                  <li>
                    <strong>Lojista / Administradora:</strong> nome, e-mail e identificador de conta
                    Google (utilizados exclusivamente para autenticação segura no painel de gestão).
                  </li>
                  <li>
                    <strong>Clientes visitantes da vitrine:</strong> <strong>não exigimos login</strong>{' '}
                    para navegar ou enviar pedidos pelo WhatsApp.
                  </li>
                  <li>
                    <strong>Agendamento presencial (opcional):</strong> nome, telefone/WhatsApp e
                    observações enviadas voluntariamente pela cliente para confirmar horário de
                    visita.
                  </li>
                  <li>
                    <strong>Catálogo e configurações da loja:</strong> fotos, vídeos, preços,
                    descrições, endereço comercial e preferências visuais cadastrados pela própria
                    loja.
                  </li>
                  <li>
                    <strong>Notificações Push (opcional):</strong> permissão concedida
                    voluntariamente no navegador/dispositivo para receber avisos de novidades.
                  </li>
                </ul>
              </section>

              <section className="space-y-1.5">
                <h3 className="font-serif text-lg font-bold text-oliva-escuro">
                  2. Fotos enviadas ao Provador Virtual com IA (quando ativado)
                </h3>
                <p className="text-xs sm:text-[13px]">
                  Quando o recurso opcional de Provador Virtual estiver disponível, a foto enviada
                  pela cliente será utilizada <strong>exclusivamente para gerar a prévia visual</strong>{' '}
                  da peça no momento do uso. Não comercializamos essas imagens nem as armazenamos
                  permanentemente no catálogo público sem consentimento expresso da usuária.
                </p>
              </section>

              <section className="space-y-1.5">
                <h3 className="font-serif text-lg font-bold text-oliva-escuro">
                  3. Como protegemos e compartilhamos dados
                </h3>
                <p className="text-xs sm:text-[13px]">
                  Os dados são armazenados em nuvem segura (<strong>Google Firebase</strong>) com
                  autenticação verificada e regras rígidas de permissão por perfil — dados privados
                  de clientes e credenciais de integração nunca ficam abertos ao público.{' '}
                  <strong>Nunca vendemos dados pessoais</strong> a terceiros.
                </p>
              </section>

              <section className="space-y-1.5">
                <h3 className="font-serif text-lg font-bold text-oliva-escuro">
                  4. Seus direitos (LGPD)
                </h3>
                <p className="text-xs sm:text-[13px]">
                  A qualquer momento você pode solicitar confirmação, correção, exportação ou{' '}
                  <strong>exclusão completa</strong> dos seus dados pessoais usando a aba{' '}
                  <button
                    type="button"
                    onClick={() => setActiveTab('excluir-conta')}
                    className="font-semibold text-oliva underline cursor-pointer"
                  >
                    Excluir Conta
                  </button>{' '}
                  ou entrando em contato pelo e-mail{' '}
                  <a
                    href={`mailto:${STORE_INFO.adminEmail}`}
                    className="font-semibold text-oliva underline"
                  >
                    {STORE_INFO.adminEmail}
                  </a>
                  .
                </p>
              </section>
            </div>
          )}

          {activeTab === 'excluir-conta' && (
            <div className="space-y-4">
              <div className="bg-[#FEF2F2] border border-[#FECACA] rounded-xl p-4 flex items-start gap-3">
                <Lock className="w-5 h-5 text-[#991B1B] shrink-0 mt-0.5" aria-hidden="true" />
                <div className="space-y-1 text-xs sm:text-[13px] text-[#7F1D1D]">
                  <p className="font-bold">Como solicitar a exclusão da sua conta e dados</p>
                  <p>
                    Em cumprimento às diretrizes da LGPD e da Google Play Store, você pode pedir a
                    remoção definitiva da sua conta Google vinculada, registros de agendamento ou
                    dados da sua loja a qualquer momento.
                  </p>
                </div>
              </div>

              <div className="bg-linho border border-[#E2D9C8] rounded-xl p-5 space-y-2.5 text-xs sm:text-[13px]">
                <p className="font-bold text-oliva-escuro">O que será excluído:</p>
                <ul className="list-disc pl-5 space-y-1 text-texto">
                  <li>Vínculo da sua conta Google e permissões de acesso administrativo.</li>
                  <li>Dados pessoais de agendamentos enviados em seu nome/WhatsApp.</li>
                  <li>Configurações, produtos e mídias cadastrados exclusivamente na sua loja.</li>
                </ul>
                <p className="text-[11px] text-[#5E635A] pt-1">
                  Prazo de atendimento: até <strong>7 dias úteis</strong> após a confirmação de
                  titularidade. Dados que precisem ser mantidos por obrigação legal/fiscal serão
                  arquivados apenas pelo período exigido em lei.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <a
                  href={mailDeletion}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-oliva text-white text-xs sm:text-sm font-semibold hover:bg-oliva-escuro transition-colors"
                >
                  <Trash2 className="w-4 h-4" aria-hidden="true" />
                  <span>Solicitar Exclusão por E-mail</span>
                </a>
                <a
                  href={waDeletion}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#25D366] text-white text-xs sm:text-sm font-semibold hover:bg-[#1EBE5B] transition-colors"
                >
                  <MessageCircle className="w-4 h-4" aria-hidden="true" />
                  <span>Solicitar pelo WhatsApp</span>
                </a>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 sm:px-7 py-3.5 bg-linho border-t border-[#E2D9C8] flex flex-wrap items-center justify-between gap-3">
          <p className="text-[11px] text-[#5E635A]">
            Responsável: Denise Jesus da Silva · {STORE_INFO.adminEmail}
          </p>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg bg-oliva-escuro text-white text-xs font-semibold hover:bg-oliva transition-colors cursor-pointer"
          >
            Fechar
          </button>
        </div>
      </div>
    </div>
  );
};
