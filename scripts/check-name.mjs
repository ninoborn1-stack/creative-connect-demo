#!/usr/bin/env node
// Prüft, dass nach außen nur „Bubbelgum“ steht und nirgends die alte Schreibweise mit „ble“.
// Erlaubt ist nur der technische Name des App-Repos und der Web-App-Adresse („bubblegum-app…“), der ist intern.
// Durchsucht src/ und die Textdateien in public/, nach einem Build zusätzlich out/ (HTML, Manifest, Sitemap).
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const TEXT = /\.(tsx?|mjs|css|json|md|svg|xml|txt|webmanifest|html)$/;
const OLD = /bubblegum(?!-app)/i;
const hits = [];

function walk(dir) {
  for (const name of readdirSync(dir)) {
    const p = path.join(dir, name);
    if (statSync(p).isDirectory()) {
      if (name !== "_next") walk(p);
    } else if (TEXT.test(name)) {
      readFileSync(p, "utf8").split("\n").forEach((line, i) => OLD.test(line) && hits.push(`${path.relative(ROOT, p)}:${i + 1}: ${line.trim().slice(0, 100)}`));
    }
  }
}
for (const dir of ["src", "public", "out"]) if (existsSync(path.join(ROOT, dir))) walk(path.join(ROOT, dir));

if (hits.length) {
  console.error(`Alte Schreibweise „Bubblegum“ gefunden (${hits.length}), richtig ist „Bubbelgum“:\n` + hits.join("\n"));
  process.exit(1);
}
console.log("Name ok: nur „Bubbelgum“ in src/, public/ und out/.");
