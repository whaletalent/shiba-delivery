import { useEffect, useState, type RefObject } from "react";

/** Pointer position over the hero, each axis in -0.5…0.5 (0 is the centre). */
export type HeroPointer = { px: number; py: number; moved: boolean };

export const CENTRE: HeroPointer = { px: 0, py: 0, moved: false };

/** Touch screens and reduced motion get the idle animations only. */
function canTrack(e: PointerEvent): boolean {
  if (e.pointerType === "touch") return false;
  return !window.matchMedia(
    "(pointer: coarse), (prefers-reduced-motion: reduce)",
  ).matches;
}

/**
 * Tracks the pointer over `target` for the hero parallax. Listeners are
 * attached to the element directly, so only the component using this hook
 * re-renders; moves are kept aside and committed at most once per animation
 * frame.
 */
export function useHeroPointer(target: RefObject<HTMLElement | null>) {
  const [pointer, setPointer] = useState<HeroPointer>(CENTRE);

  useEffect(() => {
    const el = target.current;
    if (!el) return;
    let next = CENTRE;
    let frame: number | null = null;

    const commit = (value: HeroPointer) => {
      next = value;
      if (frame !== null) return;
      frame = requestAnimationFrame(() => {
        frame = null;
        setPointer(next);
      });
    };
    const onMove = (e: PointerEvent) => {
      if (!canTrack(e)) return;
      const r = el.getBoundingClientRect();
      if (r.width === 0 || r.height === 0) return;
      commit({
        px: (e.clientX - r.left) / r.width - 0.5,
        py: (e.clientY - r.top) / r.height - 0.5,
        moved: true,
      });
    };
    const onLeave = () => {
      if (next.px === 0 && next.py === 0) return;
      commit({ px: 0, py: 0, moved: next.moved });
    };

    el.addEventListener("pointermove", onMove);
    el.addEventListener("pointerleave", onLeave);
    return () => {
      el.removeEventListener("pointermove", onMove);
      el.removeEventListener("pointerleave", onLeave);
      if (frame !== null) cancelAnimationFrame(frame);
    };
  }, [target]);

  return pointer;
}
