import React from 'react';

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error.message || 'Erro inesperado ao carregar a vitrine.',
    };
  }

  render() {
    if (this.state.hasError) {
      let friendly =
        'Ocorreu um erro de comunicação com o banco de dados. Tente recarregar a página.';
      try {
        const parsed = JSON.parse(this.state.errorMessage);
        if (parsed?.error?.includes('permission') || parsed?.error?.includes('Missing or insufficient')) {
          friendly =
            'Você não tem permissão para realizar esta ação. Entre com a conta Google de administradora da loja.';
        } else if (
          typeof parsed?.error === 'string' &&
          parsed.error.toLowerCase().includes('quota')
        ) {
          friendly =
            'O limite diário gratuito de leituras do banco de dados foi atingido hoje. A cota renova automaticamente à meia-noite (horário do Pacífico / cerca de 5h no Brasil).';
        }
      } catch {
        // Keep friendly default message
      }

      return (
        <div className="min-h-screen bg-[#F7F3EB] text-[#2D312B] flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-[#FFFDF9] border border-[#E2D9C8] rounded-2xl p-8 text-center shadow-sm">
            <h2 className="font-serif text-2xl font-bold text-[#3B4A38] mb-3">
              Ops, algo saiu do esperado
            </h2>
            <p className="text-sm text-[#666B62] mb-6 leading-relaxed">{friendly}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-5 py-2.5 rounded-lg bg-[#3B4A38] text-white text-sm font-semibold hover:bg-[#293527] transition-colors cursor-pointer"
            >
              Recarregar Vitrine
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
