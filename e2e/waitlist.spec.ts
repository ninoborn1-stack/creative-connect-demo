import { expect, test } from "@playwright/test";
import { LINKS } from "../src/lib/brand";
import { PAGES_BY_LANG } from "./pages";

// Es gibt nur eine Warteliste, die in der App. Kein Knopf und kein Formular der Seite führt mehr auf die alte.
for (const lang of ["de", "en"] as const) {
  const label = lang === "de" ? "Profil jetzt vorbereiten" : "Set up your profile now";

  test(`${lang}: kein Link auf die alte Wartelisten-Seite, kein altes Formular`, async ({ page }) => {
    test.setTimeout(90_000);
    for (const p of PAGES_BY_LANG[lang]) {
      await page.goto(`${lang}/${p}`, { waitUntil: "domcontentloaded" });
      const hrefs = await page.locator("a[href]").evaluateAll((as) => as.map((a) => a.getAttribute("href")!));
      // erlaubt ist nur der Sprachwechsel und der Link zum Inhalt auf der Seite selbst
      const old = hrefs.filter((h) => /warteliste/.test(h) && h !== LINKS.waitlist);
      if (p === "warteliste/") expect(old.every((h) => /\/(de|en)\/warteliste\/$/.test(h)), `${p}: ${old}`).toBe(true);
      else expect(old, p).toEqual([]);
      expect(hrefs.filter((h) => h === LINKS.waitlist).length, p).toBeGreaterThanOrEqual(2); // Kopfzeile und Footer
      await expect(page.getByTestId("waitlist-form")).toHaveCount(0);
      if (p !== "backstage/") await expect(page.locator("form")).toHaveCount(0);
    }
  });

  test(`${lang}: Startseite und Wartelisten-Seite führen per Knopf zur App`, async ({ page }) => {
    await page.goto(`${lang}/`);
    const main = page.getByRole("main");
    expect(await main.getByRole("link", { name: label }).count()).toBeGreaterThanOrEqual(3); // Hero, Zugang, Abschluss
    for (const a of await main.getByRole("link", { name: label }).all()) await expect(a).toHaveAttribute("href", LINKS.waitlist);
    await page.goto(`${lang}/warteliste/`);
    await expect(page.getByTestId("waitlist-card").getByRole("link", { name: label })).toHaveAttribute("href", LINKS.waitlist);
    await expect(page.locator('meta[http-equiv="refresh"], meta[name="robots"]')).toHaveCount(0);
    await page.waitForTimeout(1500);
    await expect(page).toHaveURL(new RegExp(`/${lang}/warteliste/$`)); // kein automatischer Sprung
  });

  test(`${lang}: Handy-Menü führt zur Warteliste der App`, async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto(`${lang}/artists/`);
    await page.locator("#menue-knopf").click();
    await expect(page.locator("#mobil-menue").getByRole("link", { name: lang === "de" ? "Warteliste" : "Waitlist", exact: true })).toHaveAttribute("href", LINKS.waitlist);
  });
}
