/**
 * Sentry Error Tracking Configuration
 * Production crash reporting and performance monitoring
 */

let Sentry: typeof import('@sentry/react-native') | null = null;

// Lazy load Sentry to avoid startup issues
try {
  Sentry = require('@sentry/react-native');
} catch {
  console.warn('[Sentry] Package not available');
}

const SENTRY_DSN = process.env.EXPO_PUBLIC_SENTRY_DSN;

export function initSentry() {
  if (!Sentry || !SENTRY_DSN) {
    if (!SENTRY_DSN) {
      console.log('[Sentry] DSN not configured. Skipping initialization.');
    }
    return;
  }

  try {
    Sentry.init({
      dsn: SENTRY_DSN,
      environment: __DEV__ ? 'development' : 'production',
      tracesSampleRate: __DEV__ ? 1.0 : 0.1,
      debug: __DEV__,
    });
    console.log('[Sentry] Initialized');
  } catch (error) {
    console.error('[Sentry] Failed to initialize:', error);
  }
}

export function setSentryUser(user: { id: string; email?: string } | null) {
  if (!Sentry || !SENTRY_DSN) return;

  if (user) {
    Sentry.setUser({
      id: user.id,
      ...( __DEV__ && user.email && { email: user.email }),
    });
  } else {
    Sentry.setUser(null);
  }
}

export function captureException(error: Error, context?: Record<string, any>) {
  if (!Sentry || !SENTRY_DSN) {
    console.error('[Error]', error, context);
    return;
  }

  Sentry.captureException(error, {
    extra: context,
  });
}

export function captureMessage(message: string, level: 'fatal' | 'error' | 'warning' | 'log' | 'info' | 'debug' = 'info') {
  if (!Sentry || !SENTRY_DSN) {
    console.log(`[${level}]`, message);
    return;
  }

  Sentry.captureMessage(message, level);
}

export function addBreadcrumb(
  message: string,
  category?: string,
  level: 'fatal' | 'error' | 'warning' | 'log' | 'info' | 'debug' = 'info'
) {
  if (!Sentry || !SENTRY_DSN) return;

  Sentry.addBreadcrumb({
    message,
    category,
    level,
    timestamp: Date.now() / 1000,
  });
}
