import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  createMemoryHistory,
  createRouter,
  RouterProvider,
} from "@tanstack/react-router";
import { delay, http, HttpResponse } from "msw";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import i18n from "@/i18n";
import { routeTree } from "@/routeTree.gen";
import { server, API_URL } from "@/test/msw";

const order = {
  id: 11,
  number: 42,
  status: "received",
  customerFirstName: "Ana",
  neighborhood: "Brás",
  items: [{ name: "Taco", quantity: 2, comment: null }],
  totalCents: 4300,
  createdAt: "2026-11-30T12:00:00.000Z",
  statusChangedAt: new Date().toISOString(),
};
const board = (o = order, status = "received") => ({
  restaurant: { id: 3, name: "Los Sombreros" },
  orders: {
    received: status === "received" ? [o] : [],
    preparing: status === "preparing" ? [{ ...o, status }] : [],
    out_for_delivery: [],
    delivered: [],
  },
});

beforeEach(async () => {
  await i18n.changeLanguage("en");
});
afterEach(() => {
  vi.useRealTimers();
});

function renderPanel() {
  const router = createRouter({
    routeTree,
    history: createMemoryHistory({ initialEntries: ["/panel/3"] }),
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

const column = (name: string) =>
  screen.getByRole("region", { name: new RegExp(`^${name}`) });

describe("restaurant panel", () => {
  it("renders orders in their columns", async () => {
    server.use(
      http.get(`${API_URL}/panel/restaurants/3/orders`, () =>
        HttpResponse.json(board()),
      ),
    );
    renderPanel();
    expect(await screen.findByText("#42")).toBeInTheDocument();
    expect(
      screen.getByText("Demo panel — anyone can move orders."),
    ).toBeInTheDocument();
    const received = column("Received");
    expect(within(received).getByText("#42")).toBeInTheDocument();
    expect(within(received).getByText("Ana · Brás")).toBeInTheDocument();
    expect(within(received).getByText("now")).toBeInTheDocument();
    expect(within(column("Preparing")).queryByText("#42")).toBeNull();
    expect(
      within(received).getByRole("button", { name: "Move to Preparing" }),
    ).toBeInTheDocument();
  });

  it("advances the relative time between identical polls", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const changed = new Date().toISOString();
    server.use(
      http.get(`${API_URL}/panel/restaurants/3/orders`, () =>
        HttpResponse.json(board({ ...order, statusChangedAt: changed })),
      ),
    );
    renderPanel();
    expect(await screen.findByText("now")).toBeInTheDocument();
    await vi.advanceTimersByTimeAsync(2 * 60_000 + 1000);
    expect(await screen.findByText("2 min")).toBeInTheDocument();
  });

  it("moves an order optimistically", async () => {
    const older = {
      ...order,
      id: 5,
      number: 40,
      status: "preparing",
      createdAt: "2026-11-30T11:00:00.000Z",
    };
    const newer = {
      ...order,
      id: 20,
      number: 50,
      status: "preparing",
      createdAt: "2026-11-30T13:00:00.000Z",
    };
    server.use(
      http.get(`${API_URL}/panel/restaurants/3/orders`, () => {
        const b = board();
        return HttpResponse.json({
          ...b,
          orders: { ...b.orders, preparing: [older, newer] },
        });
      }),
      http.patch(`${API_URL}/panel/orders/11/status`, async () => {
        await delay(200);
        return HttpResponse.json({ ...order, status: "preparing" });
      }),
    );
    renderPanel();
    await userEvent.click(
      await screen.findByRole("button", { name: "Move to Preparing" }),
    );
    await waitFor(() =>
      expect(within(column("Preparing")).getByText("#42")).toBeInTheDocument(),
    );
    expect(within(column("Received")).queryByText("#42")).toBeNull();
    const numbers = within(column("Preparing"))
      .getAllByText(/^#\d+$/)
      .map((e) => e.textContent);
    expect(numbers).toEqual(["#40", "#42", "#50"]);
  });

  it("rolls back on conflict", async () => {
    let gets = 0;
    server.use(
      http.get(`${API_URL}/panel/restaurants/3/orders`, async () => {
        gets += 1;
        // Hold every refetch so only the snapshot restore can bring the card back.
        if (gets > 1) await delay("infinite");
        return HttpResponse.json(board());
      }),
      http.patch(`${API_URL}/panel/orders/11/status`, () =>
        HttpResponse.json(
          { error: { code: "invalid_transition", message: "no" } },
          { status: 409 },
        ),
      ),
    );
    renderPanel();
    await userEvent.click(
      await screen.findByRole("button", { name: "Move to Preparing" }),
    );
    expect(
      await screen.findByText("This order was already updated — refreshing"),
    ).toBeInTheDocument();
    await waitFor(() => expect(gets).toBeGreaterThan(1));
    expect(within(column("Received")).getByText("#42")).toBeInTheDocument();
    expect(within(column("Preparing")).queryByText("#42")).toBeNull();
  });

  it("shows a generic toast on other errors", async () => {
    server.use(
      http.get(`${API_URL}/panel/restaurants/3/orders`, () =>
        HttpResponse.json(board()),
      ),
      http.patch(`${API_URL}/panel/orders/11/status`, () =>
        HttpResponse.json(
          { error: { code: "internal_error", message: "boom" } },
          { status: 500 },
        ),
      ),
    );
    renderPanel();
    await userEvent.click(
      await screen.findByRole("button", { name: "Move to Preparing" }),
    );
    expect(
      await screen.findByText("Couldn't update the order — try again"),
    ).toBeInTheDocument();
  });

  it("disables the button while advancing", async () => {
    const other = { ...order, id: 12, number: 43 };
    server.use(
      http.get(`${API_URL}/panel/restaurants/3/orders`, () =>
        HttpResponse.json({
          ...board(),
          orders: { ...board().orders, received: [order, other] },
        }),
      ),
      http.patch(`${API_URL}/panel/orders/11/status`, async () => {
        await delay(300);
        return HttpResponse.json({ ...order, status: "preparing" });
      }),
    );
    renderPanel();
    const buttons = await screen.findAllByRole("button", {
      name: "Move to Preparing",
    });
    await userEvent.click(buttons[0]!);
    await waitFor(() =>
      expect(
        within(column("Preparing")).getByRole("button", {
          name: "Move to Out for delivery",
        }),
      ).toBeDisabled(),
    );
    expect(
      within(column("Received")).getByRole("button", {
        name: "Move to Preparing",
      }),
    ).toBeEnabled();
  });
});
