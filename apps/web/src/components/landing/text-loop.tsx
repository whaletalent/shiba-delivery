import {
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
} from "react";
import "./text-loop.css";

/*
 * Text flowing along a curved ribbon, ported from React Bits' <TextLoop />
 * (JS + CSS variant) to TypeScript. The original drives its clock with
 * gsap's ticker and eases the hover pause with a gsap tween; here a plain
 * requestAnimationFrame loop does both, so the app takes no new dependency.
 * Drag and scroll-boost were left out (not used on this page).
 */

const VIEW_W = 1200;
const VIEW_H = 520;
const CX = VIEW_W / 2;
const CY = VIEW_H / 2;
const EDGE_PAD = 6;
const FADE_STEPS = 8;

type Shape = "wave" | "circle" | "infinity" | "arch" | "line";

const smootherstep = (t: number) => t * t * t * (t * (t * 6 - 15) + 10);
const wrap = (v: number, length: number) => ((v % length) + length) % length;

function circleRadius(curviness: number, ribbonWidth: number) {
  return Math.min(
    90 + Math.max(0, curviness) * 0.95,
    Math.max(20, CY - Math.max(0, ribbonWidth) / 2 - EDGE_PAD),
  );
}

function buildPath(
  shape: Shape,
  curviness: number,
  ribbonWidth: number,
  mirrored = false,
) {
  const c = Math.max(0, curviness);
  const room = Math.max(20, CY - Math.max(0, ribbonWidth) / 2 - EDGE_PAD);
  const flip = mirrored ? -1 : 1;
  switch (shape) {
    case "circle": {
      const r = circleRadius(curviness, ribbonWidth);
      if (mirrored) {
        const rx = r * 1.22;
        const ry = r * 0.42;
        return `M ${CX - rx} ${CY} A ${rx} ${ry} 0 1 1 ${CX + rx} ${CY} A ${rx} ${ry} 0 1 1 ${CX - rx} ${CY} Z`;
      }
      return `M ${CX - r} ${CY} A ${r} ${r} 0 1 1 ${CX + r} ${CY} A ${r} ${r} 0 1 1 ${CX - r} ${CY} Z`;
    }
    case "infinity": {
      const r = 150 + c * 1.4;
      const h = Math.min(60 + c * 0.95, room);
      return [
        `M ${CX} ${CY}`,
        `C ${CX + r * 0.55} ${CY - h} ${CX + r} ${CY - h} ${CX + r} ${CY}`,
        `C ${CX + r} ${CY + h} ${CX + r * 0.55} ${CY + h} ${CX} ${CY}`,
        `C ${CX - r * 0.55} ${CY - h} ${CX - r} ${CY - h} ${CX - r} ${CY}`,
        `C ${CX - r} ${CY + h} ${CX - r * 0.55} ${CY + h} ${CX} ${CY}`,
        "Z",
      ].join(" ");
    }
    case "arch": {
      const rise = Math.min(120 + c * 1.1, room * 2) * flip;
      return `M 120 ${CY + rise / 2} Q ${CX} ${CY - rise * 1.5} ${VIEW_W - 120} ${CY + rise / 2}`;
    }
    case "line":
      return `M -320 ${CY} L ${VIEW_W + 320} ${CY}`;
    case "wave":
    default: {
      const a = Math.min(c * 2.2, room * 2) * flip;
      return `M -320 ${CY} Q -160 ${CY - a} 0 ${CY} T 320 ${CY} T 640 ${CY} T 960 ${CY} T 1280 ${CY} T ${VIEW_W + 320} ${CY}`;
    }
  }
}

function buildFade(edgeFade: number) {
  const width = Math.min(1, Math.max(0, edgeFade)) * 0.3;
  if (width <= 0) return [];
  const stops: { offset: number; opacity: number }[] = [];
  for (let i = 0; i <= FADE_STEPS; i++) {
    const t = i / FADE_STEPS;
    stops.push({ offset: t * width, opacity: smootherstep(t) });
  }
  for (let i = FADE_STEPS; i >= 0; i--) {
    const t = i / FADE_STEPS;
    stops.push({ offset: 1 - t * width, opacity: smootherstep(t) });
  }
  return stops;
}

