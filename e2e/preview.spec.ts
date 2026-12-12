import { expect, test, type Locator, type Page } from "@playwright/test";

// Interaktive App-Vorschau auf der Startseite (Desktop und 375 px).
// Aufbau wie die App: Start (Feed | Match), Entdecken (Chips), Erstellen, Nachrichten, Profil.
async function openPreview(page: Page, lang: "de" | "en" = "de") {
  await page.goto(`${lang}/`);
  await page.locator("#vorschau").scrollIntoViewIfNeeded(); // Vorschau lädt erst im Viewport
  const preview = page.getByTestId("preview");
  await preview.scrollIntoViewIfNeeded();
  await expect(preview).toBeVisible();
  return preview;
}

const tab = (preview: Locator, name: string) => preview.getByRole("navigation").getByRole("button", { name, exact: true });

async function openMatch(page: Page) {
  const preview = await openPreview(page);
  await preview.getByTestId("preview-home-mode").getByRole("button", { name: "Match", exact: true }).click();
  await expect(page.getByTestId("swipe-card")).toBeVisible();
  return preview;
}

async function openChip(preview: Locator, name: string) {
  await tab(preview, "Entdecken").click();
  await preview.getByTestId("preview-chips").getByRole("button", { name, exact: true }).click();
}

async function dragCard(page: Page, dx: number) {
  const card = page.getByTestId("swipe-card");
  await card.scrollIntoViewIfNeeded();
  const box = (await card.boundingBox())!;
  const x = box.x + box.width / 2;
  const y = box.y + box.height / 3;
  await page.mouse.move(x, y);
  await page.mouse.down();
  for (let i = 1; i <= 8; i++) await page.mouse.move(x + (dx * i) / 8, y + 4);
  await page.mouse.up();
}

test("Tab-Leiste: Start, Entdecken, Erstellen, Nachrichten, Profil, kein Events-Tab", async ({ page }) => {
  const preview = await openPreview(page);
  const names = await preview.getByRole("navigation").getByRole("button").evaluateAll((els) => els.map((e) => e.getAttribute("aria-label")));
  expect(names).toEqual(["Start", "Entdecken", "Erstellen", "Nachrichten", "Profil"]);
  await expect(tab(preview, "Events")).toHaveCount(0);
  await expect(page.getByTestId("preview-feed")).toBeVisible(); // Start öffnet mit dem Feed
});

test("Match: Drag nach links zeigt die nächste Karte", async ({ page }) => {
  await openMatch(page);
  await expect(page.getByTestId("swipe-card")).toHaveAttribute("data-card", "mila");
  await expect(page.getByTestId("preview-hint")).toContainText("Zusammenarbeiten");
  await dragCard(page, -220);
  await expect(page.getByTestId("swipe-card")).toHaveAttribute("data-card", "nord");
  await expect(page.getByTestId("preview-hint")).toBeHidden();
});

test("Match: kurzer Drag federt zurück", async ({ page }) => {
  await openMatch(page);
  await dragCard(page, 40);
  await expect(page.getByTestId("swipe-card")).toHaveAttribute("data-card", "mila");
});

test("Match: „Nicht jetzt“ und Rückgängig", async ({ page }) => {
  const preview = await openMatch(page);
  await preview.getByRole("button", { name: "Nicht jetzt" }).click();
  await expect(page.getByTestId("swipe-card")).toHaveAttribute("data-card", "nord");
  await preview.getByRole("button", { name: "Rückgängig" }).click();
  await expect(page.getByTestId("swipe-card")).toHaveAttribute("data-card", "mila");
});

test("Match → Chat → Nachricht senden mit Antwort", async ({ page }) => {
  const preview = await openMatch(page);
  await dragCard(page, 240);
  const match = page.getByTestId("preview-match");
  await expect(match).toContainText("Ihr habt ein Match");
  await expect(match).toContainText("Du und Mila Sternberg wollt zusammenarbeiten.");
  await match.getByRole("button", { name: "Nachricht schreiben" }).click();
  const chat = page.getByTestId("preview-chat");
  await expect(chat).toContainText("Mila Sternberg");
  await chat.getByLabel("Nachricht schreiben …").fill("Freitag passt!");
  await chat.getByRole("button", { name: "Senden" }).click();
  await expect(chat.getByTestId("msg-me").last()).toHaveText("Freitag passt!");
  await expect(chat.getByTestId("msg-them")).toHaveCount(3, { timeout: 5000 });
  await expect(preview).toBeVisible();
});

