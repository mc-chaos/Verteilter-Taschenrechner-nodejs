// In-Memory-Fenster für Login-Fehlversuche (TASK-26): pro Schlüssel (Quelle)
// werden die Fehlversuche innerhalb eines gleitenden Zeitfensters gezählt.
// Nach maxFailures ist der Schlüssel bis zum Fensterende gesperrt.
export interface RateLimitDecision {
  allowed: boolean;
  retryAfterSeconds?: number;
}

export interface RateLimiter {
  check(key: string): RateLimitDecision;
  recordFailure(key: string): void;
  recordSuccess(key: string): void;
}

export interface RateLimiterOptions {
  maxFailures?: number;
  windowMs?: number;
  now?: () => number;
}

interface Window {
  failures: number;
  startedAt: number;
}

export function createRateLimiter(
  options: RateLimiterOptions = {}
): RateLimiter {
  const maxFailures = options.maxFailures ?? 5;
  const windowMs = options.windowMs ?? 60_000;
  const now = options.now ?? (() => Date.now());
  const windows = new Map<string, Window>();

  function current(key: string): Window | null {
    const window = windows.get(key);
    if (window === undefined) {
      return null;
    }
    if (now() - window.startedAt >= windowMs) {
      windows.delete(key);
      return null;
    }
    return window;
  }

  return {
    check(key: string): RateLimitDecision {
      const window = current(key);
      if (window !== null && window.failures >= maxFailures) {
        const remainingMs = window.startedAt + windowMs - now();
        return {
          allowed: false,
          retryAfterSeconds: Math.max(1, Math.ceil(remainingMs / 1000)),
        };
      }
      return { allowed: true };
    },
    recordFailure(key: string): void {
      const window = current(key);
      if (window === null) {
        windows.set(key, { failures: 1, startedAt: now() });
        return;
      }
      window.failures += 1;
    },
    recordSuccess(key: string): void {
      windows.delete(key);
    },
  };
}
