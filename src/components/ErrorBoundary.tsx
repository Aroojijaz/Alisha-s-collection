import { Component, type ErrorInfo, type ReactNode } from 'react';
import { RefreshCw } from 'lucide-react';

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
    console.error('Application error caught:', error, info.componentStack);
  }

  render() {
    if (this.state.hasError) {
      let friendly = 'Something went wrong while loading this view.';
      if (this.state.message.includes('insufficient permissions')) {
        friendly = 'Access to this data requires an authorized session. Please sign in and try again.';
      }
      return (
        <div className="min-h-screen bg-cream flex items-center justify-center px-6 py-16">
          <div className="max-w-md w-full bg-white border border-hairline rounded-2xl p-8 text-center shadow-sm">
            <h1 className="font-serif text-3xl text-ink mb-3">Unable to load page</h1>
            <p className="text-sm text-ink-muted mb-6 leading-relaxed">{friendly}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-rose-ink text-cream text-sm font-medium hover:bg-rose-deep transition-colors cursor-pointer"
            >
              <RefreshCw className="w-4 h-4" />
              Reload Page
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
