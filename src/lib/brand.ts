// Zentrale Marken- und Link-Daten der Marketing-Seite. Name, Farben, Store-Links, Formular-Ziele und
// Firmenangaben werden nur hier gepflegt, alle Seiten lesen von hier.
// Alles mit PLATZHALTER im Kommentar muss vor dem Livegang ersetzt werden (Liste auch im README).

// Marke: Kurzform im Fließtext nach der ersten Nennung, Vollform in Logo, Seitentiteln und Rechtstexten.
// Schreibweise genau wie im Logo-Schriftzug: Bubbelgum (mit „el“). Repo, Ordner und Pfade bleiben intern unverändert.
export const APP_NAME = "Bubbelgum";
export const APP_FULL = "Bubbelgum social";

// Farbwelt exakt aus der App (Quelle: bubblegum-app packages/ui-tokens/src/index.ts, dark.background,
// brandDark.primary, dark.hot; Stand 12.12.2026). Bei Änderungen in der App hier und in globals.css nachziehen. Die CSS-Tokens in
// src/app/globals.css nutzen dieselben Werte. Nachtblau trägt, Himmelblau zeigt Auswahl und Zustände,
// Rot nur für das Aktive und die wichtigste Aktion. Kontrast (WCAG AA): Himmelblau auf Nachtblau 8,9; Weiß auf Rot 5,2.
export const COLORS = {
  night: "#011730", // Grundfläche
  card: "#04213E", // Karten
  sky: "#55C2F7", // zweite Hauptfarbe
  red: "#D61C26", // Akzent
  redText: "#FF8A80", // Rot als kleine Schrift auf Nachtblau
  ink: "#000F26", // tiefes Blau für Bildflächen und Footer
} as const;

// Geplante Domain, noch nicht gekauft. Nirgends fest in Texte schreiben, nur von hier lesen.
export const PLANNED_DOMAIN = "bubbelgum.social";

// Öffentliche Adresse der Marketing-Seite (für canonical/hreflang/Open Graph), ohne Schrägstrich am Ende.
// Beim Build über NEXT_PUBLIC_SITE_URL gesetzt (GitHub Pages: https://ninoborn1-stack.github.io/creative-connect-demo).
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || `https://${PLANNED_DOMAIN}`).replace(/\/+$/, "");

// Externe Ziele. Leer = noch nicht verfügbar: Store-Buttons führen dann zur Warteliste („Bald verfügbar“),
// es gibt keine toten Links. Sobald eine URL eingetragen ist, zeigt die Seite den echten Link.
export const LINKS = {
  appStore: "", // PLATZHALTER, z. B. "https://apps.apple.com/app/id…"
  playStore: "", // PLATZHALTER, z. B. "https://play.google.com/store/apps/details?id=…"
  webApp: "https://bubblegum-app-mu.vercel.app", // Web-App (Beta, nur mit Einladung)
  apply: "", // Bewerbung im Web; leer = Warteliste
} as const;

// Warteliste: Formular auf /de|en/warteliste/, gesendet wird an die öffentliche Schnittstelle der App (Ablauf und
// Felder: src/components/site/waitlist-api.ts). Der Turnstile Site Key ist öffentlich, der geheime liegt nur in der App.
// Leer = Formular sichtbar, Absenden zeigt „Öffnet in Kürze“ (kein Fehler, es geht nichts raus).
export const WAITLIST_API = {
  url: "https://bubblegum-app-mu.vercel.app/api/warteliste", // leer = Absenden zeigt „Öffnet in Kürze“
  turnstileSiteKey: "0x4AAAAAAGMmv7vEnAM5ILzF", // öffentlich, dasselbe Cloudflare-Widget wie in der App
} as const;

// Grenzen der Schnittstelle. Änderungen immer zusammen mit der App.
export const WAITLIST_LIMITS = {
  name: 80, city: 80, bio: 500, roles: 4, genres: 10, link: 300,
  image: { count: 5, mb: 10 },
  audio: { count: 2, mb: 20 },
} as const;

