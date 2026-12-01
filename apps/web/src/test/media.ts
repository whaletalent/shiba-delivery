import { vi } from "vitest";

/** A static MediaQueryList for jsdom, which has no matchMedia. */
export function mediaQueryList(query: string, matches = false): MediaQueryList {
  return {
    matches,
    media: query,
    onchange: null,
    addEventListener: () => {},
    removeEventListener: () => {},
    addListener: () => {},
    removeListener: () => {},
    dispatchEvent: () => false,
  };
}

/** Makes window.matchMedia answer `matches(query)` for the current test. */
export function stubMatchMedia(matches: (query: string) => boolean) {
  return vi
    .spyOn(window, "matchMedia")
    .mockImplementation((query) => mediaQueryList(query, matches(query)));
}
