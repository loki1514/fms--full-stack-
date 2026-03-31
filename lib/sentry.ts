/**
 * Sentry Error Tracking Configuration
 * Production crash reporting and performance monitoring
 */

import * as Sentry from '@sentry/react-native';

const SENTRY_DSN = process.env.EXPO_PUBLIC_SENTRY_DSN;

export function initSentry() {
  if (!SENTRY_DSN) {
    console.warn('[Sentry] DSN not configured. Error tracking disabled.');
    return;
  }

  Sentry.init({
    dsn: SENTRY_DSN,
    environment: __DEV__ ? 'development' : 'production',
    
    // Performance Monitoring
    tracesSampleRate: __DEV__ ? 1.0 : 0.1,
    
    // Session Replay (for debugging user interactions)
    replaysSessionSampleRate: __DEV__ ? 1.0 : 0.01,
    replaysOnErrorSampleRate: 1.0,
    
    // Enable native crash reporter
    enableNativeCrashReporter: true,
    
    // Attach stacktrace to all errors
    attachStacktrace: true,
    
    // Debug mode in development
    debug: __DEV__,
    
    // Before send callback to filter sensitive data
    beforeSend(event) {
      // Remove sensitive user data
      if (event.user) {
        delete event.user.email;
        delete event.user.ip_address;
      }
      
      // Filter out known non-critical errors
      if (event.exception?.values?.[0]?.type === 'NetworkError') {
        // Don't report network errors
        return null;
      }
      
      return event;
    },
  });

  console.log('[Sentry] Initialized successfully');
}

export function setSentryUser(user: { id: string; email?: string } | null) {
  if (!SENTRY_DSN) return;
  
  if (user) {
    Sentry.setUser({
      id: user.id,
      // Only set email in development
      ...( __DEV__ && user.email && { email: user.email }),
    });
  } else {
    Sentry.setUser(null);
  }
}

export function captureException(error: Error, context?: Record<string, any>) {
  if (!SENTRY_DSN) {
    console.error('[Sentry]', error, context);
    return;
  }
  
  Sentry.captureException(error, {
    extra: context,
  });
}

export function captureMessage(message: string, level: Sentry.SeverityLevel = 'info') {
  if (!SENTRY_DSN) {
    console.log(`[Sentry ${level}]`, message);
    return;
  }
  
  Sentry.captureMessage(message, level);
}

export function addBreadcrumb(
  message: string,
  category?: string,
  level: Sentry.SeverityLevel = 'info'
) {
  if (!SENTRY_DSN) return;
  
  Sentry.addBreadcrumb({
    message,
    category,
    level,
    timestamp: Date.now() / 1000,
  });
}

// Export Sentry for direct access if needed
export { Sentry };
