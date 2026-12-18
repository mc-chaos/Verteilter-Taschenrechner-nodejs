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
  maxKeys?: number;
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
  const maxKeys = options.maxKeys ?? 10_000;
  const now = options.now ?? (() => Date.now());
  const windows = new Map<string, Window>();

  // Begrenzt die Map, bevor ein neuer Schlüssel eingefügt wird (Review-Befund
  // F1): sonst wächst sie durch beliebig viele Username-Keys unbegrenzt.
  // Verdrängungs-Priorität (TASK-32): abgelaufene Fenster, dann nicht gesperrte
  // Einträge, zuletzt der älteste gesperrte Eintrag (Map-Reihenfolge =
  // Einfügereihenfolge). Eine aktive Sperre wird so nur verdrängt, wenn kein
  // anderer Kandidat übrig ist.
  function evictIfNeeded(): void {
    if (windows.size < maxKeys) {
      return;
    }
    const time = now();
    for (const [key, window] of windows) {
      if (time - window.startedAt >= windowMs) {
        windows.delete(key);
      }
    }
    while (windows.size >= maxKeys) {
      let candidate: string | undefined;
      for (const [key, window] of windows) {
        if (window.failures < maxFailures) {
          candidate = key;
          break;
        }
      }
      if (candidate === undefined) {
        const oldest = windows.keys().next();
        if (oldest.done === true) {
          return;
        }
        candidate = oldest.value;
      }
      windows.delete(candidate);
    }
  }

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
        evictIfNeeded();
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
