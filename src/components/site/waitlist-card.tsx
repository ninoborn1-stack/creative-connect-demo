import { ArrowRight } from "lucide-react";
import { href, type Dict, type Locale } from "@/lib/i18n";
import { CtaLink } from "@/components/site/bits";

// Kurzfassung auf der Startseite: drei Schritte und ein großer Knopf zur Wartelisten-Seite mit dem Formular.
export function WaitlistCard({ lang, t }: { lang: Locale; t: Dict["waitlistPage"] }) {
  return (
    <div className="gum-card p-5 text-foreground min-[360px]:p-6 sm:p-8" data-testid="waitlist-card">
      <CtaLink href={href(lang, "warteliste")} className="h-14 w-full px-4">{t.cta} <ArrowRight className="size-4 shrink-0" aria-hidden /></CtaLink>
      <ol className="mt-8 space-y-5">
        {t.steps.map((s, i) => (
          <li key={s.title} className="grid grid-cols-[2.25rem_1fr] gap-3">
            <span aria-hidden className="poster text-3xl text-[var(--sky)]">{i + 1}</span>
            <div>
              <p className="text-lg font-semibold tracking-tight">{s.title}</p>
              <p className="mt-1 text-muted-foreground">{s.text}</p>
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}
