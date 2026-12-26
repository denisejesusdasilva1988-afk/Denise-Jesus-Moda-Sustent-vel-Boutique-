import React from 'react';
import {
  MapPin,
  MessageCircle,
  Package,
  ShoppingBag,
  Sparkles,
  Tag,
  Truck,
} from 'lucide-react';
import { STORE_INFO } from '../types';
import { buildWhatsAppLink } from '../utils/media';

interface PricingMethodBannerProps {
  whatsappNumber?: string;
}

export const PricingMethodBanner: React.FC<PricingMethodBannerProps> = ({
  whatsappNumber = STORE_INFO.whatsappNumber,
}) => {
  const makeWaLink = (text: string) => buildWhatsAppLink(whatsappNumber, text);

  return (
    <section
      id="novo-metodo"
      aria-label="Tabela de preços, combos e retiradas"
      className="max-w-[1200px] mx-auto px-4 sm:px-6 mt-6 sm:mt-8"
    >
      <div className="bg-linho-card border border-dourado rounded-2xl p-5 sm:p-7 space-y-5">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-oliva mb-1">
              Novo Método de Trabalho · Varejo &amp; Atacado
            </p>
            <h2 className="font-serif text-2xl sm:text-3xl font-bold text-oliva-escuro text-balance">
              Valores, Combos &amp; Retirada em Madureira
            </h2>
          </div>
          <p className="text-xs text-[#666B62]">
            Toque em qualquer opção para combinar direto no WhatsApp
          </p>
        </div>

        {/* Destaque principal: 30 peças por R$ 150,00 */}
        <div className="rounded-2xl bg-oliva-escuro text-white border border-dourado p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-dourado text-oliva-escuro text-[11px] font-bold uppercase tracking-wider">
              <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Mais Pedido · Frete Grátis</span>
            </span>
            <h3 className="font-serif text-2xl sm:text-3xl font-bold text-linho-card tabular-nums">
              30 Peças por R$ 150,00
            </h3>
            <p className="text-sm text-linho/90 tabular-nums">
              Sai apenas <strong className="text-dourado">R$ 5,00 cada</strong> ·{' '}
              <strong>Frete grátis</strong> via Correios / SuperFrete
            </p>
          </div>
          <a
            href={makeWaLink(
              'Olá Denise! Vi o banner de *30 peças por R$ 150,00 (R$ 5,00 cada) com frete grátis pelo Correios/SuperFrete* e quero saber como montar o meu!',
            )}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#25D366] text-white text-sm font-bold hover:bg-[#1EBE5B] transition-colors shrink-0"
          >
            <MessageCircle className="w-4 h-4" aria-hidden="true" />
            <span>Quero 30 Peças</span>
          </a>
        </div>

        {/* Grade de banners do novo método */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          {/* 3 peças por R$ 10 */}
          <div className="rounded-xl bg-linho border border-dourado p-4 flex flex-col justify-between gap-3">
            <div className="space-y-1.5">
              <div className="flex items-center gap-2 text-oliva">
                <Tag className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span className="text-[11px] font-bold uppercase tracking-wide">
                  Combo Econômico
                </span>
              </div>
              <h3 className="font-serif text-xl font-bold text-oliva-escuro tabular-nums">
                3 Peças por R$ 10,00
              </h3>
              <p className="text-xs text-[#5E635A] leading-relaxed">
                <strong className="text-oliva-escuro">Frete grátis</strong> · Correios ou Uber por
                perto
              </p>
            </div>
            <a
              href={makeWaLink(
                'Olá Denise! Tenho interesse no combo de *3 peças por R$ 10,00* (frete grátis Correios ou Uber por perto). Pode me passar os detalhes?',
              )}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg bg-oliva text-white text-xs font-bold hover:bg-oliva-escuro transition-colors"
            >
              <MessageCircle className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Quero Esse Combo</span>
            </a>
          </div>

          {/* 1 peça avulsa */}
          <div className="rounded-xl bg-linho border border-[#E2D9C8] p-4 flex flex-col justify-between gap-3">
            <div className="space-y-1.5">
              <div className="flex items-center gap-2 text-oliva">
                <ShoppingBag className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span className="text-[11px] font-bold uppercase tracking-wide">Peça Avulsa</span>
              </div>
              <h3 className="font-serif text-xl font-bold text-oliva-escuro tabular-nums">
                R$ 5,00 a R$ 20,00
              </h3>
              <p className="text-xs text-[#5E635A] leading-relaxed">
                1 peça selecionada e higienizada direto da vitrine.
              </p>
            </div>
            <a
              href={makeWaLink(
                'Olá Denise! Quero escolher *1 peça avulsa (R$ 5,00 a R$ 20,00)*. Quais estão disponíveis?',
              )}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg border border-oliva bg-white text-oliva-escuro text-xs font-bold hover:bg-[#EAE2D3] transition-colors"
            >
              <MessageCircle className="w-3.5 h-3.5 text-oliva" aria-hidden="true" />
              <span>Consultar Peça</span>
            </a>
          </div>

          {/* Bolsas e acessórios */}
          <div className="rounded-xl bg-linho border border-[#E2D9C8] p-4 flex flex-col justify-between gap-3">
            <div className="space-y-1.5">
              <div className="flex items-center gap-2 text-oliva">
                <Sparkles className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span className="text-[11px] font-bold uppercase tracking-wide">Especial</span>
              </div>
              <h3 className="font-serif text-xl font-bold text-oliva-escuro">
                Bolsas &amp; Acessórios
              </h3>
              <p className="text-xs text-[#5E635A] leading-relaxed">
                Modelos selecionados. <strong className="text-oliva-escuro">Consultar preços</strong>{' '}
                pelo WhatsApp.
              </p>
            </div>
            <a
              href={makeWaLink(
                'Olá Denise! Quero *consultar os preços das bolsas e acessórios* disponíveis.',
              )}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg border border-oliva bg-white text-oliva-escuro text-xs font-bold hover:bg-[#EAE2D3] transition-colors"
            >
              <MessageCircle className="w-3.5 h-3.5 text-oliva" aria-hidden="true" />
              <span>Consultar Preços</span>
            </a>
          </div>

          {/* 100 a 200 peças */}
          <div className="rounded-xl bg-linho border border-dourado p-4 flex flex-col justify-between gap-3">
            <div className="space-y-1.5">
              <div className="flex items-center gap-2 text-oliva">
                <Package className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span className="text-[11px] font-bold uppercase tracking-wide">
                  Atacado / Revenda
                </span>
              </div>
              <h3 className="font-serif text-xl font-bold text-oliva-escuro tabular-nums">
                100 a 200 Peças
              </h3>
              <p className="text-xs text-[#5E635A] leading-relaxed tabular-nums">
                <strong className="text-oliva-escuro">R$ 3,33 cada</strong> · Consultar entregas
                (SuperFrete grátis na retirada em Madureira)
              </p>
            </div>
            <a
              href={makeWaLink(
                'Olá Denise! Tenho interesse no lote de *100 a 200 peças por R$ 3,33 cada*. Pode me passar as opções de entrega?',
              )}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg bg-oliva text-white text-xs font-bold hover:bg-oliva-escuro transition-colors"
            >
              <MessageCircle className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Consultar Atacado</span>
            </a>
          </div>
        </div>

        {/* Banner de retirada em Madureira / Correios SuperFrete */}
        <div className="rounded-xl bg-white border border-dourado p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2 text-oliva text-xs font-bold uppercase tracking-wide">
              <MapPin className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Retirada em Madureira (Correios) · Sextas ou Sábados</span>
            </div>
            <p className="text-sm font-semibold text-oliva-escuro">
              R. Carolina Machado, 534 — Galeria Opção Feira Shopping (Ponto Postal)
            </p>
            <p className="text-xs text-[#5E635A] leading-relaxed tabular-nums">
              <strong className="text-oliva-escuro">SuperFrete (Correios) grátis</strong> para
              pedidos de <strong>100 a 200 peças</strong>. · CEP origem (Santa Cruz):{' '}
              <strong>23510-405</strong> · CEP destino (Madureira): aprox.{' '}
              <strong>21351-050</strong> (confirme no cadastro do Ponto Postal Opção Feira
              Shopping).
            </p>
          </div>
          <a
            href={makeWaLink(
              'Olá Denise! Quero combinar *retirada em Madureira (Correios — R. Carolina Machado, 534)* na sexta ou sábado.',
            )}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#25D366] text-white text-xs sm:text-sm font-bold hover:bg-[#1EBE5B] transition-colors shrink-0"
          >
            <Truck className="w-4 h-4" aria-hidden="true" />
            <span>Combinar Retirada</span>
          </a>
        </div>
      </div>
    </section>
  );
};
