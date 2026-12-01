import type { CSSProperties, RefObject } from "react";
import { imageUrl } from "@/lib/image";
import { LayeredShiba } from "./layered-shiba";
import { useHeroPointer } from "./use-hero-pointer";

/**
 * Illustrated food around the shiba; `depth` is how far each follows the
 * pointer. `mx`/`my` are the phone positions (further out, so the smaller
 * hero doesn't hide them behind the shiba).
 */
const STICKERS = [
  {
    src: "nigiri",
    x: "14%",
    y: "10%",
    mx: "5%",
    my: "6%",
    size: 170,
    depth: 26,
    rotate: -8,
  },
  {
    src: "taco",
    x: "23%",
    y: "54%",
    mx: "16%",
    my: "56%",
    size: 150,
    depth: 14,
    rotate: 6,
  },
  {
    src: "hot-roll",
    x: "68%",
    y: "8%",
    mx: "76%",
    my: "4%",
    size: 150,
    depth: 22,
    rotate: 7,
  },
  {
    src: "onigiri",
    x: "75%",
    y: "48%",
    mx: "84%",
    my: "50%",
    size: 140,
    depth: 30,
    rotate: -5,
  },
  {
    src: "tomato",
    x: "62%",
    y: "70%",
    mx: "66%",
    my: "72%",
    size: 96,
    depth: 18,
    rotate: 10,
  },
  {
    src: "onion",
    x: "12%",
    y: "34%",
    mx: "2%",
    my: "34%",
    size: 96,
    depth: 20,
    rotate: -12,
  },
];

/**
 * The pointer-driven part of the hero (food stickers and the shiba). It owns the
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
              ...({
                "--x": s.x,
                "--y": s.y,
                "--mx": s.mx,
                "--my": s.my,
              } as CSSProperties),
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
              <img src={imageUrl(`illustrations/${s.src}.webp`)} alt="" />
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
