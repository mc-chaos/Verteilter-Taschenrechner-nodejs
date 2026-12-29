// TASK-65.4.2: Login-Rate-Limit (auth.md §11).
// Zwei getrennte Zaehler (Username/IP), Defaults 5 Fehlversuche in 60 s.
// Die Map ist auf maxKeys (Default 10000) begrenzt. Vor dem Einfuegen eines
// neuen Schluessels wird verdrangt (TASK-32): zuerst abgelaufene Fenster,
// dann der aelteste nicht gesperrte, zuletzt der aelteste gesperrte Eintrag.
// Bewusst kein Retry-After (F4) und keine IP-Sperre vor der Verifikation (F2).

interface Entry {
  count: number;
  windowStart: number;
}

export interface RateLimiterOptions {
  /** Default 5 (auth.md §11). */
  maxAttempts?: number;
  /** Fenstergroesse in ms; Default 60000. */
  windowMs?: number;
  /** Default 10000. */
  maxKeys?: number;
  now?: () => Date;
}

export interface RateLimiter {
  /** true, wenn der Schluessel im Fenster das Limit erreicht hat. */
  isBlocked(key: string): boolean;
  /** Registriert einen Fehlversuch (Username-Pfad: sofort reserviert). */
  recordFailure(key: string): void;
  /** Erfolg setzt den Zaehler zurueck (auth.md §11: nur Username). */
  reset(key: string): void;
  /** Beobachtung fuer die Speicherbegrenzung: Eintrag vorhanden? */
  has(key: string): boolean;
}

export function createRateLimiter(options?: RateLimiterOptions): RateLimiter {
  const maxAttempts = options?.maxAttempts ?? 5;
  const windowMs = options?.windowMs ?? 60000;
  const maxKeys = options?.maxKeys ?? 10000;
  const now = options?.now ?? (() => new Date());
  const entries = new Map<string, Entry>();

  function nowMs(): number {
    return now().getTime();
  }

  function isExpired(entry: Entry, t: number): boolean {
    return t >= entry.windowStart + windowMs;
  }

  function evict(t: number): void {
    let expiredKey: string | undefined;
    let expiredStart = Infinity;
    let nonBlockedKey: string | undefined;
    let nonBlockedStart = Infinity;
    let blockedKey: string | undefined;
    let blockedStart = Infinity;
    for (const [key, entry] of entries) {
      if (isExpired(entry, t)) {
        if (entry.windowStart < expiredStart) {
          expiredStart = entry.windowStart;
          expiredKey = key;
        }
      } else if (entry.count < maxAttempts) {
        if (entry.windowStart < nonBlockedStart) {
          nonBlockedStart = entry.windowStart;
          nonBlockedKey = key;
        }
      } else if (entry.windowStart < blockedStart) {
        blockedStart = entry.windowStart;
        blockedKey = key;
      }
    }
    const victim = expiredKey ?? nonBlockedKey ?? blockedKey;
    if (victim !== undefined) {
      entries.delete(victim);
    }
  }

  return {
    isBlocked(key: string): boolean {
      const t = nowMs();
      const entry = entries.get(key);
      if (entry === undefined || isExpired(entry, t)) {
        return false;
      }
      return entry.count >= maxAttempts;
    },
    recordFailure(key: string): void {
      const t = nowMs();
      const entry = entries.get(key);
      if (entry !== undefined) {
        if (isExpired(entry, t)) {
          entry.count = 1;
          entry.windowStart = t;
        } else {
          entry.count += 1;
        }
        return;
      }
      if (entries.size >= maxKeys) {
        evict(t);
      }
      entries.set(key, { count: 1, windowStart: t });
    },
    reset(key: string): void {
      entries.delete(key);
    },
    has(key: string): boolean {
      return entries.has(key);
    },
  };
}
