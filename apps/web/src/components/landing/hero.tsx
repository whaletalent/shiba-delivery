import { useRef } from "react";
import { useTranslation } from "react-i18next";
import { CityFinder } from "./city-finder";
import { HeroStage } from "./hero-stage";

const LETTERS = [
  { letter: "S", delay: 0 },
  { letter: "H", delay: 60 },
  { letter: "I", delay: 110 },
  { letter: "B", delay: 150 },
  { letter: "A", delay: 190 },
];

/** Wine hero: giant SHIBA letters, stickers, the layered shiba and the finder. */
export function Hero() {
  const { t } = useTranslation();
  // The whole hero is the pointer area; only HeroStage reacts to it.
  const section = useRef<HTMLElement>(null);

  return (
    <section ref={section} className="hero">
      <span className="hero__rail hero__rail--l" aria-hidden="true">
        シバ デリバリー ・ アジアの味
      </span>
      <span className="hero__rail hero__rail--r" aria-hidden="true">
        {t("home.rail")}
      </span>
      <div className="wrap">
        <p className="hero__word" aria-hidden="true">
          {LETTERS.map(({ letter, delay }) => (
            <span key={letter} style={{ animationDelay: `${delay}ms` }}>
              {letter}
            </span>
          ))}
        </p>
        <HeroStage pointerArea={section} />
        <div className="hero__foot">
          <div>
            <h1>{t("home.title")}</h1>
            <p className="hero__lead">{t("home.lead")}</p>
          </div>
          <CityFinder />
        </div>
      </div>
    </section>
  );
}
