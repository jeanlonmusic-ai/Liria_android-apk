import React from 'react';

interface State {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  State
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, errorMessage: error.message || 'Error inesperado' };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#0B0D11] text-[#F1F3F7] flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-[#131720] border border-white/10 rounded-2xl p-6 space-y-4">
            <h2 className="text-xl font-semibold text-[#F1F3F7]">Liria detectó una interrupción</h2>
            <p className="text-sm text-[#A1A9B8] leading-relaxed">{this.state.errorMessage}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-4 py-2.5 rounded-lg bg-[#D4A853] text-[#0B0D11] text-sm font-semibold hover:bg-[#E5BE6F] transition-colors"
            >
              Reiniciar interfaz
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
