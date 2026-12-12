import type { Metadata } from "next";
import { Archivo, Inter } from "next/font/google";
import { APP_FULL, LEGAL } from "@/lib/brand";
import { href } from "@/lib/i18n";
import "./globals.css";

// 404 für alle unbekannten Adressen (zweisprachig, im Plakat-Look). Wird beim statischen Export zu out/404.html.
// Bewusst ohne next/link: Die Seite liegt außerhalb von [lang] und muss mit jedem basePath funktionieren.
const inter = Inter({ variable: "--font-sans", subsets: ["latin"] });
const poster = Archivo({ variable: "--font-poster", subsets: ["latin"], axes: ["wdth"] });
const base = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

export const metadata: Metadata = { title: `404 | ${APP_FULL}`, robots: { index: false } };

export default function GlobalNotFound() {
  return (
    <html lang="de" className={`dark ${inter.variable} ${poster.variable} antialiased`}>
      <body className="site flex min-h-dvh flex-col bg-[var(--ink)] px-4 text-[var(--bone)]">
        <main className="mx-auto grid w-full max-w-5xl flex-1 content-center py-16">
          {/* eslint-disable-next-line @next/next/no-img-element -- 404 liegt außerhalb von [lang], schlichtes Bild mit basePath */}
          <img src={`${base}/brand/logo-full-480.webp`} srcSet={`${base}/brand/logo-full-240.webp 240w, ${base}/brand/logo-full-480.webp 480w, ${base}/brand/logo-full-720.webp 720w`} sizes="190px" width={190} height={61} alt={APP_FULL} className="h-[61px] w-auto" />
          <h1 className="poster mt-6 text-[clamp(6rem,30vw,22rem)] leading-[0.8]">4<span className="text-primary">0</span>4</h1>
          <p className="mt-6 text-2xl font-semibold">Seite nicht gefunden. <span lang="en" className="text-white/70">Page not found.</span></p>
          <div className="mt-10 flex flex-col gap-2 sm:flex-row">
            <a href={`${base}/de/`} className="meta inline-flex h-12 items-center justify-center rounded-full bg-primary px-6 text-primary-foreground">Zur Startseite</a>
            <a href={`${base}/en/`} lang="en" className="meta inline-flex h-12 items-center justify-center rounded-full border border-[var(--sky)] px-6 text-[var(--sky)]">Back to home</a>
          </div>
        </main>
        <footer className="mx-auto w-full max-w-5xl border-t border-white/15 py-5 text-sm text-white/80" data-testid="footer-legal">
          <ul className="flex flex-wrap items-center gap-x-6">
            <li><a href={base + href("de", "impressum")} className="inline-flex min-h-11 items-center underline-offset-4 hover:underline">Impressum</a></li>
            <li><a href={base + href("de", "datenschutz")} className="inline-flex min-h-11 items-center underline-offset-4 hover:underline">Datenschutz</a></li>
            <li lang="en"><a href={base + href("en", "impressum")} className="inline-flex min-h-11 items-center underline-offset-4 hover:underline">Imprint</a></li>
            <li lang="en"><a href={base + href("en", "datenschutz")} className="inline-flex min-h-11 items-center underline-offset-4 hover:underline">Privacy</a></li>
            <li><a href={`mailto:${LEGAL.email}`} className="inline-flex min-h-11 items-center underline-offset-4 hover:underline">Kontakt</a></li>
            <li className="meta sm:ml-auto">© {new Date().getFullYear()} {LEGAL.company}</li>
          </ul>
        </footer>
      </body>
    </html>
  );
}
