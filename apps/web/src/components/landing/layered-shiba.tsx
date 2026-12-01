import { useTranslation } from "react-i18next";
import { imageUrl } from "@/lib/image";
import type { HeroPointer } from "./use-hero-pointer";

const f = (v: number) => v.toFixed(2);
const layer = (name: string) => imageUrl(`hero/${name}.webp`);

/**
 * The hero shiba, built from full-size 1:1 layers stacked on top of each
 * other. The pointer moves each layer at its own depth; ears, tongue and lids
 * also run idle keyframes (see landing.css).
 */
export function LayeredShiba({ pointer }: { pointer: HeroPointer }) {
  const { t } = useTranslation();
  const { px, py, moved } = pointer;
  const mask = `url(${layer("eye-mask")})`;
  const bodyMask = `url(${layer("body-mask")})`;
  // The circle drifts against the pointer and the dog with it. The dog is
  // drawn cut by the circle, so it lives inside a wrapper that moves with the
  // circle and is masked to it (head, ears and paw stay free); the dog's own
  // offset is relative to that wrapper: (16, 10) - (-30, -20) = (46, 30).
  const circleMove = `translate(${f(-px * 30)}px, ${f(-py * 20)}px)`;

  return (
    <>
      <div className="shb" role="img" aria-label={t("home.shibaAlt")}>
        <span className="shb__l shb__circle" style={{ transform: circleMove }}>
          <img src={layer("circle")} alt="" />
        </span>
        <span
          className="shb__l shb__body"
          style={{
            transform: circleMove,
            maskImage: bodyMask,
            WebkitMaskImage: bodyMask,
          }}
        >
          <span
            className="shb__l shb__dog"
            style={{
              transform: `translate(${f(px * 46)}px, ${f(py * 30)}px) rotate(${f(px * 5)}deg)`,
            }}
          >
            <span className="shb__l">
              <img src={layer("dog")} alt="" />
            </span>
            <span
              className="shb__l shb__eyes"
              style={{ maskImage: mask, WebkitMaskImage: mask }}
            >
              <img
                src={layer("irises")}
                alt=""
                style={{
                  transform: `translate(${f(px * 1.5)}%, ${f(py * 0.7)}%)`,
                }}
              />
            </span>
            <span
              className="shb__l shb__earL"
              style={{ transform: `rotate(${f(px * 18 - py * 16)}deg)` }}
            >
              <img src={layer("ear-left")} alt="" />
            </span>
            <span
              className="shb__l shb__earR"
              style={{ transform: `rotate(${f(px * 18 + py * 16)}deg)` }}
            >
              <img src={layer("ear-right")} alt="" />
            </span>
            <span
              className="shb__l shb__tongue"
              style={{ transform: `rotate(${f(-px * 18)}deg)` }}
            >
              <img src={layer("tongue")} alt="" />
            </span>
            <span className="shb__l shb__lids">
              <img src={layer("eyes-closed")} alt="" />
            </span>
          </span>
        </span>
      </div>
      <span className="shb__hint" data-hidden={moved} aria-hidden="true">
        {t("home.hint")}
      </span>
    </>
  );
}
