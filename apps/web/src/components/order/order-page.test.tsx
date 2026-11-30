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
      await screen.findByRole("heading", { name: "Order #42" }),
    ).toBeInTheDocument();
    const current = screen.getByText("Received").closest("li");
    expect(current).toHaveAttribute("aria-current", "step");
    expect(screen.getByText("Preparing").closest("li")).not.toHaveAttribute(
      "aria-current",
    );
    expect(screen.getByRole("link", { name: "Los Sombreros" })).toHaveAttribute(
      "href",
      "/restaurants/3",
    );
    expect(screen.getByText("no onions")).toBeInTheDocument();
    expect(screen.getByText(/Brás/)).toBeInTheDocument();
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
    expect(screen.getByAltText("Order delivered")).toBeInTheDocument();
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
    await screen.findByRole("heading", { name: "Order #42" });
    await vi.advanceTimersByTimeAsync(5000);
    await waitFor(() => expect(calls).toBeGreaterThan(1));

    expect(
      await screen.findByText("Connection lost. Reconnecting…"),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "Order #42" }),
    ).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Try again" })).toBeNull();
  });

  it("shows not found for an unknown order", async () => {
    server.use(
      http.get(`${API_URL}/orders/nope`, () =>
        HttpResponse.json(
          { error: { code: "not_found", message: "Order not found" } },
          { status: 404 },
        ),
      ),
    );
    renderAt("/orders/nope");
    expect(await screen.findByText("Order not found")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Back to home" })).toHaveAttribute(
      "href",
      "/",
    );
  });
});

describe("my orders", () => {
  it("lists my orders", async () => {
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
  });

  it("shows an empty state", async () => {
    renderAt("/orders");
    expect(await screen.findByText("No orders yet")).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Find a restaurant" }),
    ).toHaveAttribute("href", "/");
  });
});