export type TextLoopProps = {
  text: string;
  /** Phrase for the crossing band; defaults to `text`. */
  crossText?: string;
  /** Accessible name for the decorative loop; omit to hide it from readers. */
  label?: string;
  shape?: Shape;
  path?: string;
  speed?: number;
  direction?: "forward" | "reverse";
  separator?: string;
  curviness?: number;
  tilt?: number;
  fontSize?: number;
  fontWeight?: number;
  fontFamily?: string;
  letterSpacing?: number;
  uppercase?: boolean;
  color?: string;
  ribbon?: boolean;
  ribbonColor?: string;
  ribbonWidth?: number;
  edgeFade?: number;
  pauseOnHover?: boolean;
  cross?: boolean;
  crossColor?: string;
  crossTextColor?: string;
  crossAngle?: number;
  /** "slice" fills the width and crops the empty top and bottom of the 1200×520 box. */
  fit?: "meet" | "slice";
  className?: string;
  style?: CSSProperties;
};

export function TextLoop({
  text,
  crossText: crossPhrase,
  label,
  shape = "wave",
  path,
  speed = 90,
  direction = "forward",
  separator = "✦",
  curviness = 90,
  tilt = 0,
  fontSize = 46,
  fontWeight = 800,
  fontFamily,
  letterSpacing = 2,
  uppercase = true,
  color = "#ffffff",
  ribbon = true,
  ribbonColor = "#5227FF",
  ribbonWidth = 86,
  edgeFade = 0,
  pauseOnHover = true,
  cross = false,
  crossColor,
  crossTextColor,
  crossAngle = 16,
  fit = "meet",
  className = "",
  style,
}: TextLoopProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const pathRef = useRef<SVGPathElement>(null);
  const crossPathRef = useRef<SVGPathElement>(null);
  const measureRef = useRef<SVGTextElement>(null);
  const crossMeasureRef = useRef<SVGTextElement>(null);
  const headRef = useRef<SVGTextPathElement>(null);
  const tailRef = useRef<SVGTextPathElement>(null);
  const crossHeadRef = useRef<SVGTextPathElement>(null);
  const crossTailRef = useRef<SVGTextPathElement>(null);
  const progressRef = useRef(0);
  const [metrics, setMetrics] = useState({
    length: 0,
    reps: 1,
    crossLength: 0,
    crossReps: 1,
  });

  const base = `text-loop-${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const ids = {
    path: base,
    cross: `${base}-cross`,
    fade: `${base}-fade`,
    mask: `${base}-mask`,
    shadow: `${base}-shadow`,
    under: `${base}-under`,
  };

  const d = useMemo(
    () => path ?? buildPath(shape, curviness, ribbonWidth),
    [path, shape, curviness, ribbonWidth],
  );
  const crossD = useMemo(() => {
    if (!cross) return "";
    if (path) return path;
    return buildPath(
      shape,
      curviness,
      ribbonWidth,
      shape === "wave" || shape === "arch" || shape === "circle",
    );
  }, [cross, path, shape, curviness, ribbonWidth]);
  const fade = useMemo(() => buildFade(edgeFade), [edgeFade]);

  const half = cross ? crossAngle / 2 : 0;
  const mainAngle = tilt + half;
  const crossAngleDeg = tilt - half;
  const mainTransform = mainAngle
    ? `rotate(${mainAngle} ${CX} ${CY})`
    : undefined;
  const crossTransform = crossAngleDeg
    ? `rotate(${crossAngleDeg} ${CX} ${CY})`
    : undefined;
  const crossTape = crossColor ?? ribbonColor;
  const crossInk = crossTextColor ?? color;

  const unitFor = (phrase: string) => {
    const shown = uppercase ? phrase.toUpperCase() : phrase;
    const gap = separator ? `\u00A0${separator}\u00A0` : "\u00A0\u00A0\u00A0";
    return `${shown}${gap}`;
  };
  const unit = useMemo(
    () => unitFor(text),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [text, separator, uppercase],
  );
  const crossUnit = useMemo(
    () => unitFor(crossPhrase ?? text),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [crossPhrase, text, separator, uppercase],
  );

  const textStyle = useMemo<CSSProperties>(
    () => ({
      fontSize: `${fontSize}px`,
      fontWeight,
      fontFamily,
      letterSpacing: `${letterSpacing}px`,
    }),
    [fontSize, fontWeight, fontFamily, letterSpacing],
  );

  // Measure the path and one repetition, so the text fills the path exactly.
  useLayoutEffect(() => {
    const pathEl = pathRef.current;
    const measureEl = measureRef.current;
    if (!pathEl || !measureEl) return;
    let cancelled = false;
    const measure = () => {
      if (cancelled) return;
      let sizes: {
        length: number;
        unitWidth: number;
        crossUnitWidth: number;
        crossLength: number;
      };
      try {
        sizes = {
          length: pathEl.getTotalLength(),
          unitWidth: measureEl.getComputedTextLength(),
          crossUnitWidth: crossMeasureRef.current?.getComputedTextLength() ?? 0,
          crossLength: crossPathRef.current?.getTotalLength() ?? 0,
        };
      } catch {
        return; // jsdom and hidden trees can't measure
      }
      const { length, unitWidth, crossUnitWidth, crossLength } = sizes;
      if (!length) return;
      const repsFor = (total: number, width: number) =>
        width > 0 ? Math.max(1, Math.round(total / width)) : 1;
      const next = {
        length,
        reps: repsFor(length, unitWidth),
        crossLength,
        crossReps: repsFor(crossLength, crossUnitWidth || unitWidth),
      };
      setMetrics((prev) =>
        prev.length === next.length &&
        prev.reps === next.reps &&
        prev.crossLength === next.crossLength &&
        prev.crossReps === next.crossReps
          ? prev
          : next,
      );
    };
    measure();
    void document.fonts?.ready.then(measure).catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [d, crossD, unit, crossUnit, textStyle]);

  // Move the text along the path; pause (eased) on hover, only while visible.
  useLayoutEffect(() => {
    const { length, crossLength } = metrics;
    const head = headRef.current;
    const tail = tailRef.current;
    const root = rootRef.current;
    if (!head || !tail || !root || !length) return;
    const crossHead = crossHeadRef.current;
    const crossTail = crossTailRef.current;
    const crossPaths =
      cross && crossHead && crossTail && crossLength > 0
        ? [crossHead, crossTail]
        : null;

    let travel = progressRef.current * length;
    const apply = () => {
      const offset = wrap(travel, length);
      progressRef.current = offset / length;
      head.setAttribute("startOffset", String(offset));
      tail.setAttribute("startOffset", String(offset - length));
      if (crossPaths) {
        const crossOffset = wrap(-travel, crossLength);
        crossPaths[0].setAttribute("startOffset", String(crossOffset));
        crossPaths[1].setAttribute(
          "startOffset",
          String(crossOffset - crossLength),
        );
      }
    };
    apply();

    const reduced =
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
    if (reduced) return;
    const velocity = Math.max(0, speed) * (direction === "reverse" ? -1 : 1);
    let hoverScale = 1;
    let hoverTarget = 1;
    let frame: number | null = null;
    let last = 0;

    const tick = (now: number) => {
      const dt = last ? Math.min(0.05, (now - last) / 1000) : 0;
      last = now;
      // ease towards the hover target (≈0.6 s to stop, ≈0.9 s to resume)
      const tau = hoverTarget < hoverScale ? 0.2 : 0.3;
      hoverScale += (hoverTarget - hoverScale) * (1 - Math.exp(-dt / tau));
      travel += velocity * hoverScale * dt;
      apply();
      frame = requestAnimationFrame(tick);
    };
    const start = () => {
      if (frame !== null) return;
      last = 0;
      frame = requestAnimationFrame(tick);
    };
    const stop = () => {
      if (frame !== null) cancelAnimationFrame(frame);
      frame = null;
    };
    const onEnter = (e: PointerEvent) => {
      if (e.pointerType !== "touch") hoverTarget = 0;
    };
    const onLeave = () => {
      hoverTarget = 1;
    };
    if (pauseOnHover) {
      root.addEventListener("pointerenter", onEnter);
      root.addEventListener("pointerleave", onLeave);
    }
    const observer =
      typeof IntersectionObserver !== "undefined"
        ? new IntersectionObserver(([entry]) =>
            entry?.isIntersecting ? start() : stop(),
          )
        : null;
    if (observer) observer.observe(root);
    else start();

    return () => {
      observer?.disconnect();
      stop();
      root.removeEventListener("pointerenter", onEnter);
      root.removeEventListener("pointerleave", onLeave);
    };
  }, [metrics, speed, direction, pauseOnHover, cross]);

  const loopText = unit.repeat(metrics.reps);
  const crossText = crossUnit.repeat(metrics.crossReps);
  const mainFit = metrics.length || undefined;
  const crossFit = metrics.crossLength || undefined;
  const band = (stroke: string, width: number) => ({
    fill: "none",
    stroke,
    strokeWidth: width,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
  });

  return (
    <div
      ref={rootRef}
      className={`text-loop ${className}`.trim()}
      style={style}
      aria-hidden={label ? undefined : true}
    >
      <svg
        className="text-loop-svg"
        viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
        preserveAspectRatio={`xMidYMid ${fit}`}
        role={label ? "img" : undefined}
        aria-label={label}
      >
        <defs>
          {fade.length > 0 && (
            <>
              <linearGradient id={ids.fade} x1="0" y1="0" x2="1" y2="0">
                {fade.map((stop, i) => (
                  <stop
                    key={i}
                    offset={stop.offset}
                    stopColor="#ffffff"
                    stopOpacity={stop.opacity}
                  />
                ))}
              </linearGradient>
              <mask
                id={ids.mask}
                maskUnits="userSpaceOnUse"
                x="0"
                y="0"
                width={VIEW_W}
                height={VIEW_H}
              >
                <rect
                  width={VIEW_W}
                  height={VIEW_H}
                  fill={`url(#${ids.fade})`}
                />
              </mask>
            </>
          )}
          {cross && ribbon && (
            <>
              <filter
                id={ids.shadow}
                filterUnits="userSpaceOnUse"
                x={-VIEW_W}
                y={-VIEW_H}
                width={VIEW_W * 3}
                height={VIEW_H * 3}
              >
                <feGaussianBlur
                  stdDeviation={Math.max(4, ribbonWidth * 0.11)}
                />
              </filter>
              <mask
                id={ids.under}
                maskUnits="userSpaceOnUse"
                x={-VIEW_W}
                y={-VIEW_H}
                width={VIEW_W * 3}
                height={VIEW_H * 3}
              >
                <g transform={crossTransform}>
                  <path d={crossD} {...band("#ffffff", ribbonWidth)} />
                </g>
              </mask>
            </>
          )}
        </defs>

        <text
          ref={measureRef}
          className="text-loop-measure"
          style={textStyle}
          aria-hidden="true"
        >
          {unit}
        </text>
        {cross && (
          <text
            ref={crossMeasureRef}
            className="text-loop-measure"
            style={textStyle}
            aria-hidden="true"
          >
            {crossUnit}
          </text>
        )}

        <g mask={fade.length > 0 ? `url(#${ids.mask})` : undefined}>
          {cross && (
            <g transform={crossTransform}>
              <path
                ref={crossPathRef}
                id={ids.cross}
                d={crossD}
                {...band(ribbon ? crossTape : "none", ribbon ? ribbonWidth : 0)}
              />
              {[crossHeadRef, crossTailRef].map((ref, i) => (
                <text
                  key={i}
                  className="text-loop-text"
                  style={textStyle}
                  fill={crossInk}
                  dominantBaseline="central"
                  textLength={crossFit}
                  lengthAdjust="spacing"
                >
                  <textPath ref={ref} href={`#${ids.cross}`} startOffset={0}>
                    {crossText}
                  </textPath>
                </text>
              ))}
            </g>
          )}

          {cross && ribbon && (
            <g mask={`url(#${ids.under})`}>
              <g
                filter={`url(#${ids.shadow})`}
                transform={`translate(0 ${Math.max(4, ribbonWidth * 0.08)})`}
              >
                <g transform={mainTransform}>
                  <path
                    d={d}
                    {...band("#000000", ribbonWidth)}
                    strokeOpacity={0.42}
                  />
                </g>
              </g>
            </g>
          )}

          <g transform={mainTransform}>
            <path
              ref={pathRef}
              id={ids.path}
              d={d}
              {...band(ribbon ? ribbonColor : "none", ribbon ? ribbonWidth : 0)}
            />
            {[headRef, tailRef].map((ref, i) => (
              <text
                key={i}
                className="text-loop-text"
                style={textStyle}
                fill={color}
                dominantBaseline="central"
                textLength={mainFit}
                lengthAdjust="spacing"
              >
                <textPath ref={ref} href={`#${ids.path}`} startOffset={0}>
                  {loopText}
                </textPath>
              </text>
            ))}
          </g>
        </g>
      </svg>
    </div>
  );
}
