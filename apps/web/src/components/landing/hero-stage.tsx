import type { CSSProperties, RefObject } from "react";
import { imageUrl } from "@/lib/image";
import { LayeredShiba } from "./layered-shiba";
import { useHeroPointer } from "./use-hero-pointer";

/** Food stickers around the shiba; `depth` is how far they follow the pointer. */
const STICKERS = [
  { src: "temaki", x: "6%", y: "8%", size: 150, depth: 26, rotate: -8 },
  { src: "nachosg", x: "18%", y: "58%", size: 120, depth: 14, rotate: 6 },
  { src: "sashimi", x: "76%", y: "6%", size: 140, depth: 22, rotate: 7 },
  { src: "fogazza", x: "84%", y: "52%", size: 116, depth: 30, rotate: -5 },
  { src: "quesa", x: "64%", y: "70%", size: 96, depth: 18, rotate: 10 },
];

/**
 * The pointer-driven part of the hero (stickers, shiba, hint). It owns the
 * pointer state, so a pointer frame re-renders only this subtree.
 */
export function HeroStage({
  pointerArea,
}: {
  pointerArea: RefObject<HTMLElement | null>;
}) {
  const pointer = useHeroPointer(pointerArea);
  const { px, py } = pointer;

  return (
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
  );
}
