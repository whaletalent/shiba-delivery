import type { CSSProperties } from "react";
import { useTranslation } from "react-i18next";
import { imageUrl } from "@/lib/image";
import { CityFinder } from "./city-finder";
import { LayeredShiba } from "./layered-shiba";
import { useHeroPointer } from "./use-hero-pointer";

const LETTERS = [
  { letter: "S", delay: 0 },
  { letter: "H", delay: 60 },
  { letter: "I", delay: 110 },
  { letter: "B", delay: 150 },
  { letter: "A", delay: 190 },
];

/** Food stickers around the shiba; `depth` is how far they follow the pointer. */
const STICKERS = [
  { src: "temaki", x: "6%", y: "8%", size: 150, depth: 26, rotate: -8 },
  { src: "nachosg", x: "18%", y: "58%", size: 120, depth: 14, rotate: 6 },
  { src: "sashimi", x: "76%", y: "6%", size: 140, depth: 22, rotate: 7 },
  { src: "fogazza", x: "84%", y: "52%", size: 116, depth: 30, rotate: -5 },
  { src: "quesa", x: "64%", y: "70%", size: 96, depth: 18, rotate: 10 },
];

/** Wine hero: giant SHIBA letters, stickers, the layered shiba and the finder. */
export function Hero() {
  const { t } = useTranslation();
  const { pointer, onPointerMove, onPointerLeave } = useHeroPointer();
  const { px, py } = pointer;

  return (
    <section
      className="hero"
      onPointerMove={onPointerMove}
      onPointerLeave={onPointerLeave}
    >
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
        <div className="hero__stage">
          {STICKERS.map((s, i) => {
            const delay = 500 + i * 100;
            return (
              <span
                key={s.src}
                className="sticker"
                style={{
                  left: s.x,
                  top: s.y,
                  transform: `translate(${(px * s.depth).toFixed(1)}px, ${(py * s.depth).toFixed(1)}px) rotate(${s.rotate}deg)`,
                }}
              >
                <span
                  className="sticker__in"
                  style={
                    {
                      "--s": `${s.size}px`,
                      animationDelay: `${delay}ms, ${delay + 700}ms`,
                    } as CSSProperties
                  }
                >
                  <img src={imageUrl(`products/${s.src}.webp`)} alt="" />
                </span>
              </span>
            );
          })}
          <div className="hero__mascot">
            <LayeredShiba pointer={pointer} />
          </div>
        </div>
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
