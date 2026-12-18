import { expect, test, type Page } from "@playwright/test";
import { PAGES_BY_LANG } from "./pages";

// Warteliste auf der Landingpage. Die Schnittstelle der App, der Speicher und Turnstile sind nachgestellt, es geht nichts raus.
const API = "https://api.test/api/warteliste", STORE = "https://store.test/";
const png = (name: string, bytes = 2000) => ({ name, mimeType: "image/png", buffer: Buffer.alloc(bytes, 1) });
const mp3 = (name: string, bytes = 3000) => ({ name, mimeType: "audio/mpeg", buffer: Buffer.alloc(bytes, 1) });
const CORS = { "access-control-allow-origin": "*", "access-control-allow-headers": "*", "access-control-allow-methods": "*" };
type Reply = { status: number; body?: unknown };

async function mock(page: Page, opts: { create?: Reply; finish?: (n: number) => Reply | undefined; put?: (n: number) => Reply | undefined; captcha?: boolean } = {}) {
  const log = { created: [] as Record<string, unknown>[], puts: [] as { url: string; type: string }[], finished: [] as unknown[], turnstile: 0 };
  await page.addInitScript((url) => { window.__WAITLIST_OVERRIDE__ = { url, siteKey: "test-key" }; }, API);
  await page.route("https://challenges.cloudflare.com/**", (r) => {
    log.turnstile++;
    return r.fulfill({ contentType: "text/javascript", body: `window.turnstile={render:(el,o)=>{${opts.captcha === false ? "" : "setTimeout(()=>o.callback('tok'),10);"}return 'w'},remove(){}}` });
  });
  await page.route(`${API}**`, async (r) => {
    const q = r.request();
    if (q.method() === "OPTIONS") return r.fulfill({ status: 204, headers: CORS });
    const body = q.postDataJSON();
    if (q.url().endsWith("/fertig")) {
      log.finished.push(body);
      const f = opts.finish?.(log.finished.length);
      return r.fulfill({ status: f?.status ?? 200, headers: CORS, json: f?.body ?? { ok: true } });
    }
    log.created.push(body);
    if (opts.create) return r.fulfill({ status: opts.create.status, headers: CORS, json: opts.create.body ?? {} });
    return r.fulfill({ status: 200, headers: CORS, json: { ok: true, id: "e1", token: "t1", uploads: body.files.map((_: unknown, i: number) => ({ url: `${STORE}${i}` })) } });
  });
  await page.route(`${STORE}**`, async (r) => {
    if (r.request().method() === "OPTIONS") return r.fulfill({ status: 204, headers: CORS });
    log.puts.push({ url: r.request().url(), type: r.request().headers()["content-type"] });
    await new Promise((ok) => setTimeout(ok, 150));
    const p = opts.put?.(log.puts.length);
    return r.fulfill({ status: p?.status ?? 200, headers: CORS, json: p?.body ?? {} });
  });
  return log;
}
async function fill(page: Page) {
  const form = page.getByTestId("waitlist-form");
  await form.locator('[name="name"]').fill("Mila Sternberg");
  await form.locator('[name="email"]').fill("Mila@Example.com");
  await form.locator('[name="roles"][value="artist"]').check();
  await form.locator('[name="city"]').fill("Köln");
  await form.getByTestId("consent").check();
  return form;
}

