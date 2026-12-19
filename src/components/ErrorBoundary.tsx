import { AlertTriangle, RotateCcw } from 'lucide-react';
import { Component, ErrorInfo, ReactNode } from 'react';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error.message || 'Ocorreu um erro inesperado.',
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('eCart ErrorBoundary caught:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#4a5759] text-[#dedbd2] flex items-center justify-center p-4">
          <div className="max-w-md w-full rounded-3xl bg-[#3f4b4d] border border-[#dedbd2]/15 p-6 space-y-4 text-center">
            <div className="w-12 h-12 rounded-2xl bg-[#364143] text-[#edafb8] flex items-center justify-center mx-auto">
              <AlertTriangle className="w-6 h-6" aria-hidden="true" />
            </div>
            <div className="space-y-1.5">
              <h1 className="text-xl font-bold text-[#f7e1d7]">Algo saiu do esperado</h1>
              <p className="text-sm text-[#dedbd2]/80 break-words">
                Não foi possível concluir esta operação agora. Tente recarregar o aplicativo.
              </p>
            </div>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="min-h-[46px] px-5 py-2.5 rounded-2xl bg-[#edafb8] hover:bg-[#f7e1d7] text-[#232b2d] text-sm font-bold inline-flex items-center gap-2 transition-colors cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" aria-hidden="true" />
              <span>Recarregar eCart</span>
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
