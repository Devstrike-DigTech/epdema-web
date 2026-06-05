'use client';

import * as React from 'react';

interface Props {
  children: React.ReactNode;
  fallback: (error: Error) => React.ReactNode;
  /** Called whenever the boundary catches. Use to surface to Sentry later. */
  onError?: (error: Error, info: React.ErrorInfo) => void;
}

interface State {
  error: Error | null;
}

/**
 * Minimal error boundary. Catches render-phase exceptions in its subtree and
 * shows a fallback so one bad piece of data doesn't blank the whole page.
 *
 * React requires this to be a class component — there's no hook equivalent.
 */
export class ErrorBoundary extends React.Component<Props, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo): void {
    // eslint-disable-next-line no-console
    console.error('[ErrorBoundary]', error, info);
    this.props.onError?.(error, info);
  }

  render(): React.ReactNode {
    if (this.state.error) {
      return this.props.fallback(this.state.error);
    }
    return this.props.children;
  }
}
