/**
 * Limiti ai tentativi di login falliti per `student-login` (audit M-03).
 *
 * Prima il blocco era solo per account: chiunque, con 5 (email) o 10
 * (username) password sbagliate, chiudeva fuori il proprietario per 15 minuti,
 * e nessun limite per IP fermava chi prova una password comune su molti
 * account. Ora i limiti sono tre:
 *
 * 1. account + IP: il blocco "normale" vale solo per l'IP che ha sbagliato,
 *    quindi chi attacca da un'altra rete non chiude fuori la vittima;
 * 2. IP: tetto ai fallimenti da uno stesso IP su qualsiasi account, anche
 *    inesistente (password spraying). Alto, perché una classe intera esce
 *    dallo stesso IP della scuola;
 * 3. account, da qualsiasi IP: tetto alto contro la forza bruta distribuita.
 *    Non vale per un IP da cui l'account è già entrato di recente, così un
 *    attacco da molti IP non chiude fuori lo studente da casa o da scuola.
 *
 * Il modulo non importa nulla da remoto, così si testa con vitest.
 */

export const LOGIN_WINDOW_MINUTES = 15;

export const LOGIN_LIMITS = {
  /** Fallimenti per account dallo stesso IP: login con email (genitori, insegnanti, admin). */
  accountIpEmail: 5,
  /** Fallimenti per account dallo stesso IP: login con username (studenti). */
  accountIpUsername: 10,
  /** Fallimenti da uno stesso IP su qualsiasi account. */
  ip: 50,
  /** Fallimenti per account da qualsiasi IP. */
  account: 50,
} as const;

/** Chiave in `login_attempts.email` per uno username che non esiste. */
export function unknownUsernameKey(username: string): string {
  return `username:${username.trim().toLowerCase()}`;
}

export type LoginCounts = {
  /** Fallimenti per questo account da questo IP nella finestra. */
  accountIpFailures: number;
  /** Fallimenti da questo IP su qualsiasi account nella finestra. */
  ipFailures: number;
  /** Fallimenti per questo account da qualsiasi IP nella finestra. */
  accountFailures: number;
  /** L'account è entrato con successo da questo IP negli ultimi giorni. */
  knownIp: boolean;
  /** Fallimento più vecchio nella finestra per ciascun contatore, per il "riprova tra". */
  oldest?: Partial<Record<"account" | "account_ip" | "ip", string | null>>;
};

export type LoginBlock =
  | { blocked: false }
  | { blocked: true; reason: "account_ip" | "ip" | "account" };

/**
 * Decide se il tentativo va bloccato prima ancora di provare la password.
 * `ip` nullo (IP sconosciuto): restano solo i limiti per account, con la
 * soglia bassa, come prima della correzione.
 */
export function decideLoginBlock(
  counts: LoginCounts,
  opts: { ip: string | null; isEmail: boolean },
): LoginBlock {
  const accountIpLimit = opts.isEmail ? LOGIN_LIMITS.accountIpEmail : LOGIN_LIMITS.accountIpUsername;

  if (!opts.ip) {
    return counts.accountFailures >= accountIpLimit
      ? { blocked: true, reason: "account" }
      : { blocked: false };
  }

  if (counts.ipFailures >= LOGIN_LIMITS.ip) return { blocked: true, reason: "ip" };
  if (counts.accountIpFailures >= accountIpLimit) return { blocked: true, reason: "account_ip" };
  if (!counts.knownIp && counts.accountFailures >= LOGIN_LIMITS.account) {
    return { blocked: true, reason: "account" };
  }
  return { blocked: false };
}

/** Secondi fino alla fine del blocco, almeno 60. */
export function retryAfterSeconds(oldestFailureAt: string | null | undefined, now = Date.now()): number {
  if (!oldestFailureAt) return LOGIN_WINDOW_MINUTES * 60;
  const end = new Date(oldestFailureAt).getTime() + LOGIN_WINDOW_MINUTES * 60_000;
  if (Number.isNaN(end)) return LOGIN_WINDOW_MINUTES * 60;
  return Math.max(60, Math.ceil((end - now) / 1000));
}

/** Giorni in cui un login riuscito rende "noto" l'IP (login_attempts è tenuta 7 giorni). */
export const KNOWN_IP_DAYS = 7;

// deno-lint-ignore no-explicit-any
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Db = { from: (table: string) => any };

/**
 * Legge i contatori da `login_attempts`. `account` è l'email in minuscolo, o
 * `unknownUsernameKey(...)`. Un errore di lettura conta come zero (stesso
 * comportamento "fail-open" della RPC usata prima), ma va nei log.
 */
export async function loadLoginCounts(
  db: Db,
  { account, ip }: { account: string; ip: string | null },
  now = new Date(),
): Promise<LoginCounts> {
  const since = new Date(now.getTime() - LOGIN_WINDOW_MINUTES * 60_000).toISOString();
  const knownSince = new Date(now.getTime() - KNOWN_IP_DAYS * 86_400_000).toISOString();

  const failures = () =>
    db.from("login_attempts")
      .select("attempted_at", { count: "exact" })
      .eq("success", false)
      .gte("attempted_at", since)
      .order("attempted_at", { ascending: true })
      .limit(1);

  const count = (res: { count?: number | null; error?: { message?: string } | null }, what: string) => {
    if (res?.error) console.error(`[loginlimits] ${what}:`, res.error.message);
    return res?.count ?? 0;
  };

  const accountRes = await failures().eq("email", account);
  const counts: LoginCounts = {
    accountFailures: count(accountRes, "account"),
    accountIpFailures: 0,
    ipFailures: 0,
    knownIp: false,
    oldest: { account: accountRes?.data?.[0]?.attempted_at ?? null },
  };
  if (!ip) return counts;

  const [accountIpRes, ipRes, knownRes] = await Promise.all([
    failures().eq("email", account).eq("ip_address", ip),
    failures().eq("ip_address", ip),
    db.from("login_attempts")
      .select("id", { count: "exact", head: true })
      .eq("email", account)
      .eq("ip_address", ip)
      .eq("success", true)
      .gte("attempted_at", knownSince),
  ]);
  counts.accountIpFailures = count(accountIpRes, "account+ip");
  counts.ipFailures = count(ipRes, "ip");
  counts.knownIp = count(knownRes, "known ip") > 0;
  counts.oldest!.account_ip = accountIpRes?.data?.[0]?.attempted_at ?? null;
  counts.oldest!.ip = ipRes?.data?.[0]?.attempted_at ?? null;
  return counts;
}

/** Il fallimento più vecchio che pesa sul blocco deciso, per il "riprova tra". */
export function oldestFor(block: LoginBlock, counts: LoginCounts): string | null {
  return block.blocked ? counts.oldest?.[block.reason] ?? null : null;
}
