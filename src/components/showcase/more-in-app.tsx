import { AudioWaveform, BriefcaseBusiness, Clapperboard, Disc3, HandCoins, Megaphone } from "lucide-react";
import type { Dict } from "@/lib/i18n";
import { Accent } from "@/components/showcase/accent";
import { Eyebrow, Section } from "@/components/site/bits";

// „Mehr in der App“: die Bereiche, die über Entdecken und Events hinausgehen, als kurze, runde Kacheln.
// Jede Kachel: Symbol in einer glänzenden Bubble, Titel, ein Satz, kleine Marke. Bewusst kurz, keine Liste.
const ICONS = { chancen: Megaphone, foerderung: HandCoins, beruflich: BriefcaseBusiness, reels: Clapperboard, sounds: AudioWaveform, samples: Disc3 } as const;

export function MoreInApp({ t }: { t: Dict }) {
  const m = t.more;
  return (
    <Section id="mehr" labelledBy="more-title" className="border-t">
      <div className="grid gap-6 lg:grid-cols-12 lg:items-end lg:gap-10" data-reveal>
        <div className="lg:col-span-8">
          <Eyebrow>{m.eyebrow}</Eyebrow>
          <h2 id="more-title" className="poster mt-6 text-[clamp(1.8rem,9vw,2.2rem)] min-[400px]:text-[clamp(2.2rem,6.4vw,6.5rem)] lg:text-[clamp(3rem,4.6vw,5.6rem)]"><Accent text={m.title} /></h2>
        </div>
        <p className="text-base text-pretty text-muted-foreground sm:text-lg lg:col-span-4 lg:pb-2">{m.text}</p>
      </div>
      <ul className="mt-14 grid gap-3 sm:grid-cols-2 lg:grid-cols-3" data-testid="more-in-app">
        {m.items.map((item, i) => {
          const Icon = ICONS[item.key as keyof typeof ICONS];
          return (
            <li key={item.key} className="gum-card group flex gap-5 p-6 sm:p-7" data-reveal style={{ "--i": i % 3 } as React.CSSProperties}>
              <span aria-hidden className="gum-bubble grid size-14 shrink-0 place-items-center rounded-full text-[var(--ink)] transition-transform duration-500 group-hover:scale-105">
                <Icon className="size-6" />
              </span>
              <div className="min-w-0">
                <h3 className="text-xl font-semibold tracking-tight">{item.title}</h3>
                <p className="mt-1.5 text-muted-foreground">{item.text}</p>
                <p className="meta mt-4 text-[var(--sky)]">{item.tag}</p>
              </div>
            </li>
          );
        })}
      </ul>
    </Section>
  );
}
