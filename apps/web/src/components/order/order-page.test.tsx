import { render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  createMemoryHistory,
  createRouter,
  RouterProvider,
} from "@tanstack/react-router";
import { http, HttpResponse } from "msw";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import i18n from "@/i18n";
import { routeTree } from "@/routeTree.gen";
import { server, API_URL } from "@/test/msw";
import { useMyOrdersStore } from "@/stores/my-orders";

const baseOrder = {
  publicId: "abc123",
  number: 42,
  status: "received",
  createdAt: "2026-11-30T12:00:00.000Z",
  statusChangedAt: "2026-11-30T12:05:00.000Z",
  restaurant: { id: 3, name: "Los Sombreros", image: "x" },
  items: [
    {
      productId: 7,
      name: "Taco",
      quantity: 2,
      comment: "no onions",
      unitPriceCents: 1900,
    },
  ],
  subtotalCents: 3800,
  deliveryFeeCents: 500,
  totalCents: 4300,
  delivery: { city: "São Paulo", neighborhood: "Brás" },
  review: null,
};

beforeEach(async () => {
  await i18n.changeLanguage("en");
  useMyOrdersStore.setState({ orders: [] });
});
afterEach(() => {
  vi.useRealTimers();
});

function renderAt(path: string) {
  const router = createRouter({
    routeTree,
    history: createMemoryHistory({ initialEntries: [path] }),
    context: {
      queryClient: new QueryClient({
        defaultOptions: { queries: { retry: false } },
      }),
    },
  });
  render(
    <QueryClientProvider client={router.options.context.queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  );
}

describe("order page", () => {
  it("shows the current status", async () => {
    server.use(
      http.get(`${API_URL}/orders/abc123`, () => HttpResponse.json(baseOrder)),
    );
    renderAt("/orders/abc123");
    expect(
      await screen.findByRole("heading", {
        level: 1,
        name: "The kitchen got it",
      }),
    ).toBeInTheDocument();
    expect(screen.getByText("Order #42 · Los Sombreros")).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "Rate your meal once it arrives" }),
    ).toBeInTheDocument();
    const current = screen.getByText("Received").closest("li");
    expect(current).toHaveAttribute("aria-current", "step");
    expect(current).toHaveAttribute("data-state", "current");
    const next = screen.getByText("Preparing").closest("li");
    expect(next).not.toHaveAttribute("aria-current");
    expect(next).toHaveTextContent("Next");
    expect(screen.getByRole("link", { name: "Los Sombreros" })).toHaveAttribute(
      "href",
      "/restaurants/3",
    );
    expect(screen.getByText("no onions")).toBeInTheDocument();
    expect(screen.getByText(/Brás/)).toBeInTheDocument();
  });

  it.each([
    ["received", "brand/shiba.webp"],
    ["preparing", "illustrations/preparing.webp"],
    ["out_for_delivery", "illustrations/deliver.webp"],
    ["delivered", "illustrations/delivered.webp"],
  ])("shows the %s shiba", async (status, image) => {
    let calls = 0;
    server.use(
      http.get(`${API_URL}/orders/abc123`, () => {
        calls += 1;
        return HttpResponse.json({ ...baseOrder, status });
      }),
    );
    renderAt("/orders/abc123");
    await screen.findByRole("heading", { level: 1 });
    // Let the refetch on mount finish so it can't reach the next test's handler.
    await waitFor(() => expect(calls).toBe(2));
    expect(
      document.querySelector(".hero__mascot img")?.getAttribute("src"),
    ).toMatch(new RegExp(`${image}$`));
  });

  it("updates when polling returns a new status", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const statuses = ["preparing", "delivered"];
    let calls = 0;
    server.use(
      http.get(`${API_URL}/orders/abc123`, () => {
        const status = statuses[Math.min(calls, statuses.length - 1)];
        calls += 1;
        return HttpResponse.json({ ...baseOrder, status });
      }),
    );
    renderAt("/orders/abc123");
    await waitFor(() =>
      expect(screen.getByText("Preparing").closest("li")).toHaveAttribute(
        "aria-current",
        "step",
      ),
    );
    await vi.advanceTimersByTimeAsync(5000);
    await waitFor(() =>
      expect(screen.getByText("Delivered").closest("li")).toHaveAttribute(
        "aria-current",
        "step",
      ),
    );
    expect(
      screen.getByRole("heading", {
        level: 1,
        name: "Delivered. Itadakimasu!",
      }),
    ).toBeInTheDocument();
    // The last step shows as done (no ping) while still being the current one.
    expect(screen.getByText("Delivered").closest("li")).toHaveAttribute(
      "data-state",
      "done",
    );
    expect(screen.getByText("Received").closest("li")).toHaveTextContent(
      "Done",
    );
    const after = calls;
    await vi.advanceTimersByTimeAsync(20000);
    expect(calls).toBe(after);
  });

  it("keeps showing the order when a poll fails", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    let calls = 0;
    server.use(
      http.get(`${API_URL}/orders/abc123`, () => {
        calls += 1;
        return calls === 1
          ? HttpResponse.json(baseOrder)
          : HttpResponse.json(
              { error: { code: "internal_error", message: "boom" } },
              { status: 500 },
            );
      }),
    );
    renderAt("/orders/abc123");
    await screen.findByRole("heading", { name: "The kitchen got it" });
    await vi.advanceTimersByTimeAsync(5000);
    await waitFor(() => expect(calls).toBeGreaterThan(1));

    expect(
      await screen.findByText("Connection lost. Reconnecting…"),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "The kitchen got it" }),
    ).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Try again" })).toBeNull();
  });

  it("shows not found once an open order is deleted, not a reconnecting banner", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    let calls = 0;
    server.use(
      http.get(`${API_URL}/orders/abc123`, () => {
        calls += 1;
        return calls === 1
          ? HttpResponse.json(baseOrder)
          : HttpResponse.json(
              { error: { code: "not_found", message: "Order not found" } },
              { status: 404 },
            );
      }),
    );
    renderAt("/orders/abc123");
    await screen.findByRole("heading", { name: "The kitchen got it" });
    await vi.advanceTimersByTimeAsync(5000);

    expect(
      await screen.findByRole("heading", {
        level: 1,
        name: "This order took another road",
      }),
    ).toBeInTheDocument();
    expect(screen.queryByText("Connection lost. Reconnecting…")).toBeNull();
  });

  it("shows not found for an unknown order and stops polling it", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    let calls = 0;
    server.use(
      http.get(`${API_URL}/orders/nope`, () => {
        calls += 1;
        return HttpResponse.json(
          { error: { code: "not_found", message: "Order not found" } },
          { status: 404 },
        );
      }),
    );
    renderAt("/orders/nope");
    expect(
      await screen.findByRole("heading", {
        level: 1,
        name: "This order took another road",
      }),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Back to home" })).toHaveAttribute(
      "href",
      "/",
    );
    const after = calls;
    await vi.advanceTimersByTimeAsync(20000);
    expect(calls).toBe(after);
  });
});

