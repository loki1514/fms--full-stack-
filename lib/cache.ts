import { MMKV } from 'react-native-mmkv';

const cacheStorage = new MMKV({ id: 'data-cache' });

interface CacheEntry<T> {
  data: T;
  timestamp: number;
  ttl: number;
}

class DataCache {
  private static instance: DataCache;
  private memoryCache: Map<string, CacheEntry<any>> = new Map();
  
  // Default TTLs (in milliseconds)
  private defaultTTLs = {
    user: 5 * 60 * 1000,        // 5 minutes
    tickets: 30 * 1000,          // 30 seconds
    properties: 10 * 60 * 1000,  // 10 minutes
    visitors: 60 * 1000,         // 1 minute
    inventory: 2 * 60 * 1000,    // 2 minutes
    diesel: 30 * 1000,           // 30 seconds
    electricity: 30 * 1000,      // 30 seconds
    reports: 5 * 60 * 1000,      // 5 minutes
    default: 60 * 1000,          // 1 minute
  };

  static getInstance(): DataCache {
    if (!DataCache.instance) {
      DataCache.instance = new DataCache();
    }
    return DataCache.instance;
  }

  private getKey(category: string, id?: string): string {
    return id ? `${category}:${id}` : category;
  }

  set<T>(category: string, data: T, id?: string, customTTL?: number): void {
    const key = this.getKey(category, id);
    const ttl = customTTL || this.defaultTTLs[category as keyof typeof this.defaultTTLs] || this.defaultTTLs.default;
    const entry: CacheEntry<T> = {
      data,
      timestamp: Date.now(),
      ttl,
    };

    // Save to memory
    this.memoryCache.set(key, entry);
    
    // Persist to MMKV
    try {
      cacheStorage.set(key, JSON.stringify(entry));
    } catch (e) {
      console.warn('Failed to persist cache entry:', e);
    }
  }

  get<T>(category: string, id?: string): T | null {
    const key = this.getKey(category, id);
    
    // Check memory first
    let entry = this.memoryCache.get(key);
    
    // If not in memory, check MMKV
    if (!entry) {
      const stored = cacheStorage.getString(key);
      if (stored) {
        try {
          entry = JSON.parse(stored);
          this.memoryCache.set(key, entry);
        } catch {
          return null;
        }
      }
    }

    if (!entry) return null;

    // Check if expired
    const isExpired = Date.now() - entry.timestamp > entry.ttl;
    if (isExpired) {
      this.invalidate(category, id);
      return null;
    }

    return entry.data as T;
  }

  getOrSet<T>(
    category: string,
    fetcher: () => Promise<T>,
    id?: string,
    customTTL?: number
  ): Promise<T> {
    const cached = this.get<T>(category, id);
    if (cached !== null) {
      return Promise.resolve(cached);
    }

    return fetcher().then(data => {
      this.set(category, data, id, customTTL);
      return data;
    });
  }

  invalidate(category: string, id?: string): void {
    const key = this.getKey(category, id);
    this.memoryCache.delete(key);
    cacheStorage.delete(key);
  }

  invalidateCategory(category: string): void {
    // Clear memory cache for category
    for (const key of this.memoryCache.keys()) {
      if (key.startsWith(`${category}:`) || key === category) {
        this.memoryCache.delete(key);
      }
    }

    // Clear MMKV for category
    const keys = cacheStorage.getAllKeys();
    for (const key of keys) {
      if (key.startsWith(`${category}:`) || key === category) {
        cacheStorage.delete(key);
      }
    }
  }

  invalidateAll(): void {
    this.memoryCache.clear();
    cacheStorage.clearAll();
  }

  isValid(category: string, id?: string): boolean {
    return this.get(category, id) !== null;
  }

  getAge(category: string, id?: string): number | null {
    const key = this.getKey(category, id);
    const entry = this.memoryCache.get(key);
    if (!entry) return null;
    return Date.now() - entry.timestamp;
  }

  // Prefetch data for offline use
  async prefetch<T>(
    category: string,
    fetcher: () => Promise<T>,
    id?: string,
    customTTL?: number
  ): Promise<void> {
    try {
      const data = await fetcher();
      this.set(category, data, id, customTTL || 24 * 60 * 60 * 1000); // 24 hours for prefetch
    } catch (e) {
      console.warn(`Failed to prefetch ${category}:`, e);
    }
  }
}

export const dataCache = DataCache.getInstance();

// React hook for cache operations
export function useDataCache() {
  return {
    get: dataCache.get.bind(dataCache),
    set: dataCache.set.bind(dataCache),
    getOrSet: dataCache.getOrSet.bind(dataCache),
    invalidate: dataCache.invalidate.bind(dataCache),
    invalidateCategory: dataCache.invalidateCategory.bind(dataCache),
    invalidateAll: dataCache.invalidateAll.bind(dataCache),
    isValid: dataCache.isValid.bind(dataCache),
    getAge: dataCache.getAge.bind(dataCache),
    prefetch: dataCache.prefetch.bind(dataCache),
  };
}
