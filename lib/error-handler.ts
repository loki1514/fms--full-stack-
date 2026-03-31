/**
 * API Error Handler Hook
 * Integrates API errors with Toast notifications
 */

import { useCallback } from 'react';
import { useToast } from '../components/feedback/Toast';
import { 
  isAuthError, 
  isNetworkError, 
  isApiError,
  AuthError,
  ValidationError,
  PermissionError,
  NotFoundError,
  ServerError,
  NetworkError,
} from './api/client';

interface HandleErrorOptions {
  showToast?: boolean;
  fallbackMessage?: string;
  onAuthError?: () => void;
  onNetworkError?: () => void;
  onValidationError?: (error: ValidationError) => void;
}

export function useErrorHandler() {
  const { showError, showWarning } = useToast();

  const handleError = useCallback((error: unknown, options: HandleErrorOptions = {}) => {
    const { 
      showToast = true, 
      fallbackMessage = 'An unexpected error occurred',
      onAuthError,
      onNetworkError,
      onValidationError,
    } = options;

    // Handle API errors
    if (isApiError(error)) {
      // Authentication errors
      if (isAuthError(error)) {
        if (showToast) {
          showError('Session Expired', 'Please log in again to continue');
        }
        onAuthError?.();
        return { type: 'auth', error };
      }

      // Network errors
      if (isNetworkError(error)) {
        if (showToast) {
          showError('Network Error', 'Please check your internet connection and try again');
        }
        onNetworkError?.();
        return { type: 'network', error };
      }

      // Validation errors
      if (error instanceof ValidationError) {
        const message = typeof error.details === 'string' 
          ? error.details 
          : error.message;
        
        if (showToast) {
          showWarning('Validation Error', message);
        }
        onValidationError?.(error);
        return { type: 'validation', error, details: error.details };
      }

      // Permission errors
      if (error instanceof PermissionError) {
        if (showToast) {
          showError('Access Denied', error.message);
        }
        return { type: 'permission', error };
      }

      // Not found errors
      if (error instanceof NotFoundError) {
        if (showToast) {
          showWarning('Not Found', error.message);
        }
        return { type: 'not_found', error };
      }

      // Server errors
      if (error instanceof ServerError) {
        if (showToast) {
          showError('Server Error', 'Something went wrong on our end. Please try again later.');
        }
        return { type: 'server', error };
      }

      // Generic API error
      if (showToast) {
        showError('Error', error.message || fallbackMessage);
      }
      return { type: 'api', error };
    }

    // Handle standard Error objects
    if (error instanceof Error) {
      if (showToast) {
        showError('Error', error.message || fallbackMessage);
      }
      return { type: 'error', error };
    }

    // Unknown errors
    if (showToast) {
      showError('Error', fallbackMessage);
    }
    return { type: 'unknown', error };
  }, [showError, showWarning]);

  // Wrapper for async functions
  const wrapAsync = useCallback(
    async <T>(
      promise: Promise<T>,
      options: HandleErrorOptions = {}
    ): Promise<{ data: T | null; error: ReturnType<typeof handleError> | null }> => {
      try {
        const data = await promise;
        return { data, error: null };
      } catch (error) {
        const errorResult = handleError(error, options);
        return { data: null, error: errorResult };
      }
    },
    [handleError]
  );

  return {
    handleError,
    wrapAsync,
  };
}