for (const lang of ["de", "en"] as const) {
  const t = lang === "de"
    ? { cta: "Platz sichern", nav: "Warteliste", done: "Fast geschafft, bestätige deine Mail.", wait: "Die Mail kann ein paar Minuten dauern. Schau auch im Spam-Ordner nach.", role: "Bitte wähl mindestens eine Rolle aus.", name: "Bitte gib deinen Namen ein.", privacy: ["Supabase", "12 Monaten", "Abmelden"] }
    : { cta: "Save your spot", nav: "Waitlist", done: "Almost there, confirm your email.", wait: "The email can take a few minutes. Also check your spam folder.", role: "Please pick at least one role.", name: "Please enter your name.", privacy: ["Supabase", "12 months", "unsubscribe"] };
  const own = new RegExp(`/${lang}/warteliste/(\\?rolle=\\w+)?$`);

  test(`${lang}: alle Wartelisten-Knöpfe führen auf die eigene Seite, keiner in die App`, async ({ page }) => {
    test.setTimeout(90_000);
    for (const p of PAGES_BY_LANG[lang]) {
      await page.goto(`${lang}/${p}`, { waitUntil: "domcontentloaded" });
      const hrefs = await page.locator("a[href]").evaluateAll((as) => as.map((a) => a.getAttribute("href")!));
      expect(hrefs.filter((h) => /^https?:.*warteliste/.test(h)), p).toEqual([]);
      expect(hrefs.filter((h) => own.test(h)).length, p).toBeGreaterThanOrEqual(2); // Kopfzeile und Footer
    }
    await page.goto(`${lang}/`);
    const ctas = await page.getByRole("main").getByRole("link", { name: t.cta }).all();
    expect(ctas.length).toBeGreaterThanOrEqual(3); // Hero, Zugang, Abschluss
    for (const a of ctas) await expect(a).toHaveAttribute("href", own);
  });

  test(`${lang}: Handy-Menü führt zur eigenen Wartelisten-Seite`, async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto(`${lang}/artists/`);
    await page.locator("#menue-knopf").click();
    await page.locator("#mobil-menue").getByRole("link", { name: t.nav, exact: true }).click();
    await expect(page).toHaveURL(own);
    await expect(page.getByTestId("waitlist-form")).toBeVisible();
  });

  test(`${lang}: alle Angaben und Dateien kommen an, danach Bestätigungsseite`, async ({ page }) => {
    const log = await mock(page);
    await page.goto(`${lang}/warteliste/`);
    for (const text of t.privacy) await expect(page.getByTestId("privacy-short")).toContainText(text);
    const form = await fill(page);
    await form.locator('[name="roles"][value="label"]').check();
    await form.locator('[name="genres"][value="Techno"]').check();
    await form.locator('[name="genres"][value="Fotografie"]').check();
    await form.locator('[name="bio"]').fill("Singer-Songwriterin");
    await form.locator('[name="link-instagram"]').fill("@mila.st");
    await form.locator('[name="link-website"]').fill("mila.example.com");
    await form.getByTestId("files-image").locator("input").setInputFiles([png("a.png"), png("b.png")]);
    await form.getByTestId("files-audio").locator("input").setInputFiles(mp3("song.mp3"));
    await page.waitForTimeout(200);
    await form.getByRole("button", { name: t.cta }).click();
    await expect(page.getByRole("progressbar")).toBeVisible();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(t.done);
    await expect(page.getByTestId("form-success")).toContainText("mila@example.com");
    await expect(page.getByTestId("form-success")).toContainText(t.wait);
    await expect(page.getByTestId("waitlist-form")).toHaveCount(0);
    expect(log.created).toEqual([{
      name: "Mila Sternberg", email: "mila@example.com", roles: ["artist", "label"], role: "artist", city: "Köln", genres: ["Techno", "Fotografie"], bio: "Singer-Songwriterin",
      links: { instagram: "https://instagram.com/mila.st", website: "https://mila.example.com/" }, consent: true, locale: lang, website: "", captchaToken: "tok",
      files: [{ kind: "image", name: "a.png", type: "image/png", size: 2000 }, { kind: "image", name: "b.png", type: "image/png", size: 2000 }, { kind: "audio", name: "song.mp3", type: "audio/mpeg", size: 3000 }],
    }]);
    expect(log.puts).toEqual([{ url: `${STORE}0`, type: "image/png" }, { url: `${STORE}1`, type: "image/png" }, { url: `${STORE}2`, type: "audio/mpeg" }]);
    expect(log.finished).toEqual([{ id: "e1", token: "t1" }]);
  });

  test(`${lang}: leeres Formular zeigt Fehler am Feld und setzt den Fokus`, async ({ page }) => {
    const log = await mock(page);
    await page.goto(`${lang}/warteliste/`);
    const form = page.getByTestId("waitlist-form");
    await form.getByRole("button", { name: t.cta }).click();
    for (const k of ["name", "email", "role", "city", "consent"]) await expect(page.getByTestId(`error-${k}`)).toBeVisible();
    await expect(page.getByTestId("error-name")).toHaveText(t.name);
    await expect(page.getByTestId("error-role")).toHaveText(t.role);
    await expect(form.locator('[name="name"]')).toBeFocused();
    await expect(form.locator('[name="name"]')).toHaveAttribute("aria-invalid", "true");
    await form.locator('[name="name"]').fill("Mila");
    await expect(page.getByTestId("error-name")).toHaveCount(0);
    expect(log.created).toEqual([]);
  });
}

