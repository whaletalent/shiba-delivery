import { act, render, screen } from "@testing-library/react";
import {
  QueryClient,
  QueryClientProvider,
  useQuery,
} from "@tanstack/react-query";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { WakeUpBanner } from "./wake-up-banner";

const BANNER = /waking up the demo server/i;

function SlowQuery({ fetcher }: { fetcher: () => Promise<string> }) {
  useQuery({ queryKey: ["slow"], queryFn: fetcher });
  return null;
}

describe("WakeUpBanner", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it("shows after 3000 ms of a pending query and hides when it resolves", async () => {
    let resolve!: (value: string) => void;
    const fetcher = () =>
      new Promise<string>((r) => {
        resolve = r;
      });
    const client = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });

    render(
      <QueryClientProvider client={client}>
        <SlowQuery fetcher={fetcher} />
        <WakeUpBanner />
      </QueryClientProvider>,
    );

    await act(() => vi.advanceTimersByTimeAsync(2999));
    expect(screen.queryByText(BANNER)).not.toBeInTheDocument();

    await act(() => vi.advanceTimersByTimeAsync(1));
    expect(screen.getByRole("status")).toHaveTextContent(BANNER);
    // Floating card (fixed, styled by .wakebox) so the page does not jump.
    expect(screen.getByRole("status").closest(".wakebox")).not.toBeNull();
    expect(
      screen.getByRole("heading", { name: "Free hosting takes a nap" }),
    ).toBeInTheDocument();
    expect(screen.getByText(/After 15 quiet minutes/)).toBeInTheDocument();

    await act(async () => {
      resolve("ok");
      await vi.advanceTimersByTimeAsync(0);
    });
    expect(screen.queryByText(BANNER)).not.toBeInTheDocument();
    expect(
      screen.queryByRole("heading", { name: "Free hosting takes a nap" }),
    ).not.toBeInTheDocument();
  });
});
