import { test, expect } from "./support/test";
import { seedStudent, student } from "./support/seed";

/** Login alunno: senza accesso il cliente pagante non usa quello che ha comprato. */

test.beforeEach(async ({ fake }) => {
  seedStudent(fake);
  // Come la funzione vera: accetta email o nome utente e restituisce la sessione.
  // Con credenziali sbagliate risponde 200 con { error } (non 401).
  fake.fn("student-login", (body, { fake }) => {
    const { identifier, password } = body as { identifier: string; password: string };
    const user = fake.users.find((u) => (u.username === identifier || u.email === identifier) && u.password === password);
    return user
      ? { body: { session: fake.createSession(user) } }
      : { body: { error: "Nome utente o password non corretti" } };
  });
  fake.fn("check-login-attempts", () => ({ body: { blocked: false } }));
});

test("l'alunno entra con il nome utente e arriva alla sua dashboard", async ({ page, fake }) => {
  await page.goto("/auth");
  await page.getByLabel("Email o Nome Utente").fill(student.username!);
  await page.getByLabel("Password").fill(student.password);
  await page.getByRole("button", { name: "Accedi" }).last().click();

  await expect(page).toHaveURL(/\/area-riservata$/);
  await expect(page.getByRole("heading", { name: /Ciao, Luca Bianchi/ })).toBeVisible();
  await expect(page.getByText("Python Base").first()).toBeVisible();

  expect(fake.callsTo("student-login")[0].body).toEqual({ identifier: "luca123", password: student.password });
  // Il blocco per tentativi lo decide student-login: nessun pre-controllo
  expect(fake.callsTo("check-login-attempts")).toHaveLength(0);
});

test("con l'email entra senza pre-controllo per sola email", async ({ page, fake }) => {
  await page.goto("/auth");
  await page.getByLabel("Email o Nome Utente").fill(student.email);
  await page.getByLabel("Password").fill(student.password);
  await page.getByRole("button", { name: "Accedi" }).last().click();

  await expect(page).toHaveURL(/\/area-riservata$/);
  expect(fake.callsTo("student-login")[0].body).toEqual({ identifier: student.email, password: student.password });
  // Un controllo per sola email mostrerebbe "bloccato" anche alla vittima di
  // chi sbaglia apposta la sua password (audit M-03)
  expect(fake.callsTo("check-login-attempts")).toHaveLength(0);
});

test("password sbagliata: messaggio d'errore e nessun accesso", async ({ page }) => {
  await page.goto("/auth");
  await page.getByLabel("Email o Nome Utente").fill(student.username!);
  await page.getByLabel("Password").fill("sbagliata");
  await page.getByRole("button", { name: "Accedi" }).last().click();

  await expect(page.getByText("Nome utente o password non corretti", { exact: true })).toBeVisible();
  await expect(page).toHaveURL(/\/auth$/);
});

test("troppi tentativi: student-login risponde 429 e l'alunno vede il blocco", async ({ page, fake }) => {
  const message = "Hai sbagliato la password 10 volte. Riprova tra 10 minuti oppure chiedi al tuo genitore di impostare una nuova password dalla sua area riservata.";
  fake.fn("student-login", () => ({
    status: 429,
    body: { error: message, blocked: true, retry_after_seconds: 600 },
  }));

  await page.goto("/auth");
  await page.getByLabel("Email o Nome Utente").fill(student.username!);
  await page.getByLabel("Password").fill(student.password);
  await page.getByRole("button", { name: "Accedi" }).last().click();

  await expect(page.getByText("Accesso temporaneamente bloccato", { exact: true })).toBeVisible();
  await expect(page.getByText(message, { exact: true })).toBeVisible();
  await expect(page).toHaveURL(/\/auth$/);
});

test("chi apre l'area riservata senza sessione torna al login", async ({ page }) => {
  await page.goto("/area-riservata/acquisti");
  await expect(page).toHaveURL(/\/auth/);
});
