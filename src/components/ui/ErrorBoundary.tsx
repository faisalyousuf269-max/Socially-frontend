import { Component, type ErrorInfo, type ReactNode } from 'react';
import { Button } from './Button';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(_error: Error, _info: ErrorInfo): void {
    // The error boundary intentionally avoids logging user data to the console.
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-canvas px-6">
          <div className="w-full max-w-md rounded-3xl border border-line bg-surface p-8 text-center shadow-soft">
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-brand/10 text-2xl font-black text-brand">
              !
            </div>
            <h1 className="text-xl font-bold text-ink">This view hit a snag</h1>
            <p className="mt-2 text-sm leading-relaxed text-muted">
              SOCIALY could not render this page. Reload the application to continue.
            </p>
            <Button className="mt-6" onClick={() => window.location.reload()}>
              Reload SOCIALY
            </Button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
