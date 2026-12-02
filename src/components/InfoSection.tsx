import React from 'react';
import { MapPin, Package, ShoppingBag, Truck } from 'lucide-react';

export const InfoSection: React.FC = () => {
  return (
    <section
      id="entrega"
      className="mt-12 bg-[#FFFDF9] border border-[#E2D9C8] rounded-2xl p-6 sm:p-8"
    >
      <div className="max-w-2xl mb-6">
        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#3B4A38] mb-1.5">
          Envio e Retirada
        </p>
        <h2 className="font-serif text-2xl sm:text-3xl font-bold text-[#293527] text-balance">
          Como Comprar, Retirar e Receber
        </h2>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-[#F7F3EB] border border-[#E2D9C8] rounded-xl p-5">
          <div className="flex items-center gap-2.5 text-[#3B4A38] font-semibold text-sm mb-2">
            <MapPin className="w-4 h-4 shrink-0" aria-hidden="true" />
            <h3>Retirada em Madureira (Sábados)</h3>
          </div>
          <p className="text-sm text-[#666B62] leading-relaxed">
            Retirada gratuita aos sábados, das 10h às 13h, no estacionamento do Vezzo em Madureira
            (combinar antes pelo WhatsApp).
          </p>
        </div>

        <div className="bg-[#F7F3EB] border border-[#E2D9C8] rounded-xl p-5">
          <div className="flex items-center gap-2.5 text-[#3B4A38] font-semibold text-sm mb-2">
            <Truck className="w-4 h-4 shrink-0" aria-hidden="true" />
            <h3>Entrega Local no Rio de Janeiro</h3>
          </div>
          <p className="text-sm text-[#666B62] leading-relaxed">
            Enviamos por Moto Entrega, Uber Flash ou 99 Entrega para todo o RJ (taxa consultada na
            hora pelo CEP).
          </p>
        </div>

        <div className="bg-[#F7F3EB] border border-[#E2D9C8] rounded-xl p-5">
          <div className="flex items-center gap-2.5 text-[#3B4A38] font-semibold text-sm mb-2">
            <Package className="w-4 h-4 shrink-0" aria-hidden="true" />
            <h3>Envio para Todo o Brasil</h3>
          </div>
          <p className="text-sm text-[#666B62] leading-relaxed">
            Despachamos com frete econômico via Super Frete (Correios / transportadoras) com código
            de rastreio.
          </p>
        </div>

        <div id="atacado" className="bg-[#F7F3EB] border border-[#E2D9C8] rounded-xl p-5">
          <div className="flex items-center gap-2.5 text-[#3B4A38] font-semibold text-sm mb-2">
            <ShoppingBag className="w-4 h-4 shrink-0" aria-hidden="true" />
            <h3>Varejo &amp; Atacado</h3>
          </div>
          <p className="text-sm text-[#666B62] leading-relaxed">
            Compre peças avulsas, aproveite o Kit 4 Peças (leve 5!) ou consulte condições especiais
            de lotes no atacado.
          </p>
        </div>
      </div>
    </section>
  );
};
