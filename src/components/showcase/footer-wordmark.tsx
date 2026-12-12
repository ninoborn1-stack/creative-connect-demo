import { Fredoka } from "next/font/google";
import { APP_NAME } from "@/lib/brand";
import { MotionScope } from "@/components/showcase/motion-scope";

// Runde, fette Schrift nah am Logo-Schriftzug, nur für diesen Footer-Schriftzug. next/font hostet sie selbst.
const logoFont = Fredoka({ subsets: ["latin"], weight: "700", display: "swap", preload: false });

// Großer Schriftzug „Bubbelgum social“ unten im Footer, als echter Text statt Rasterbild: bleibt in jeder
// Breite scharf, nichts wird abgeschnitten. Aufbau wie im Logo: „Bubbelgum“ in Weiß, darunter rechtsbündig
// „social“ in Himmelblau. Schiebt sich beim Hineinscrollen leicht nach oben. Dekorativ, der Name steht als
// Text im Footer. Sobald der Schriftzug als SVG da ist, ersetzt das SVG diesen Text.
export function FooterWordmark() {
  return (
    <MotionScope mode="enter" className="sc-wordmark" aria-hidden data-testid="footer-wordmark">
      <span className={`sc-wordmark-text ${logoFont.className}`}>
        <span className="sc-wordmark-main">{APP_NAME}</span>
        <span className="sc-wordmark-sub">social</span>
      </span>
    </MotionScope>
  );
}
