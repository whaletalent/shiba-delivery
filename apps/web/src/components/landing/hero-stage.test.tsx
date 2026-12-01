import { useRef } from "react";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { stubMatchMedia } from "@/test/media";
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
  const layer = (name: string) =>
    shiba.querySelector<HTMLElement>(`.shb__${name}`)!;
  return {
    ...view,
    area,
    circle: () => layer("circle").style.transform,
    dog: () => layer("dog").style.transform,
    ear: () => layer("earR").style.transform,
    irises: () =>
      shiba.querySelector<HTMLElement>(".shb__eyes img")!.style.transform,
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
  stubMatchMedia(
    (query) =>
      (media.coarse && query.includes("pointer: coarse")) ||
      (media.reduce && query.includes("prefers-reduced-motion")),
  );
});

afterEach(() => vi.restoreAllMocks());

describe("HeroStage pointer tracking", () => {
  it("starts centred", () => {
    const s = renderStage();
    expect(s.ear()).toBe("rotate(0deg)");
  });

  it("moves the layers once per frame", () => {
    const s = renderStage();
    move(s.area);
    move(s.area);
    expect(frames.size).toBe(1);
    expect(s.ear()).toBe("rotate(0deg)");

    flushFrames();
    // the circle and the dog stay put; ears and eyes follow the pointer
    expect(s.circle()).toBe("");
    expect(s.dog()).toBe("");
    expect(s.ear()).toBe("rotate(3.75deg)");
    expect(s.irises()).toBe("translate(0.38%, 0.17%)");
  });

  it("goes back to the centre on pointer leave", () => {
    const s = renderStage();
    move(s.area);
    flushFrames();
    fireEvent.pointerLeave(s.area);
    flushFrames();
    expect(s.ear()).toBe("rotate(0deg)");
  });

  it("ignores touch and coarse pointers", () => {
    const s = renderStage();
    move(s.area, "touch");
    media.coarse = true;
    move(s.area);
    expect(frames.size).toBe(0);
  });

  it("ignores the pointer under reduced motion", () => {
    media.reduce = true;
    const s = renderStage();
    move(s.area);
    expect(frames.size).toBe(0);
    expect(s.ear()).toBe("rotate(0deg)");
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
