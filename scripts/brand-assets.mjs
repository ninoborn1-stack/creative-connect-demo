#!/usr/bin/env node
// Erzeugt alle Logo-Varianten, Favicon, App-Icons und Social-Share-Bilder (Open Graph) aus dem Logo.
// Quelle: public/brand/logo-bubbelgum-social-original.webp, das App-Icon aus der App (assets/brand/app-icon-*.png) (Original, wie geliefert) und die daraus
// freigestellten PNGs in assets/brand (B, Schriftzug, B plus Schriftzug; dieselben wie in der App).
// Ergebnis in public/brand, public/icons und public/og, versioniert. Nach neuem Logo oder neuen Farben: pnpm brand-assets
import { mkdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const brand = readFileSync(path.join(ROOT, "src/lib/brand.ts"), "utf8");
const pick = (re, fallback) => brand.match(re)?.[1] ?? fallback;
const NIGHT = pick(/night: "([^"]+)"/, "#011730");
const SKY = pick(/sky: "([^"]+)"/, "#55C2F7");
const RED = pick(/red: "([^"]+)"/, "#D61C26");
const BONE = "#EFF4F8";
const INK = pick(/ink: "([^"]+)"/, "#000F26"); // dunkler als Nachtblau, damit die Icon-Kachel (#011730) im OG-Bild absticht
const src = (f) => path.join(ROOT, "assets/brand", f);
const out = (...p) => path.join(ROOT, "public", ...p);
for (const d of ["brand", "icons", "og"]) mkdirSync(out(d), { recursive: true });

// 1. Logo-Varianten für Kopfzeile, Fußzeile, Handy-Vorschau, Bestätigungsseite und 404
const variants = [
  ["logo-full.png", "logo-full", [240, 480, 720, 1288]], // B plus „Bubbelgum social“
  ["wordmark.png", "wordmark", [400, 806]], // nur der Schriftzug (Fußzeile groß)
  ["b-mark.png", "b-mark", [32, 64, 128, 256, 448]], // nur das B
];
for (const [file, name, widths] of variants) {
  for (const w of widths) {
    const img = sharp(src(file)).resize({ width: w });
    await img.clone().webp({ quality: 88, alphaQuality: 100 }).toFile(out("brand", `${name}-${w}.webp`));
    await img.clone().png({ compressionLevel: 9 }).toFile(out("brand", `${name}-${w}.png`));
  }
}

// 2. App-Icon: das B auf Dunkelblau mit breitem himmelblauem Rand, genau wie in der App
// (Variante E aus brand/build-icons.py der App: Grund #011730, Rand 30 px in #55C2F7, Farben aus den Tokens der App auf das 449-px-B).
// app-icon-1024.png ist pixelgleich mit brand/preview/icon-E-1024.png der App, app-icon-flat-1024.png
// nutzt das flache B (zwei Flächen) für kleine Größen, app-icon-maskable-1024.png hat die Android-Sicherheitszone.
async function appIcon(file, size, radius = 0) {
  const img = sharp(src(file)).resize(size, size, { kernel: "lanczos3" });
  if (!radius) return img.png({ compressionLevel: 9 });
  const mask = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}"><rect width="${size}" height="${size}" rx="${radius}"/></svg>`);
  return sharp(await img.png().toBuffer()).composite([{ input: mask, blend: "dest-in" }]).png({ compressionLevel: 9 });
}
await (await appIcon("app-icon-1024.png", 512, 112)).toFile(out("icons", "icon-512.png"));
await (await appIcon("app-icon-1024.png", 192, 42)).toFile(out("icons", "icon-192.png"));
await (await appIcon("app-icon-1024.png", 180)).toFile(out("icons", "apple-touch-icon.png")); // iOS rundet selbst
await (await appIcon("app-icon-maskable-1024.png", 512)).toFile(out("icons", "maskable-512.png"));
await (await appIcon("app-icon-1024.png", 64, 14)).toFile(out("icons", "favicon-64.png"));
await (await appIcon("app-icon-flat-1024.png", 32, 7)).toFile(out("icons", "favicon-32.png"));

// 3. Social-Share-Bild 1200 × 630 je Sprache: Logo, Claim, Unterzeile auf Nachtblau mit weichem Himmelblau-Licht
const LOGO_W = 620;
const logo = await sharp(src("logo-full.png")).resize({ width: LOGO_W }).png().toBuffer();
const ogIcon = await (await appIcon("app-icon-1024.png", 240, 54)).toBuffer();
const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");
const og = (claim, sub, tags) => `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
  <defs>
    <radialGradient id="g" cx="78%" cy="18%" r="70%"><stop offset="0" stop-color="${SKY}" stop-opacity=".28"/><stop offset="1" stop-color="${SKY}" stop-opacity="0"/></radialGradient>
    <radialGradient id="r" cx="8%" cy="100%" r="45%"><stop offset="0" stop-color="${RED}" stop-opacity=".22"/><stop offset="1" stop-color="${RED}" stop-opacity="0"/></radialGradient>
    <filter id="soft" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="22"/></filter>
  </defs>
  <rect width="1200" height="630" fill="${INK}"/>
  <rect width="1200" height="630" fill="url(#g)"/>
  <rect width="1200" height="630" fill="url(#r)"/>
  <!-- Icon-Kachel oben rechts: weicher Schatten darunter und Himmelblau-Schein, damit sie sofort auffällt -->
  <rect x="904" y="92" width="224" height="224" rx="54" fill="#000000" fill-opacity=".7" filter="url(#soft)"/>
  <rect x="884" y="52" width="264" height="264" rx="64" fill="${SKY}" fill-opacity=".38" filter="url(#soft)"/>
  <text x="80" y="420" font-family="'Helvetica Neue', Helvetica, Arial, sans-serif" font-weight="800" font-size="62" letter-spacing="-1" fill="${BONE}">${esc(claim)}</text>
  <text x="80" y="478" font-family="'Helvetica Neue', Helvetica, Arial, sans-serif" font-weight="500" font-size="32" fill="${SKY}">${esc(sub)}</text>
  <text x="80" y="566" font-family="Menlo, 'DejaVu Sans Mono', monospace" font-size="22" letter-spacing="4" fill="${BONE}" fill-opacity=".6">${tags}</text>
</svg>`;
for (const [lang, claim, sub, tags] of [
  ["de", "Swipe dich durch die Szene.", "Die App, die dich nach vorne bringt.", "ARTISTS · EVENTS · MUSIK · STUDIOS"],
  ["en", "Swipe through the scene.", "The app that moves you forward.", "ARTISTS · EVENTS · MUSIC · STUDIOS"],
]) {
  await sharp(Buffer.from(og(claim, sub, tags))).composite([{ input: logo, left: 64, top: 64 }, { input: ogIcon, left: 1200 - 64 - 240, top: 64 }]).png().toFile(out("og", `og-${lang}.png`));
}
console.log("Marken-Assets erzeugt: public/brand, public/icons, public/og");
