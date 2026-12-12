"use client";

import Link from "next/link";
import { Check } from "lucide-react";
import { href, type Dict, type Locale } from "@/lib/i18n";
import { useSearchParam } from "@/components/site/brevo";
import { Rich } from "@/components/site/rich";
import { LogoImage } from "@/components/site/logo";

// Danke-Seite nach dem Klick in der Brevo-Bestätigungsmail. Mit ?backstage=1 der Text für Backstage-Bewerbungen.
export function ConfirmContent({ lang, t }: { lang: Locale; t: Dict["confirmPage"] }) {
  const backstage = useSearchParam("backstage") === "1";
  return (
    <section aria-labelledby="ok-title" className="gutter grid min-h-[70svh] content-center bg-[var(--ink)] py-24 text-[var(--bone)]">
      <LogoImage variant="mark" height={72} alt="" className="mb-8 h-16 w-auto sm:h-[4.5rem]" />
      <p className="meta flex items-center gap-3 text-[var(--sky)]"><Check className="size-4" aria-hidden />{t.eyebrow}</p>
      <h1 id="ok-title" className="poster mt-6 text-[clamp(2.6rem,9vw,8rem)]">{backstage ? t.backstageTitle : t.title}</h1>
      <p className="mt-6 max-w-[60ch] text-lg text-white/80" data-testid="confirm-text">{backstage ? t.backstageText : t.text}</p>
      <p className="mt-4 max-w-[60ch] text-sm text-white/65 [&_a]:text-white/85"><Rich text={t.unsubscribe} /></p>
      <Link href={href(lang)} className="bubble meta mt-10 inline-flex h-12 w-fit items-center rounded-full bg-primary px-6 whitespace-nowrap text-primary-foreground">{t.back}</Link>
    </section>
  );
}
