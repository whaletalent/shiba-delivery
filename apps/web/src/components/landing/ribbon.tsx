import { useTranslation } from "react-i18next";
import { TextLoop } from "./text-loop";

const PHRASES = ["ramen", "tacos", "sushi", "fogazza", "ceviche"] as const;

/**
 * Two crossing ribbons under the hero (React Bits' TextLoop, wave shape):
 * an indigo band and a red one running the other way, in the brand fonts.
 * Decorative, so hidden from readers.
 */
export function Ribbon() {
  const { t } = useTranslation();
  const words = PHRASES.map((key) => t(`home.ribbon.${key}`));
  // Each band holds about one path length of text (the loop never squeezes it).
  const text = [words[0], "シバ便", words[1]].join(" ✦ ");
  const crossText = [words[2], words[3], "シバ便", words[4]].join(" ✦ ");

  return (
    <div className="ribbon">
      <TextLoop
        text={text}
        crossText={crossText}
        shape="wave"
        curviness={26}
        speed={70}
        ribbonWidth={84}
        ribbonColor="#334C76"
        color="#FFE5DA"
        cross
        crossAngle={10}
        crossColor="#CF0414"
        crossTextColor="#FFF5F0"
        fontSize={38}
        fontWeight={400}
        fontFamily="var(--font-display)"
        letterSpacing={1}
        fit="slice"
      />
    </div>
  );
}
