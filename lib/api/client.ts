/**
 * API Client Configuration
 * Axios instance with interceptors for auth, error handling, and retries
 */

import axios, { AxiosInstance, AxiosError, AxiosRequestConfig, InternalAxiosRequestConfig } from 'axios';
import { supabase } from '../supabase';
import { Platform } from 'react-native';

// API Configuration
const API_BASE_URL = process.env.EXPO_PUBLIC_SUPABASE_URL + '/rest/v1';
const API_TIMEOUT = 30000; // 30 seconds
const MAX_RETRIES = 3;
const RETRY_DELAY = 1000; // 1 second

// Create axios instance
export const apiClient: AxiosInstance = axios.create({
  baseURL: API_BASE_URL,
  timeout: API_TIMEOUT,
  headers: {
    'Content-Type': 'application/json',
    'Accept': 'application/json',
    'apikey': process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY || '',
  },
});

// Request interceptor - Add auth token
apiClient.interceptors.request.use(
  async (config: InternalAxiosRequestConfig) => {
    try {
      // Get current session
      const { data: { session } } = await supabase.auth.getSession();
      
      if (session?.access_token) {
        config.headers.Authorization = `Bearer ${session.access_token}`;
      }
      
      // Add platform info for debugging
      config.headers['X-Platform'] = Platform.OS;
      config.headers['X-Client-Version'] = '1.0.0';
      
      return config;
    } catch (error) {
      console.error('[API] Request interceptor error:', error);
      return config;
    }
  },
  (error: AxiosError) => {
    console.error('[API] Request error:', error.message);
    return Promise.reject(error);
  }
);

// Response interceptor - Handle errors and retries
apiClient.interceptors.response.use(
  (response) => {
    // Log successful requests in dev
    if (__DEV__) {
      console.log(`[API] ✅ ${response.config.method?.toUpperCase()} ${response.config.url} - ${response.status}`);
    }
    return response;
  },
  async (error: AxiosError) => {
    const config = error.config as AxiosRequestConfig & { retryCount?: number };
    
    // Initialize retry count
    if (!config.retryCount) {
      config.retryCount = 0;
    }
    
    // Log error
    if (__DEV__) {
      console.error(`[API] ❌ ${config.method?.toUpperCase()} ${config.url} - ${error.response?.status || error.message}`);
    }
    
    // Handle 401 - Token expired
    if (error.response?.status === 401) {
      console.warn('[API] Token expired, attempting refresh...');
      
      try {
        const { data: { session }, error: refreshError } = await supabase.auth.refreshSession();
        
        if (refreshError || !session) {
          // Refresh failed, user needs to re-authenticate
          console.error('[API] Token refresh failed:', refreshError);
          // Dispatch auth event for app to handle
          // This could trigger logout or re-login flow
          return Promise.reject(new AuthError('Session expired. Please log in again.'));
        }
        
        // Retry the original request with new token
        if (config.headers) {
          config.headers.Authorization = `Bearer ${session.access_token}`;
        }
        return apiClient(config);
      } catch (refreshError) {
        console.error('[API] Token refresh error:', refreshError);
        return Promise.reject(new AuthError('Session expired. Please log in again.'));
      }
    }
    
    // Handle network errors with retry
    if (!error.response && config.retryCount < MAX_RETRIES) {
      config.retryCount++;
      const delay = RETRY_DELAY * config.retryCount;
      
      console.warn(`[API] Network error, retrying (${config.retryCount}/${MAX_RETRIES}) in ${delay}ms...`);
      
      await new Promise(resolve => setTimeout(resolve, delay));
      return apiClient(config);
    }
    
    // Handle specific error codes
    if (error.response) {
      const status = error.response.status;
      const errorData = error.response.data as { message?: string; code?: string };
      
      switch (status) {
        case 400:
          return Promise.reject(new ValidationError(errorData.message || 'Invalid request', errorData));
        case 403:
          return Promise.reject(new PermissionError(errorData.message || 'Permission denied'));
        case 404:
          return Promise.reject(new NotFoundError(errorData.message || 'Resource not found'));
        case 409:
          return Promise.reject(new ConflictError(errorData.message || 'Conflict with existing data'));
        case 422:
          return Promise.reject(new ValidationError(errorData.message || 'Validation failed', errorData));
        case 429:
          return Promise.reject(new RateLimitError(errorData.message || 'Too many requests'));
        case 500:
        case 502:
        case 503:
        case 504:
          return Promise.reject(new ServerError(errorData.message || 'Server error'));
        default:
          return Promise.reject(new ApiError(errorData.message || 'Request failed', status));
      }
    }
    
    // Network error (no response)
    return Promise.reject(new NetworkError('Network error. Please check your connection.'));
  }
);

// Custom error classes
export class ApiError extends Error {
  constructor(
    message: string,
    public statusCode: number = 0,
    public code: string = 'UNKNOWN_ERROR'
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

export class AuthError extends ApiError {
  constructor(message: string = 'Authentication required') {
    super(message, 401, 'AUTH_ERROR');
    this.name = 'AuthError';
  }
}

export class ValidationError extends ApiError {
  constructor(
    message: string = 'Validation failed',
    public details: unknown = null
  ) {
    super(message, 400, 'VALIDATION_ERROR');
    this.name = 'ValidationError';
  }
}

export class PermissionError extends ApiError {
  constructor(message: string = 'Permission denied') {
    super(message, 403, 'PERMISSION_ERROR');
    this.name = 'PermissionError';
  }
}

export class NotFoundError extends ApiError {
  constructor(message: string = 'Resource not found') {
    super(message, 404, 'NOT_FOUND_ERROR');
    this.name = 'NotFoundError';
  }
}

export class ConflictError extends ApiError {
  constructor(message: string = 'Conflict with existing data') {
    super(message, 409, 'CONFLICT_ERROR');
    this.name = 'ConflictError';
  }
}

export class RateLimitError extends ApiError {
  constructor(message: string = 'Too many requests') {
    super(message, 429, 'RATE_LIMIT_ERROR');
    this.name = 'RateLimitError';
  }
}

export class ServerError extends ApiError {
  constructor(message: string = 'Server error') {
    super(message, 500, 'SERVER_ERROR');
    this.name = 'ServerError';
  }
}

export class NetworkError extends ApiError {
  constructor(message: string = 'Network error') {
    super(message, 0, 'NETWORK_ERROR');
    this.name = 'NetworkError';
  }
}

// Error type guard
export function isApiError(error: unknown): error is ApiError {
  return error instanceof ApiError;
}

export function isAuthError(error: unknown): error is AuthError {
  return error instanceof AuthError;
}

export function isNetworkError(error: unknown): error is NetworkError {
  return error instanceof NetworkError;
}

// Health check
export async function checkApiHealth(): Promise<boolean> {
  try {
    const response = await apiClient.get('/health', { timeout: 5000 });
    return response.status === 200;
  } catch {
    return false;
  }
}
