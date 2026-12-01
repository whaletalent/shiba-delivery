import { useEffect, useRef, useState, type PointerEvent } from "react";

/** Pointer position over the hero, each axis in -0.5…0.5 (0 is the centre). */
export type HeroPointer = { px: number; py: number; moved: boolean };

const CENTRE: HeroPointer = { px: 0, py: 0, moved: false };

/** Touch screens and reduced motion get the idle animations only. */
function canTrack(e: PointerEvent<HTMLElement>): boolean {
  if (e.pointerType === "touch") return false;
  return !window.matchMedia(
    "(pointer: coarse), (prefers-reduced-motion: reduce)",
  ).matches;
}

/**
 * Tracks the pointer over an element for the hero parallax. Moves are kept in
 * a ref and committed at most once per animation frame, so the hero re-renders
 * once per frame instead of once per pointer event.
 */
export function useHeroPointer() {
  const [pointer, setPointer] = useState<HeroPointer>(CENTRE);
  const next = useRef<HeroPointer>(CENTRE);
  const frame = useRef<number | null>(null);

  useEffect(
    () => () => {
      if (frame.current !== null) cancelAnimationFrame(frame.current);
    },
    [],
  );

  const commit = (value: HeroPointer) => {
    next.current = value;
    if (frame.current !== null) return;
    frame.current = requestAnimationFrame(() => {
      frame.current = null;
      setPointer(next.current);
    });
  };

  const onPointerMove = (e: PointerEvent<HTMLElement>) => {
    if (!canTrack(e)) return;
    const r = e.currentTarget.getBoundingClientRect();
    if (r.width === 0 || r.height === 0) return;
    commit({
      px: (e.clientX - r.left) / r.width - 0.5,
      py: (e.clientY - r.top) / r.height - 0.5,
      moved: true,
    });
  };

  const onPointerLeave = () => {
    if (next.current.px === 0 && next.current.py === 0) return;
    commit({ px: 0, py: 0, moved: next.current.moved });
  };

  return { pointer, onPointerMove, onPointerLeave };
}