test("Dateien: zu viele, zu groß, falsches Format", async ({ page }) => {
  await mock(page);
  await page.goto("de/warteliste/");
  const images = page.getByTestId("files-image"), audio = page.getByTestId("files-audio");
  await images.locator("input").setInputFiles([1, 2, 3, 4, 5, 6].map((n) => png(`${n}.png`)));
  await expect(images.getByRole("listitem")).toHaveCount(5);
  await expect(page.getByTestId("error-image")).toContainText("Höchstens 5 Dateien");
  await expect(images.locator("input")).toHaveCount(0);
  await images.getByRole("button", { name: "1.png entfernen" }).click();
  await expect(images.getByRole("listitem")).toHaveCount(4);
  await images.locator("input").setInputFiles(png("riesig.png", 10 * 1024 * 1024 + 1));
  await expect(page.getByTestId("error-image")).toContainText("riesig.png ist zu groß. Höchstens 10 MB.");
  await audio.locator("input").setInputFiles({ name: "text.pdf", mimeType: "application/pdf", buffer: Buffer.from("x") });
  await expect(page.getByTestId("error-audio")).toContainText("text.pdf: Dieses Format geht leider nicht.");
  await audio.locator("input").setInputFiles(mp3("lang.mp3", 20 * 1024 * 1024 + 1));
  await expect(page.getByTestId("error-audio")).toContainText("Höchstens 20 MB.");
});

test("Upload bricht ab: nur die fehlende Datei wird wiederholt, Angaben gehen nicht doppelt raus", async ({ page }) => {
  const log = await mock(page, { put: (n) => (n === 2 ? { status: 500 } : undefined) });
  await page.goto("de/warteliste/");
  const form = await fill(page);
  await form.getByTestId("files-image").locator("input").setInputFiles([png("a.png"), png("b.png")]);
  await page.waitForTimeout(200);
  await form.getByRole("button", { name: "Platz sichern" }).click();
  await expect(page.getByTestId("form-status")).toContainText("Nicht alle Dateien sind angekommen");
  await expect(form.locator('li[data-status="failed"]')).toContainText("b.png");
  expect(log.finished).toEqual([]);
  await form.getByRole("button", { name: "Noch mal versuchen" }).click();
  await expect(page.getByTestId("form-success")).toBeVisible();
  expect(log.created).toHaveLength(1);
  expect(log.puts.map((p) => p.url)).toEqual([`${STORE}0`, `${STORE}1`, `${STORE}1`]);
});

test("Fehler der Schnittstelle: am Feld, zu viele Versuche, ohne Turnstile geht nichts raus", async ({ page, browser, baseURL }) => {
  await mock(page, { create: { status: 422, body: { error: "invalid_field", field: "email" } } });
  await page.goto("de/warteliste/");
  await (await fill(page)).getByRole("button", { name: "Platz sichern" }).click({ delay: 100 });
  await expect(page.getByTestId("error-email")).toBeVisible();
  const p2 = await browser.newPage({ baseURL });
  await mock(p2, { create: { status: 429, body: { error: "rate_limited" } } });
  await p2.goto("de/warteliste/");
  await (await fill(p2)).getByRole("button", { name: "Platz sichern" }).click({ delay: 100 });
  await expect(p2.getByTestId("form-status")).toContainText("zu viele Versuche");
  const p3 = await browser.newPage({ baseURL });
  const log = await mock(p3, { captcha: false });
  await p3.goto("de/warteliste/");
  await (await fill(p3)).getByRole("button", { name: "Platz sichern" }).click();
  await expect(p3.getByTestId("form-status")).toContainText("Sicherheitsprüfung");
  expect(log.created).toEqual([]);
});

test("Datei schon angekommen oder von der App abgelehnt: entfernen und ohne sie abschließen", async ({ page }) => {
  const log = await mock(page, {
    put: (n) => (n === 1 ? { status: 400, body: { statusCode: "409", error: "Duplicate", message: "The resource already exists" } } : undefined),
    finish: (n) => (n === 1 ? { status: 422, body: { error: "file_type", field: "files[1]" } } : undefined),
  });
  await page.goto("de/warteliste/");
  const form = await fill(page);
  await form.getByTestId("files-image").locator("input").setInputFiles([png("a.png"), png("b.png")]);
  await page.waitForTimeout(200);
  await form.getByRole("button", { name: "Platz sichern" }).click();
  await expect(page.getByTestId("error-image")).toHaveText("b.png: Dieses Format geht leider nicht.");
  await form.getByRole("button", { name: "b.png entfernen" }).click();
  await form.getByRole("button", { name: "Noch mal versuchen" }).click();
  await expect(page.getByTestId("form-success")).toBeVisible();
  expect(log.created).toHaveLength(1);
  expect(log.puts).toHaveLength(2);
  expect(log.finished).toEqual([{ id: "e1", token: "t1" }, { id: "e1", token: "t1", skipMissing: true }]);
});

