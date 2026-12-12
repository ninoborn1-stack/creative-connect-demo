import { APP_NAME } from "@/lib/brand";
import { asset } from "@/lib/asset";
import type { Locale } from "@/lib/i18n";
import { Photo } from "@/components/site/photo";
import { PhoneFrame } from "@/components/preview/phone-frame";
import { CARDS, UI } from "@/content/preview-data";

// Statischer Platzhalter in exakt der Größe der interaktiven Vorschau (kein Layout-Sprung beim Nachladen).
// Zeigt wie die Vorschau den Start-Feed: Kopf mit Logo und Feed | Match, Algorithmus-Umschalter, erster Post, Tab-Leiste.
export function PreviewPlaceholder({ lang }: { lang: Locale }) {
  const t = UI[lang];
  const card = CARDS[0];
  return (
    <div className="flex flex-col items-center gap-4" aria-hidden>
      <PhoneFrame time={t.status}>
        <div className="flex h-full flex-col">
          <div className="flex items-center justify-between gap-2 px-3 pb-2">
            <span className="flex min-w-0 items-center gap-1.5">
              {/* eslint-disable-next-line @next/next/no-img-element -- statischer Export, kleines Markenzeichen */}
              <img src={asset("/brand/b-mark-64.png")} alt="" className="h-5 w-auto shrink-0" />
              <span className="truncate text-sm font-semibold tracking-tight">{APP_NAME}</span>
            </span>
            <span className="flex rounded-full bg-muted p-0.5 text-[0.7rem]">
              <span className="rounded-full bg-[var(--sky,#55C2F7)] px-3 py-1 font-semibold text-[var(--ink)]">{t.home.feed}</span>
              <span className="px-3 py-1 text-muted-foreground">{t.home.match}</span>
            </span>
          </div>
          <div className="mx-3 mb-2 h-[1.625rem] rounded-full bg-muted" />
          <div className="mx-3 min-h-0 flex-1 overflow-hidden rounded-t-3xl border border-b-0 bg-card">
            <div className="flex items-center gap-2 px-3 py-2">
              <span className="relative size-7 overflow-hidden rounded-full"><Photo name={card.image} sizes="28px" /></span>
              <span className="text-xs font-semibold">{card.title}</span>
            </div>
            <div className="relative aspect-square overflow-hidden rounded-2xl"><Photo name={card.image} sizes="340px" /></div>
          </div>
          <div className="h-[4.25rem] shrink-0 border-t" />
        </div>
      </PhoneFrame>
      <span className="h-11" />
    </div>
  );
}
