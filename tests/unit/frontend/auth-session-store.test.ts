// TASK-26 — Rote Tests für den Session-Speicher.
// Vertrag für die Implementierung (Smith):
//   src/frontend/src/auth-session-store.ts exportiert
//     interface SessionRecord { tokenHash: string; userId: number; expiresAt: Date }
//     interface SessionDao {
//       insert(record: SessionRecord): Promise<void>;
//       findByTokenHash(tokenHash: string): Promise<SessionRecord | null>;
//       deleteByTokenHash(tokenHash: string): Promise<void>;
//     }
//     interface SessionStore {
//       create(userId: number): Promise<string>;      // liefert das ROHE Geheimnis
//       find(sessionValue: string): Promise<{ userId: number } | null>;
//       delete(sessionValue: string): Promise<void>;
//     }
//     createSessionStore(dao: SessionDao, options?: {
//       ttlSeconds?: number; now?: () => Date; generateToken?: () => string;
//     }): SessionStore
// Die DAO sieht ausschließlich den SHA-256-Hash, nie das rohe Geheimnis.
import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import {
  createSessionStore,
  type SessionDao,
  type SessionRecord,
} from "../../../src/frontend/src/auth-session-store.js";

interface FakeDao extends SessionDao {
  records: SessionRecord[];
  deleteByUserId(userId: number): Promise<void>;
}

function createFakeDao(rows: SessionRecord[] = []): FakeDao {
  const records = [...rows];
  return {
    records,
    async insert(record) {
      records.push(record);
    },
    async findByTokenHash(tokenHash) {
      return records.find((record) => record.tokenHash === tokenHash) ?? null;
    },
    async deleteByTokenHash(tokenHash) {
      const index = records.findIndex(
        (record) => record.tokenHash === tokenHash
      );
      if (index >= 0) records.splice(index, 1);
    },
    async deleteByUserId(userId) {
      for (let index = records.length - 1; index >= 0; index -= 1) {
        if (records[index].userId === userId) records.splice(index, 1);
      }
    },
  };
}

const NOW = new Date("2026-12-17T12:00:00.000Z");
const DUMMY_SESSION_VALUE = "rohes-session-geheimnis";

function sha256(value: string): string {
  return createHash("sha256").update(value).digest("hex");
}

function makeStore(dao: FakeDao, ttlSeconds = 3600) {
  return createSessionStore(dao, {
    ttlSeconds,
    now: () => NOW,
    generateToken: () => DUMMY_SESSION_VALUE,
  });
}

describe("createSessionStore", () => {
  it("legt eine Session an und speichert nur den SHA-256-Hash, nie das rohe Geheimnis", async () => {
    const dao = createFakeDao();
    const store = makeStore(dao);
    const sessionValue = await store.create(7);

    expect(sessionValue).toBe(DUMMY_SESSION_VALUE);
    expect(dao.records).toHaveLength(1);
    expect(dao.records[0].tokenHash).toBe(sha256(DUMMY_SESSION_VALUE));
    expect(dao.records[0].userId).toBe(7);
    expect(JSON.stringify(dao.records)).not.toContain(DUMMY_SESSION_VALUE);
  });

  it("setzt expires_at aus TTL und aktueller Zeit", async () => {
    const dao = createFakeDao();
    const store = makeStore(dao, 3600);
    await store.create(7);
    expect(dao.records[0].expiresAt.toISOString()).toBe(
      new Date(NOW.getTime() + 3_600_000).toISOString()
    );
  });

  it("findet eine gültige Session über den Hash des Geheimnisses", async () => {
    const dao = createFakeDao([
      {
        tokenHash: sha256(DUMMY_SESSION_VALUE),
        userId: 7,
        expiresAt: new Date(NOW.getTime() + 60_000),
      },
    ]);
    const store = makeStore(dao);
    expect(await store.find(DUMMY_SESSION_VALUE)).toEqual({ userId: 7 });
  });

  it("liefert null für ein unbekanntes Geheimnis", async () => {
    const store = makeStore(createFakeDao());
    expect(await store.find("unbekannt")).toBeNull();
  });

  it("liefert null für eine abgelaufene Session", async () => {
    const dao = createFakeDao([
      {
        tokenHash: sha256(DUMMY_SESSION_VALUE),
        userId: 7,
        expiresAt: new Date(NOW.getTime() - 1),
      },
    ]);
    const store = makeStore(dao);
    expect(await store.find(DUMMY_SESSION_VALUE)).toBeNull();
  });

  // Review-Befund 8: abgelaufene Sessions aufräumen, alte entwerten.
  it("entfernt eine abgelaufene Session aus der DAO", async () => {
    const dao = createFakeDao([
      {
        tokenHash: sha256(DUMMY_SESSION_VALUE),
        userId: 7,
        expiresAt: new Date(NOW.getTime() - 1),
      },
    ]);
    const store = makeStore(dao);
    expect(await store.find(DUMMY_SESSION_VALUE)).toBeNull();
    expect(dao.records).toHaveLength(0);
  });

  it("entwertet die alte Session desselben Nutzers beim Anlegen einer neuen", async () => {
    const dao = createFakeDao();
    let counter = 0;
    const dummySessionValue = (): string => `s-${(counter += 1)}`;
    const store = createSessionStore(dao, {
      now: () => NOW,
      generateToken: dummySessionValue,
    });
    const first = await store.create(7);
    const second = await store.create(7);
    expect(await store.find(first)).toBeNull();
    expect(await store.find(second)).toEqual({ userId: 7 });
    expect(dao.records).toHaveLength(1);
  });

  it("löscht eine Session über den Hash des Geheimnisses", async () => {
    const dao = createFakeDao([
      {
        tokenHash: sha256(DUMMY_SESSION_VALUE),
        userId: 7,
        expiresAt: new Date(NOW.getTime() + 60_000),
      },
    ]);
    const store = makeStore(dao);
    await store.delete(DUMMY_SESSION_VALUE);
    expect(dao.records).toHaveLength(0);
    expect(await store.find(DUMMY_SESSION_VALUE)).toBeNull();
  });
});
