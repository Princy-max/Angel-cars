import React from 'react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error?.message || 'An unexpected error occurred.',
    };
  }

  componentDidCatch(error: Error) {
    console.error('Angel Cars ErrorBoundary:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#0F1A2E] text-[#F8F6F0] flex items-center justify-center p-6">
          <div className="max-w-md w-full rounded-xl bg-[#162440] border border-white/14 p-6 text-center">
            <h1 className="text-2xl font-semibold tracking-wide text-[#F8F6F0]">
              Something went wrong
            </h1>
            <p className="mt-3 text-sm text-[#B6C2D9] leading-relaxed">
              {this.state.message}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-6 inline-flex items-center justify-center min-h-[44px] px-6 rounded-lg bg-[#E11D25] text-white font-medium text-sm hover:bg-[#F42831] transition-colors"
            >
              Reload Showroom
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
