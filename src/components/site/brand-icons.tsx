import { cn } from "@/lib/utils";

// Eigene Symbole wie in der App (bubblegum-app, packages/ui-tokens/src/icons.ts): Raster 24, Strich 1,75,
// runde Enden, alles aus Kreisen und Bögen. Bubble = Like, Pin = Merken, Collab = Zusammenarbeiten.
type Part = { circle: [number, number, number]; dash?: string } | { path: string; dash?: string };
const ICONS = {
  bubble: [{ circle: [12, 11, 8] }, { path: "M8.5 18.2 7 21.5l3.6-1.6" }, { path: "M8.6 8.2a4.2 4.2 0 0 1 2.6-1.7" }],
  comment: [{ path: "M4 11.5C4 7.4 7.6 4.5 12 4.5s8 2.9 8 7-3.6 7-8 7c-1 0-2-.1-2.9-.4L5 20l1-3.6c-1.3-1.3-2-3-2-4.9Z" }],
  share: [{ path: "M20 12a8 8 0 1 1-4-6.9" }, { path: "M13.5 10.5 20.5 3.5M15.5 3.5h5v5" }],
  pin: [{ circle: [12, 9.5, 5.5] }, { path: "M12 15v6.5" }, { path: "M10 9a2 2 0 0 1 2-2" }],
  messages: [{ circle: [9.5, 10, 6] }, { path: "M15.2 8.2a5.5 5.5 0 0 1 3.3 8.6l.9 3-3.1-.9a5.5 5.5 0 0 1-6.6-1.5" }],
  bell: [{ circle: [12, 12, 4.5] }, { path: "M5.6 6.4a8.5 8.5 0 0 0 0 11.2M18.4 6.4a8.5 8.5 0 0 1 0 11.2" }],
  collab: [{ circle: [8, 12, 5] }, { circle: [16, 12, 5] }, { path: "M8 12h8", dash: "1.4 2" }],
} satisfies Record<string, Part[]>;
export type BrandIconName = keyof typeof ICONS;

// filled: Körper und Knoten gefüllt (gegebene Bubble, gemerkter Pin); der Glanzbogen bleibt hell
export function BrandIcon({ name, filled, className }: { name: BrandIconName; filled?: boolean; className?: string }) {
  const parts: Part[] = ICONS[name];
  const fillable = name === "bubble" ? [0, 1] : name === "pin" ? [0] : [];
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round" aria-hidden className={cn("size-5 shrink-0", className)}>
      {parts.map((p, i) => {
        const fill = filled && fillable.includes(i) ? "currentColor" : "none";
        const shine = filled && fillable.length && !fillable.includes(i) ? { stroke: "#fff" } : {};
        return "circle" in p
          ? <circle key={i} cx={p.circle[0]} cy={p.circle[1]} r={p.circle[2]} fill={fill} strokeDasharray={p.dash} {...shine} />
          : <path key={i} d={p.path} fill={fill} strokeDasharray={p.dash} {...shine} />;
      })}
    </svg>
  );
}
