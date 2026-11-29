import { Component, type ErrorInfo, type ReactNode } from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, message: error.message || 'Unexpected application error' };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('ErrorBoundary caught:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center p-6 bg-[#F5F5F7] dark:bg-black text-[#1D1D1F] dark:text-[#F5F5F7]">
          <div className="max-w-md w-full bg-white dark:bg-[#161617] border border-black/[0.08] dark:border-white/[0.1] rounded-2xl p-6 space-y-4 text-center">
            <AlertTriangle className="w-8 h-8 text-[#D70015] dark:text-[#FF453A] mx-auto" />
            <h2 className="text-base font-extrabold">حدث خطأ غير متوقع · Something went wrong</h2>
            <p className="text-xs text-[#6E6E73] dark:text-[#86868B] break-words">
              {this.state.message}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#0071E3] hover:bg-[#0077ED] text-white text-xs font-bold"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>إعادة التحميل · Reload</span>
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