test("Match-Dialog: Fokusfalle, Escape schließt", async ({ page }) => {
  const preview = await openMatch(page);
  await preview.getByRole("button", { name: "Zusammenarbeiten" }).click();
  const match = page.getByTestId("preview-match");
  await expect(match).toBeVisible();
  await expect(match.getByRole("button", { name: "Nachricht schreiben" })).toBeFocused();
  for (let i = 0; i < 3; i++) {
    await page.keyboard.press("Tab");
    expect(await match.evaluate((el) => el.contains(document.activeElement))).toBe(true);
  }
  await page.keyboard.press("Shift+Tab");
  expect(await match.evaluate((el) => el.contains(document.activeElement))).toBe(true);
  await page.keyboard.press("Escape");
  await expect(match).toBeHidden();
  await expect(page.getByTestId("swipe-card")).toHaveAttribute("data-card", "nord");
});

test("Feed: Doppeltipp gibt eine Bubble", async ({ page }) => {
  await openPreview(page);
  const feed = page.getByTestId("preview-feed");
  await expect(feed).toBeVisible();
  const count = feed.getByTestId("feed-like-count").first();
  const before = Number(await count.textContent());
  await feed.getByTestId("feed-image").first().dblclick();
  await expect(count).toHaveText(String(before + 1));
  await expect(feed.getByRole("button", { name: "Bubble geben", exact: true }).first()).toHaveAttribute("aria-pressed", "true");
  await feed.getByTestId("feed-image").first().dblclick(); // nimmt die Bubble nie zurück
  await expect(count).toHaveText(String(before + 1));
});

test("Feed: Algorithmus-Schalter zeigt Hinweis, Newcomer zuerst", async ({ page }) => {
  const preview = await openPreview(page);
  await preview.getByRole("button", { name: "Neu entdecken" }).click();
  await expect(page.getByTestId("preview-toast")).toContainText("Algorithmus aus");
  await expect(page.getByTestId("feed-image").first()).toHaveAccessibleName(/^Nachtfahrt/);
});

test("Entdecken > Events: merken zeigt Erinnerung und „Deine Events“", async ({ page }) => {
  const preview = await openPreview(page);
  await openChip(preview, "Events");
  await page.getByTestId("preview-event-save").first().click();
  await expect(page.getByTestId("preview-toast")).toContainText("7 Tage, 1 Tag und 3 Stunden");
  await expect(page.getByTestId("preview-my-events")).toContainText("Beat-Workshop");
});

test("Entdecken: Chips Chancen und Förderung zeigen Inhalte", async ({ page }) => {
  const preview = await openPreview(page);
  await openChip(preview, "Chancen");
  const chances = page.getByTestId("preview-chances");
  await expect(chances).toContainText("Open Call: Wandbild Hafenhalle");
  await expect(chances.getByTestId("preview-chance-save")).toHaveCount(3);
  await chances.getByTestId("preview-chance-save").first().click();
  await expect(chances.getByTestId("preview-chance-save").first()).toHaveAttribute("aria-pressed", "true");
  await preview.getByTestId("preview-chips").getByRole("button", { name: "Förderung", exact: true }).click();
  const funding = page.getByTestId("preview-funding");
  await expect(funding).toContainText("Projektförderung Musik");
  await expect(funding).toContainText("Über 300 Programme");
});

test("Vorschau zurücksetzen", async ({ page }) => {
  const preview = await openMatch(page);
  await preview.getByRole("button", { name: "Nicht jetzt" }).click();
  await preview.getByRole("button", { name: "Nicht jetzt" }).click();
  await page.getByTestId("preview-reset").click();
  await expect(page.getByTestId("preview-feed")).toBeVisible();
  await preview.getByTestId("preview-home-mode").getByRole("button", { name: "Match", exact: true }).click();
  await expect(page.getByTestId("swipe-card")).toHaveAttribute("data-card", "mila");
  await expect(page.getByTestId("preview-hint")).toBeVisible();
});

test("Englische Vorschau", async ({ page }) => {
  await openPreview(page, "en");
  const preview = page.getByRole("region", { name: "Interactive app preview" });
  await expect(tab(preview, "Discover")).toBeVisible();
  await preview.getByRole("button", { name: "Match", exact: true }).click();
  await expect(preview.getByRole("button", { name: "Not now" })).toBeVisible();
  await expect(preview.getByRole("button", { name: "Collab" })).toBeVisible();
});

test("Handy-Rahmen behält seine Höhe, lange Listen scrollen innen", async ({ page }) => {
  const preview = await openPreview(page);
  const frame = page.getByRole("region", { name: "Interaktive App-Vorschau" });
  const before = (await frame.boundingBox())!.height;
  await openChip(preview, "Events");
  await expect(page.getByTestId("preview-events")).toBeVisible();
  expect(Math.abs((await frame.boundingBox())!.height - before)).toBeLessThan(2);
});
