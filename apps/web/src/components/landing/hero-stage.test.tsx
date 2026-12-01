import { useRef } from "react";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { HeroStage } from "./hero-stage";

let frames: Map<number, FrameRequestCallback>;
let nextId: number;
let media: { coarse: boolean; reduce: boolean };

/** Runs the animation frames queued so far (the hook commits in one). */
function flushFrames() {
  const queued = [...frames.values()];
  frames.clear();
  act(() => queued.forEach((cb) => cb(0)));
}

function Harness() {
  const area = useRef<HTMLElement>(null);
  return (
    <section ref={area} data-testid="area">
      <HeroStage pointerArea={area} />
    </section>
  );
}

function renderStage() {
  const view = render(<Harness />);
  const area = screen.getByTestId("area");
  area.getBoundingClientRect = () =>
    ({ left: 0, top: 0, width: 200, height: 100 }) as DOMRect;
  const shiba = screen.getByRole("img", { name: /shiba inu/ });
  const layer = (n: number) =>
    shiba.querySelectorAll<HTMLElement>(":scope > .shb__l, .shb__dog")[n];
  return {
    ...view,
    area,
    circle: () => layer(0).style.transform,
    dog: () => layer(1).style.transform,
    hint: () =>
      view.container.querySelector(".shb__hint")?.getAttribute("data-hidden"),
  };
}

const move = (el: HTMLElement, pointerType = "mouse") =>
  // 150/200 - 0.5 = 0.25 and 75/100 - 0.5 = 0.25
  fireEvent.pointerMove(el, { clientX: 150, clientY: 75, pointerType });

beforeEach(() => {
  frames = new Map();
  nextId = 1;
  media = { coarse: false, reduce: false };
  vi.spyOn(window, "requestAnimationFrame").mockImplementation((cb) => {
    const id = nextId++;
    frames.set(id, cb);
    return id;
  });
  vi.spyOn(window, "cancelAnimationFrame").mockImplementation((id) => {
    frames.delete(id);
  });
  vi.spyOn(window, "matchMedia").mockImplementation(
    (query: string) =>
      ({
        matches:
          (media.coarse && query.includes("pointer: coarse")) ||
          (media.reduce && query.includes("prefers-reduced-motion")),
      }) as MediaQueryList,
  );
});

afterEach(() => vi.restoreAllMocks());

describe("HeroStage pointer tracking", () => {
  it("starts centred with the hint visible", () => {
    const s = renderStage();
    expect(s.circle()).toBe("translate(0px)");
    expect(s.hint()).toBe("false");
  });

  it("moves the layers once per frame and hides the hint", () => {
    const s = renderStage();
    move(s.area);
    move(s.area);
    expect(frames.size).toBe(1);
    expect(s.circle()).toBe("translate(0px)");

    flushFrames();
    expect(s.circle()).toBe("translate(-7.5px, -5px)");
    expect(s.dog()).toBe("translate(4px, 2.5px) rotate(1.25deg)");
    expect(s.hint()).toBe("true");
  });

  it("goes back to the centre on pointer leave, keeping the hint hidden", () => {
    const s = renderStage();
    move(s.area);
    flushFrames();
    fireEvent.pointerLeave(s.area);
    flushFrames();
    expect(s.circle()).toBe("translate(0px)");
    expect(s.hint()).toBe("true");
  });

  it("ignores touch and coarse pointers", () => {
    const s = renderStage();
    move(s.area, "touch");
    media.coarse = true;
    move(s.area);
    expect(frames.size).toBe(0);
    expect(s.hint()).toBe("false");
  });

  it("ignores the pointer under reduced motion", () => {
    media.reduce = true;
    const s = renderStage();
    move(s.area);
    expect(frames.size).toBe(0);
    expect(s.circle()).toBe("translate(0px)");
  });

  it("cancels a pending frame on unmount", () => {
    const s = renderStage();
    move(s.area);
    expect(frames.size).toBe(1);
    s.unmount();
    expect(window.cancelAnimationFrame).toHaveBeenCalledWith(1);
    expect(frames.size).toBe(0);
  });
});
