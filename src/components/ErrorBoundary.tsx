import { Component, type ErrorInfo, type ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error.message || 'An unexpected error occurred.',
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Portal ErrorBoundary caught:', error, info);
  }

  render() {
    if (this.state.hasError) {
      let friendlyDetail = this.state.message;
      try {
        const parsed = JSON.parse(this.state.message);
        if (parsed && typeof parsed.error === 'string') {
          friendlyDetail = `${parsed.error} (${parsed.operationType || 'operation'} on ${parsed.path || 'database'})`;
        }
      } catch {
        // plain error string
      }

      return (
        <div className="min-h-screen bg-[#FAF8F5] text-[#161614] flex items-center justify-center p-6">
          <div className="max-w-lg w-full bg-white border border-[#E6E0D6] rounded-xl p-8">
            <p className="font-mono text-xs uppercase tracking-wider text-[#7A1C24] mb-2">
              Portal Notice
            </p>
            <h1 className="font-serif text-2xl font-semibold mb-3">
              Unable to complete that request
            </h1>
            <p className="text-sm text-[#5C5953] leading-relaxed mb-6">
              {friendlyDetail}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-5 py-2.5 text-sm font-medium bg-[#7A1C24] text-white rounded-lg hover:bg-[#62151C] transition-colors cursor-pointer"
            >
              Reload Portal
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
