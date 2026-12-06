import { describe, expect, it } from "vitest";
import {
  decideLoginBlock,
  LOGIN_LIMITS,
  loadLoginCounts,
  oldestFor,
  retryAfterSeconds,
  unknownUsernameKey,
  type LoginCounts,
} from "./loginlimits";

const zero: LoginCounts = { accountFailures: 0, accountIpFailures: 0, ipFailures: 0, knownIp: false };
const IP = "203.0.113.7";

describe("decideLoginBlock", () => {
  it("non blocca senza fallimenti", () => {
    expect(decideLoginBlock(zero, { ip: IP, isEmail: false })).toEqual({ blocked: false });
  });

  it("blocca lo studente dopo 10 errori dallo stesso IP", () => {
    const c = { ...zero, accountIpFailures: 10, accountFailures: 10 };
    expect(decideLoginBlock(c, { ip: IP, isEmail: false })).toEqual({ blocked: true, reason: "account_ip" });
    expect(decideLoginBlock({ ...c, accountIpFailures: 9 }, { ip: IP, isEmail: false }).blocked).toBe(false);
  });

  it("per le email la soglia per account+IP è 5", () => {
    const c = { ...zero, accountIpFailures: 5, accountFailures: 5 };
    expect(decideLoginBlock(c, { ip: IP, isEmail: true })).toEqual({ blocked: true, reason: "account_ip" });
  });

  it("gli errori di un attaccante da un altro IP non chiudono fuori la vittima", () => {
    // 20 errori sull'account, tutti da altri IP: dall'IP della vittima si entra
    const c = { ...zero, accountFailures: 20 };
    expect(decideLoginBlock(c, { ip: IP, isEmail: false }).blocked).toBe(false);
  });

  it("blocca un IP che sbaglia su molti account (password spraying)", () => {
    const c = { ...zero, ipFailures: LOGIN_LIMITS.ip };
    expect(decideLoginBlock(c, { ip: IP, isEmail: false })).toEqual({ blocked: true, reason: "ip" });
  });

  it("blocca la forza bruta distribuita sull'account, tranne da un IP già usato con successo", () => {
    const c = { ...zero, accountFailures: LOGIN_LIMITS.account };
    expect(decideLoginBlock(c, { ip: IP, isEmail: false })).toEqual({ blocked: true, reason: "account" });
    expect(decideLoginBlock({ ...c, knownIp: true }, { ip: IP, isEmail: false }).blocked).toBe(false);
  });

  it("un IP noto non scavalca il limite per account+IP", () => {
    const c = { ...zero, accountIpFailures: 10, accountFailures: 10, knownIp: true };
    expect(decideLoginBlock(c, { ip: IP, isEmail: false }).blocked).toBe(true);
  });

  it("con IP sconosciuto torna al blocco per account con la soglia bassa", () => {
    const c = { ...zero, accountFailures: 10 };
    expect(decideLoginBlock(c, { ip: null, isEmail: false })).toEqual({ blocked: true, reason: "account" });
    expect(decideLoginBlock({ ...zero, accountFailures: 4 }, { ip: null, isEmail: true }).blocked).toBe(false);
  });
});

describe("retryAfterSeconds", () => {
  it("conta dalla fine della finestra del fallimento più vecchio", () => {
    const now = Date.parse("2026-12-06T12:00:00Z");
    expect(retryAfterSeconds("2026-12-06T11:50:00Z", now)).toBe(5 * 60);
  });
  it("almeno 60 secondi, finestra intera se manca la data", () => {
    const now = Date.parse("2026-12-06T12:00:00Z");
    expect(retryAfterSeconds("2026-12-06T11:44:59Z", now)).toBe(60);
    expect(retryAfterSeconds(null, now)).toBe(15 * 60);
  });
});

describe("unknownUsernameKey", () => {
  it("non può coincidere con un'email", () => {
    expect(unknownUsernameKey(" Mario.R ")).toBe("username:mario.r");
  });
});

/** Finto client: registra i filtri di ogni query e risponde con `answer`. */
function fakeDb(answer: (filters: Record<string, unknown>) => { count: number; data?: unknown[] }) {
  const queries: Record<string, unknown>[] = [];
  const db = {
    from() {
      const filters: Record<string, unknown> = {};
      queries.push(filters);
      const q = {
        select: () => q,
        order: () => q,
        limit: () => q,
        gte: () => q,
        eq: (col: string, val: unknown) => ((filters[col] = val), q),
        then: (res: (v: unknown) => unknown) => Promise.resolve({ error: null, ...answer(filters) }).then(res),
      };
      return q;
    },
  };
  return { db, queries };
}

describe("loadLoginCounts", () => {
  it("separa account, account+IP, IP e IP noto", async () => {
    const { db } = fakeDb((f) => {
      if (f.success === true) return { count: 1 };
      if (f.email && f.ip_address) return { count: 3, data: [{ attempted_at: "B" }] };
      if (f.email) return { count: 7, data: [{ attempted_at: "A" }] };
      return { count: 12, data: [{ attempted_at: "C" }] };
    });
    const c = await loadLoginCounts(db, { account: "x@y.it", ip: IP });
    expect(c).toMatchObject({ accountFailures: 7, accountIpFailures: 3, ipFailures: 12, knownIp: true });
    expect(oldestFor({ blocked: true, reason: "ip" }, c)).toBe("C");
    expect(oldestFor({ blocked: true, reason: "account_ip" }, c)).toBe("B");
  });

  it("senza IP fa solo la query per account", async () => {
    const { db, queries } = fakeDb(() => ({ count: 2 }));
    const c = await loadLoginCounts(db, { account: "x@y.it", ip: null });
    expect(queries).toHaveLength(1);
    expect(c.accountFailures).toBe(2);
  });
});
