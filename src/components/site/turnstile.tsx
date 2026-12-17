"use client";

import { useEffect, useRef } from "react";

// Cloudflare Turnstile. Wird erst eingebunden, wenn jemand das Formular benutzt: Beim bloßen Aufruf der Seite
// besteht keine Verbindung zu Cloudflare (so steht es auch im Datenschutz, geprüft in e2e/waitlist.spec.ts).
type Api = { render: (el: HTMLElement, o: Record<string, unknown>) => string; remove: (id: string) => void };
declare global { interface Window { turnstile?: Api } }

const SRC = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
let loading: Promise<void> | null = null;
function load() {
  loading ??= new Promise<void>((resolve, reject) => {
    const s = document.createElement("script");
    s.src = SRC; s.async = true;
    s.onload = () => resolve();
    s.onerror = () => { loading = null; s.remove(); reject(new Error("turnstile")); };
    document.head.append(s);
  });
  return loading;
}

// Neues Widget nach jedem Versuch über `key` am Aufrufer, ein Token gilt nur einmal.
export function Turnstile({ siteKey, lang, onToken }: { siteKey: string; lang: string; onToken: (token: string) => void }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let id: string | undefined, gone = false;
    load().then(() => {
      const el = ref.current;
      if (gone || !el || !window.turnstile) return;
      id = window.turnstile.render(el, {
        sitekey: siteKey, theme: "dark", language: lang,
        size: el.clientWidth < 300 ? "compact" : "flexible", // „flexible“ braucht mindestens 300 px
        "response-field": false,
        callback: onToken, "expired-callback": () => onToken(""), "error-callback": () => onToken(""),
      });
    }).catch(() => onToken(""));
    return () => { gone = true; if (id) window.turnstile?.remove(id); };
  }, [siteKey, lang, onToken]);
  return <div ref={ref} data-testid="turnstile" />;
}