// Backstage-Bewerbung über Brevo (Free-Plan, Double-Opt-in). Die Warteliste läuft über WAITLIST_API.
// Je Sprache eine eigene Brevo-Formular-Adresse.
// Einrichtung Schritt für Schritt: docs/brevo-setup.md. Dort aus dem Einbettungscode jedes Formulars die
// action-URL (https://….sibforms.com/serve/…) kopieren und hier eintragen.
// Leer = Formular sichtbar, Absenden zeigt „Öffnet in Kürze“ (kein Fehler).
export const BREVO = {
  backstage: {
    de: "https://84f491e4.sibforms.com/serve/MUIFAATuZ9W4vQsPMBlQkzAuzIZdVT9NgEPd7PMBWzNFWChOaYiKa9d1Wi7NGsI1XJXwGGByNx0afLlBbJaaCIAxBGvBUQTVuHHZdI8faCZtK9yvc4ZpeNAdl0I5PmVmIuXj2iroeiqZXQt9fvJ258g0IIl_MGdLGGRNEtf934Ka6WwH-zNJN4UX2r1LY2iMTBfOGHwK8GeCP28D2A==",
    en: "https://84f491e4.sibforms.com/serve/MUIFAPzra0ZQ5Dy4WcxBFRDJTKqYV15W2CSfslDRJysLwfEQO5Qr7FgXLrM4dcL5fN0Akrj1EsM7p5SK3LttAfnZe4CzRD1E4ifpvR4-3zfZrVB-CaCGVhH7gJQa_T-iZKGGjjYPA3hh6swuoTYWEjyRFWmJGlmrTRMoCU235Rp9Zmv00Y6Ut7eNB1qpN2K6nQMRS_k7ELvbsQce4g==",
  },
} as const;

// Feldnamen genau wie im Brevo-Einbettungscode: EMAIL, Kontaktattribute in Großbuchstaben,
// dazu „locale“ und das Brevo-Honeypot-Feld „email_address_check“ (muss leer bleiben).
export const BREVO_FIELDS = {
  email: "EMAIL", role: "ROLLE", city: "STADT", language: "SPRACHE", source: "QUELLE",
  name: "NAME", artistName: "KUENSTLERNAME", country: "LAND", links: "LINKS", referredBy: "EMPFOHLEN_VON", message: "NACHRICHT",
  brevoHoneypot: "email_address_check", locale: "locale",
} as const;

// Reichweitenmessung: aus. Die Seite setzt keine Cookies und lädt nichts von Dritten, deshalb kein Cookie-Banner.
// Erst wenn hier etwas eingetragen wird, braucht die Seite eine Einwilligung (Banner) und einen Datenschutz-Abschnitt.
export const ANALYTICS: null | { provider: string } = null;

// Betreiberdaten. Impressum, Datenschutz, Footer, Presse und strukturierte Daten lesen nur von hier.
// Ein Test (e2e/legal.spec.ts) und scripts/check-legal.mjs schlagen fehl, solange hier „<<“ oder „<Datum“ steht.
export const LEGAL = {
  owner: "Nino Bornhäußer", // Inhaber (Einzelunternehmen: voller Name Pflicht)
  company: "ThreeApesGroup", // Geschäftsbezeichnung
  legalForm: "Einzelunternehmen",
  street: "Am Schlachtensee 122A",
  zip: "14129",
  city: "Berlin",
  country: "Deutschland",
  email: "kontakt@threeapesgroup.com", // auf der Seite sichtbar; nino@threeapesgroup.com ist nur Absender und Brevo-Konto
  phone: "+49 163 8699289", // zweiter schneller Kontaktweg, im Impressum als tel:-Link
  vatId: null as string | null, // USt-IdNr. folgt; die Zeile im Impressum erscheint automatisch, sobald sie gesetzt ist
  supervisoryAuthority: {
    name: "Berliner Beauftragte für Datenschutz und Informationsfreiheit",
    url: "https://www.datenschutz-berlin.de",
  },
  lastUpdated: "2026-12-17", // Stand der Rechtstexte (JJJJ-MM-TT), bei jeder inhaltlichen Änderung anpassen
} as const;

export const telHref = (phone: string) => `tel:${phone.replace(/[^+\d]/g, "")}`;
