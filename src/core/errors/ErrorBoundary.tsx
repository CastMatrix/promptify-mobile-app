import { Component, type ErrorInfo, type ReactNode } from 'react';

import { AppErrorState } from '../../design-system/components';
import i18n from '../../localization/i18n';
import { recordError } from '../firebase/crashlytics';
import { logger } from '../logging/logger';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

export class ErrorBoundary extends Component<
  ErrorBoundaryProps,
  ErrorBoundaryState
> {
  override state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  override componentDidCatch(error: Error, info: ErrorInfo): void {
    logger.error('Unhandled UI error', { name: error.name });
    void recordError(error, {
      componentStack: info.componentStack?.slice(0, 120) ?? '',
    });
  }

  override render() {
    if (this.state.hasError) {
      return (
        <AppErrorState
          title={i18n.t('errors.boundaryTitle')}
          message={i18n.t('errors.boundaryMessage')}
          actionLabel={i18n.t('errors.boundaryAction')}
          onAction={() => this.setState({ hasError: false })}
        />
      );
    }
    return this.props.children;
  }
}
