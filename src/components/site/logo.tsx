import Link from "next/link";
import { APP_FULL } from "@/lib/brand";
import { asset } from "@/lib/asset";
import { cn } from "@/lib/utils";

// Logo-Bild (B plus Schriftzug „Bubbelgum social“) in Größen aus public/brand, erzeugt mit pnpm brand-assets.
// variant "full": B plus Schriftzug, "mark": nur das B, "wordmark": nur der Schriftzug.
const SETS = {
  full: { name: "logo-full", widths: [240, 480, 720, 1288], ratio: 1288 / 412 },
  mark: { name: "b-mark", widths: [32, 64, 128, 256, 448], ratio: 448 / 412 },
  wordmark: { name: "wordmark", widths: [400, 806], ratio: 806 / 245 },
} as const;

export function LogoImage({ variant = "full", height, sizes, className, alt = APP_FULL, priority }: {
  variant?: keyof typeof SETS; height: number; sizes?: string; className?: string; alt?: string; priority?: boolean;
}) {
  const s = SETS[variant];
  const width = Math.round(height * s.ratio);
  return (
    // eslint-disable-next-line @next/next/no-img-element -- statischer Export ohne Bildoptimierung, Größen liegen vorab bereit
    <img
      src={asset(`/brand/${s.name}-${s.widths[1]}.webp`)}
      srcSet={s.widths.map((w) => `${asset(`/brand/${s.name}-${w}.webp`)} ${w}w`).join(", ")}
      sizes={sizes ?? `${width}px`}
      width={width}
      height={height}
      alt={alt}
      decoding="async"
      fetchPriority={priority ? "high" : undefined}
      draggable={false}
      className={cn("select-none", className)}
    />
  );
}

// Logo in der Kopfzeile, verlinkt zur Startseite
export function Logo({ href, className }: { href: string; className?: string }) {
  return (
    <Link href={href} className={cn("inline-flex min-h-11 shrink-0 items-center", className)}>
      <LogoImage height={36} priority className="h-8 w-auto min-[400px]:h-9" />
    </Link>
  );
}
