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
  const { px, py } = pointer;
  const mask = `url(${layer("eye-mask")})`;
  return (
    <div className="shb" role="img" aria-label={t("home.shibaAlt")}>
      {/* The circle and the dog stay still; only the ears, tongue and eyes
          follow the pointer. */}
      <span className="shb__l shb__circle">
        <img src={layer("circle")} alt="" />
      </span>
      <span className="shb__l shb__dog">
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
          style={{ transform: `rotate(${f(px * 8 - py * 7)}deg)` }}
        >
          <img src={layer("ear-left")} alt="" />
        </span>
        <span
          className="shb__l shb__earR"
          style={{ transform: `rotate(${f(px * 8 + py * 7)}deg)` }}
        >
          <img src={layer("ear-right")} alt="" />
        </span>
        <span
          className="shb__l shb__tongue"
          style={{ transform: `rotate(${f(-px * 12)}deg)` }}
        >
          <img src={layer("tongue")} alt="" />
        </span>
        <span className="shb__l shb__lids">
          <img src={layer("eyes-closed")} alt="" />
        </span>
      </span>
    </div>
  );
}
