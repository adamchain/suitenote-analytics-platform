const cache = new Map<string, { value: unknown; expires: number }>();

const TTL_MS = 5 * 60 * 1000; // 5 minutes

export function getCached<T>(key: string): T | undefined {
  const entry = cache.get(key);
  if (!entry) return undefined;
  if (Date.now() > entry.expires) {
    cache.delete(key);
    return undefined;
  }
  return entry.value as T;
}

export function setCache(key: string, value: unknown, ttlMs = TTL_MS): void {
  cache.set(key, { value, expires: Date.now() + ttlMs });
}

export function cacheKey(prefix: string, params: Record<string, string | number>): string {
  const q = new URLSearchParams(
    Object.entries(params).map(([k, v]) => [k, String(v)])
  ).toString();
  return `${prefix}:${q || 'default'}`;
}
