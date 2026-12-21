import type { LinkedInProfile } from "@/types/profile";

export interface ProfileCache {
  get(key: string): LinkedInProfile | undefined;
  set(key: string, value: LinkedInProfile): void;
  clear(): void;
}

interface CacheEntry {
  value: LinkedInProfile;
  expiresAt: number;
}

export class InMemoryProfileCache implements ProfileCache {
  private store = new Map<string, CacheEntry>();

  constructor(
    private readonly ttlMs: number,
    private readonly maxEntries = 100
  ) {}

  get(key: string): LinkedInProfile | undefined {
    const entry = this.store.get(key);
    if (!entry) return undefined;

    if (Date.now() > entry.expiresAt) {
      this.store.delete(key);
      return undefined;
    }

    return entry.value;
  }

  set(key: string, value: LinkedInProfile): void {
    // Nếu đầy bộ nhớ đệm, xóa mục cũ nhất để tránh memory leak
    if (this.store.size >= this.maxEntries && !this.store.has(key)) {
      const oldestKey = this.store.keys().next().value;
      if (oldestKey) {
        this.store.delete(oldestKey);
      }
    }

    this.store.set(key, {
      value,
      expiresAt: Date.now() + this.ttlMs,
    });
  }

  clear(): void {
    this.store.clear();
  }
}

const ttlSeconds = Number(process.env.CACHE_TTL_SECONDS) || 86400;
export const profileCache = new InMemoryProfileCache(ttlSeconds * 1000);