describe("my orders", () => {
  it("lists my orders with their status and total", async () => {
    server.use(
      http.get(`${API_URL}/orders/abc123`, () =>
        HttpResponse.json({ ...baseOrder, status: "out_for_delivery" }),
      ),
    );
    useMyOrdersStore.setState({
      orders: [
        {
          publicId: "abc123",
          restaurantName: "Los Sombreros",
          createdAt: "2026-11-30T12:00:00.000Z",
        },
      ],
    });
    renderAt("/orders");
    const link = await screen.findByRole("link", { name: /Los Sombreros/ });
    expect(link).toHaveAttribute("href", "/orders/abc123");
    await waitFor(() => expect(link).toHaveTextContent("Out for delivery"));
    expect(link).toHaveTextContent("Order #42");
    expect(link).toHaveTextContent("2 items");
    expect(link).toHaveTextContent("R$43.00");
    expect(
      screen.getByRole("heading", { name: "Saved in this browser" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Order again" })).toHaveAttribute(
      "href",
      "/restaurants",
    );
  });

  it("keeps a saved order whose details are gone and stops polling it", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    let calls = 0;
    server.use(
      http.get(`${API_URL}/orders/old1`, () => {
        calls += 1;
        return HttpResponse.json(
          { error: { code: "not_found", message: "Order not found" } },
          { status: 404 },
        );
      }),
    );
    useMyOrdersStore.setState({
      orders: [
        {
          publicId: "old1",
          restaurantName: "Bravo!",
          createdAt: "2026-11-30T12:00:00.000Z",
        },
      ],
    });
    renderAt("/orders");
    const link = await screen.findByRole("link", { name: /Bravo!/ });
    expect(link).toHaveAttribute("href", "/orders/old1");
    await waitFor(() => expect(calls).toBe(1));
    expect(link).toHaveTextContent("Bravo!");
    expect(link).not.toHaveTextContent("R$");
    await vi.advanceTimersByTimeAsync(120000);
    expect(calls).toBe(1);
  });

  it("refreshes rows slowly and stops once delivered", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const statuses = ["preparing", "delivered"];
    let calls = 0;
    server.use(
      http.get(`${API_URL}/orders/abc123`, () => {
        const status = statuses[Math.min(calls, statuses.length - 1)];
        calls += 1;
        return HttpResponse.json({ ...baseOrder, status });
      }),
    );
    useMyOrdersStore.setState({
      orders: [
        {
          publicId: "abc123",
          restaurantName: "Los Sombreros",
          createdAt: "2026-11-30T12:00:00.000Z",
        },
      ],
    });
    renderAt("/orders");
    const link = await screen.findByRole("link", { name: /Los Sombreros/ });
    await waitFor(() => expect(link).toHaveTextContent("Preparing"));
    // Slower than the order page: nothing new after 10 s.
    await vi.advanceTimersByTimeAsync(10000);
    expect(calls).toBe(1);
    await vi.advanceTimersByTimeAsync(20000);
    await waitFor(() => expect(link).toHaveTextContent("Delivered"));
    expect(calls).toBe(2);
    await vi.advanceTimersByTimeAsync(120000);
    expect(calls).toBe(2);
  });

  it("shows an empty state", async () => {
    renderAt("/orders");
    expect(await screen.findByText("No orders yet")).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Find a restaurant" }),
    ).toHaveAttribute("href", "/");
    // One shiba: the empty box has it, the aside drops its own.
    expect(
      document.querySelectorAll('img[src$="brand/shiba.webp"]'),
    ).toHaveLength(1);
  });
});
