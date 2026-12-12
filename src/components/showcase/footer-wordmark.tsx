import { LogoImage } from "@/components/site/logo";
import { MotionScope } from "@/components/showcase/motion-scope";

// Großer Schriftzug „Bubbelgum social“ unten im Footer, am unteren Rand angeschnitten. Schiebt sich beim
// Hineinscrollen leicht nach oben. Dekorativ, der Name steht als Text im Footer.
export function FooterWordmark() {
  return (
    <MotionScope mode="enter" className="sc-wordmark" aria-hidden data-testid="footer-wordmark">
      <LogoImage variant="wordmark" height={245} alt="" sizes="88vw" className="sc-wordmark-img" />
    </MotionScope>
  );
}
