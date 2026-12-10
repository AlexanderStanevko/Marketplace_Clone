import { Component, Suspense } from 'react';
import type { PropsWithChildren } from 'react';

import { RequestState } from '@/shared/ui';

export class RouteLoadBoundary extends Component<PropsWithChildren> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    if (this.state.failed) {
      return <RequestState kind="error" error={null} retry={() => window.location.reload()} />;
    }

    return <Suspense fallback={<RequestState kind="loading" />}>{this.props.children}</Suspense>;
  }
}
