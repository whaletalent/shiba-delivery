import { render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { stubMatchMedia } from "@/test/media";
import { TextLoop } from "./text-loop";

// jsdom has no SVG geometry: give the path and the text a length so the loop
// measures and starts.
beforeEach(() => {
  Object.assign(SVGElement.prototype, {
    getTotalLength: () => 1200,
    getComputedTextLength: () => 400,
  });
  vi.stubGlobal(
    "IntersectionObserver",
    class {
      constructor(private cb: (e: { isIntersecting: boolean }[]) => void) {}
      observe() {
        this.cb([{ isIntersecting: true }]);
      }
      disconnect() {}
    },
  );
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("TextLoop", () => {
  it("is hidden from readers without a label and named with one", () => {
    const { container, rerender } = render(<TextLoop text="ramen" />);
    expect(container.querySelector(".text-loop")).toHaveAttribute(
      "aria-hidden",
      "true",
    );
    rerender(<TextLoop text="ramen" label="Dishes of the day" />);
    expect(container.querySelector(".text-loop")).not.toHaveAttribute(
      "aria-hidden",
    );
    expect(container.querySelector("svg")).toHaveAttribute(
      "aria-label",
      "Dishes of the day",
    );
  });

  it("fills the path with repetitions of the phrase", () => {
    const { container } = render(<TextLoop text="ramen" separator="✦" />);
    // path 1200 / one repetition 400 = 3 repetitions per band
    const band = container.querySelector("textPath")!;
    expect(band.textContent?.match(/RAMEN/g)).toHaveLength(3);
  });

  it("does not animate under reduced motion", () => {
    stubMatchMedia((q) => q.includes("prefers-reduced-motion"));
    const raf = vi.spyOn(window, "requestAnimationFrame");
    render(<TextLoop text="ramen" />);
    expect(raf).not.toHaveBeenCalled();
  });

  it("cancels its frame on unmount", () => {
    stubMatchMedia(() => false);
    const raf = vi.spyOn(window, "requestAnimationFrame").mockReturnValue(7);
    const cancel = vi.spyOn(window, "cancelAnimationFrame");
    const { unmount } = render(<TextLoop text="ramen" />);
    expect(raf).toHaveBeenCalled();
    unmount();
    expect(cancel).toHaveBeenCalledWith(7);
  });
});
