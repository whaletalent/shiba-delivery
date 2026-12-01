import { Fragment } from "react";
import { useTranslation } from "react-i18next";

const PHRASES = ["ramen", "tacos", "sushi", "fogazza", "ceviche"] as const;

/** Tilted indigo marquee under the hero; decorative, so hidden from readers. */
export function Ribbon() {
  const { t } = useTranslation();
  const run = (
    <span>
      {PHRASES.map((key, i) => (
        <Fragment key={key}>
          {t(`home.ribbon.${key}`)} <i className="star">✦</i>
          {i === 2 && (
            <>
              シバ便 <i className="star">✦</i>
            </>
          )}
        </Fragment>
      ))}
    </span>
  );
  return (
    <div className="ribbon" aria-hidden="true">
      {/* Two identical runs: the track slides by half its width and loops. */}
      <div className="ribbon__track">
        {run}
        {run}
      </div>
    </div>
  );
}