test("Links nur vom passenden Dienst, höchstens 10 Genres, Fehler der App landen am richtigen Feld", async ({ page }) => {
  const log = await mock(page, { create: { status: 422, body: { error: "link_invalid", field: "links.soundcloud" } } });
  await page.goto("de/warteliste/");
  const form = await fill(page);
  const boxes = form.locator('[name="genres"]');
  for (let i = 0; i < 10; i++) await boxes.nth(i).check();
  await expect(boxes.nth(10)).toBeDisabled();
  await form.locator('[name="link-spotify"]').fill("example.com/artist");
  await form.locator('[name="link-instagram"]').fill("https://www.instagram.com/Mila.St/?hl=de");
  await form.getByRole("button", { name: "Platz sichern" }).click();
  await expect(page.getByTestId("error-spotify")).toHaveText("Hier passt nur ein Link von Spotify.");
  await expect(page.getByTestId("error-instagram")).toHaveCount(0);
  expect(log.created).toEqual([]);
  await form.locator('[name="link-spotify"]').fill("open.spotify.com/artist/1");
  await form.getByRole("button", { name: "Platz sichern" }).click();
  await expect(page.getByTestId("error-soundcloud")).toBeVisible();
  expect(log.created[0]).toMatchObject({ links: { instagram: "https://instagram.com/mila.st", spotify: "https://open.spotify.com/artist/1" } });
  expect(log.created[0].genres).toHaveLength(10);
});

test("Turnstile lädt erst beim Benutzen, Rolle per Adresse vorbelegt", async ({ page }) => {
  const log = await mock(page);
  await page.goto("de/warteliste/?rolle=veranstalter");
  await expect(page.locator('[name="roles"]:checked')).toHaveCount(1);
  await expect(page.locator('[name="roles"][value="organizer"]')).toBeChecked();
  await page.waitForTimeout(500);
  expect(log.turnstile).toBe(0);
  await page.locator('[name="name"]').focus();
  await expect.poll(() => log.turnstile).toBe(1);
});

test("Wartelisten-Seite passt bei 320, 375 und 1440 px, auch mit Fehlern und langen Dateinamen", async ({ page }) => {
  await mock(page);
  for (const lang of ["de", "en"]) for (const width of [320, 375, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto(`${lang}/warteliste/`);
    const form = page.getByTestId("waitlist-form");
    await form.getByTestId("files-image").locator("input").setInputFiles(png(`${"sehr-langer-name-".repeat(6)}.png`));
    await form.locator('button[type="submit"]').click();
    await expect(page.getByTestId("error-name")).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth), `${lang} ${width}`).toBeLessThanOrEqual(0);
  }
});

test("Rollen: mindestens 1, höchstens 4, Fehler am Feld, Fehler der App landet am Feld", async ({ page }) => {
  const log = await mock(page, { create: { status: 422, body: { error: "invalid_field", field: "roles" } } });
  await page.goto("de/warteliste/");
  const form = await fill(page);
  await form.locator('[name="roles"][value="artist"]').uncheck();
  await form.getByRole("button", { name: "Platz sichern" }).click();
  await expect(page.getByTestId("error-role")).toHaveText("Bitte wähl mindestens eine Rolle aus.");
  await expect(page.getByTestId("roles")).toBeFocused();
  expect(log.created).toEqual([]);
  for (const v of ["fan", "artist", "studio", "organizer"]) await form.locator(`[name="roles"][value="${v}"]`).check();
  await expect(page.getByTestId("error-role")).toHaveCount(0);
  await expect(form.locator('[name="roles"]:disabled')).toHaveCount(5);
  await expect(form.locator('[name="roles"][value="model"]')).toBeDisabled();
  await form.locator('[name="roles"][value="fan"]').uncheck();
  await expect(form.locator('[name="roles"]:disabled')).toHaveCount(0);
  await form.locator('[name="roles"][value="model"]').check();
  await page.waitForTimeout(100);
  await form.getByRole("button", { name: "Platz sichern" }).click();
  await expect(page.getByTestId("error-role")).toBeVisible();
  expect(log.created[0]).toMatchObject({ roles: ["artist", "studio", "organizer", "model"], role: "artist" });
});

test("kleine Dateien zeigen KB statt 0,0 MB", async ({ page }) => {
  await mock(page);
  await page.goto("de/warteliste/");
  const images = page.getByTestId("files-image");
  await images.locator("input").setInputFiles([png("winzig.png", 300), png("klein.png", 40_000), png("gross.png", 3 * 1024 * 1024)]);
  await expect(images.getByRole("listitem").nth(0)).toContainText("1 KB");
  await expect(images.getByRole("listitem").nth(1)).toContainText("39 KB");
  await expect(images.getByRole("listitem").nth(2)).toContainText("3,0 MB");
  await expect(images).not.toContainText("0,0 MB");
});
