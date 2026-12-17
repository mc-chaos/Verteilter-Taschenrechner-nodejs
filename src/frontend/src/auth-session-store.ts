// Session-Speicher des Frontends (TASK-26): erzeugt ein zufälliges
// Geheimnis, legt nur dessen SHA-256-Hash in der DAO ab und prüft eingehende
// Cookies gegen denselben Hash. Das rohe Geheimnis verlässt den Prozess nicht.
import { createHash, randomBytes } from "node:crypto";

export interface SessionRecord {
  tokenHash: string;
  userId: number;
  expiresAt: Date;
}

export interface SessionDao {
  insert(record: SessionRecord): Promise<void>;
  findByTokenHash(tokenHash: string): Promise<SessionRecord | null>;
  deleteByTokenHash(tokenHash: string): Promise<void>;
  deleteByUserId(userId: number): Promise<void>;
}

export interface SessionStore {
  create(userId: number): Promise<string>;
  find(sessionValue: string): Promise<{ userId: number } | null>;
  delete(sessionValue: string): Promise<void>;
}

export interface SessionStoreOptions {
  ttlSeconds?: number;
  now?: () => Date;
  generateToken?: () => string;
}

const DEFAULT_TTL_SECONDS = 480 * 60;

function sha256Hex(value: string): string {
  return createHash("sha256").update(value).digest("hex");
}

export function createSessionStore(
  dao: SessionDao,
  options: SessionStoreOptions = {}
): SessionStore {
  const ttlSeconds = options.ttlSeconds ?? DEFAULT_TTL_SECONDS;
  const now = options.now ?? (() => new Date());
  const generateToken =
    options.generateToken ?? (() => randomBytes(32).toString("base64url"));

  return {
    async create(userId: number): Promise<string> {
      // Nur eine aktive Session pro Nutzer: die alte wird entwertet.
      await dao.deleteByUserId(userId);
      const sessionValue = generateToken();
      const expiresAt = new Date(now().getTime() + ttlSeconds * 1000);
      await dao.insert({
        tokenHash: sha256Hex(sessionValue),
        userId,
        expiresAt,
      });
      return sessionValue;
    },
    async find(sessionValue: string): Promise<{ userId: number } | null> {
      const tokenHash = sha256Hex(sessionValue);
      const record = await dao.findByTokenHash(tokenHash);
      if (record === null) {
        return null;
      }
      if (record.expiresAt.getTime() <= now().getTime()) {
        // Abgelaufene Session gleich aufräumen, nicht nur ausblenden.
        await dao.deleteByTokenHash(tokenHash);
        return null;
      }
      return { userId: record.userId };
    },
    async delete(sessionValue: string): Promise<void> {
      await dao.deleteByTokenHash(sha256Hex(sessionValue));
    },
  };
}
