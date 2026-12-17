import { ArrowUpRight } from "lucide-react";
import { LINKS } from "@/lib/brand";
import type { Dict } from "@/lib/i18n";
import { CtaLink } from "@/components/site/bits";

// Es gibt nur noch eine Warteliste: die in der App (LINKS.waitlist). Diese Karte erklärt die drei Schritte und
// führt mit einem großen Knopf dorthin. Kein Formular, kein automatischer Sprung.
export function WaitlistCard({ t }: { t: Dict["waitlistPage"] }) {
  return (
    <div className="gum-card p-5 min-[360px]:p-6 text-foreground sm:p-8" data-testid="waitlist-card">
      <CtaLink href={LINKS.waitlist} className="h-auto min-h-14 w-full px-4 py-3 text-center whitespace-normal">{t.cta} <ArrowUpRight className="size-4 shrink-0" aria-hidden /></CtaLink>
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
      <p className="mt-6 border-t pt-5 text-base text-muted-foreground sm:text-sm">
        {t.note} <a href={LINKS.appPrivacy} className="underline underline-offset-4 hover:text-foreground">{t.notePrivacy}</a>
      </p>
    </div>
  );
}
