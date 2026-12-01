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

const restaurants = [
  { id: 3, name: "Los Sombreros" },
  { id: 4, name: "Sushi Eterno" },
];

beforeEach(async () => {
  await i18n.changeLanguage("en");
  // The board's restaurant picker lists every restaurant.
  server.use(
    http.get(`${API_URL}/restaurants`, () => HttpResponse.json(restaurants)),
  );
});
afterEach(() => {
  vi.useRealTimers();
});

function renderPanel(path = "/panel/3") {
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
  return router;
}

/** The band keeps the picker (on the route's restaurant) and the exit link. */
function expectBarControls(id: string) {
  expect(screen.getByRole("combobox", { name: "Showing" })).toHaveValue(id);
  expect(screen.getByRole("link", { name: "Exit panel" })).toHaveAttribute(
    "href",
    "/panel",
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
      screen.getByRole("heading", { level: 1, name: "Tonight's orders" }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/^Demo panel: anyone can move orders\./),
    ).toBeInTheDocument();
    const received = column("Received");
    expect(
      within(received).getByRole("heading", { name: "Received1" }),
    ).toBeInTheDocument();
    expect(
      within(column("Delivered")).getByText("Nothing here right now"),
    ).toBeInTheDocument();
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

  it("switches restaurants from the picker", async () => {
    server.use(
      http.get(`${API_URL}/panel/restaurants/3/orders`, () =>
        HttpResponse.json(board()),
      ),
      http.get(`${API_URL}/panel/restaurants/4/orders`, () =>
        HttpResponse.json({
          ...board(),
          restaurant: { id: 4, name: "Sushi Eterno" },
          orders: { ...board().orders, received: [] },
        }),
      ),
    );
    const router = renderPanel();
    const picker = await screen.findByRole("combobox", { name: "Showing" });
    expect(picker).toHaveValue("3");
    await waitFor(() =>
      expect(
        within(picker).getByRole("option", { name: "Sushi Eterno" }),
      ).toBeInTheDocument(),
    );
    await userEvent.selectOptions(picker, "4");
    await waitFor(() =>
      expect(router.state.location.pathname).toBe("/panel/4"),
    );
    await waitFor(() => expect(screen.queryByText("#42")).toBeNull());
    expect(screen.getByRole("combobox", { name: "Showing" })).toHaveValue("4");
    expect(screen.getByRole("link", { name: "Exit panel" })).toHaveAttribute(
      "href",
      "/panel",
    );
  });

  it("keeps the picker and exit link while the board loads", async () => {
    server.use(
      http.get(`${API_URL}/panel/restaurants/3/orders`, async () => {
        await delay("infinite");
        return HttpResponse.json(board());
      }),
    );
    renderPanel();
    await screen.findByRole("combobox", { name: "Showing" });
    expectBarControls("3");
    await waitFor(() =>
      expect(
        screen.getByRole("option", { name: "Los Sombreros" }),
      ).toBeInTheDocument(),
    );
  });

  it("shows the 404 box for an unknown restaurant", async () => {
    server.use(
      http.get(`${API_URL}/panel/restaurants/3/orders`, () =>
        HttpResponse.json(
          { error: { code: "not_found", message: "Restaurant not found" } },
          { status: 404 },
        ),
      ),
    );
    renderPanel();
    expect(
      await screen.findByRole("heading", {
        level: 1,
        name: "Restaurant not found",
      }),
    ).toBeInTheDocument();
    expectBarControls("3");
    expect(
      screen.getByRole("link", { name: "Back to panels" }),
    ).toHaveAttribute("href", "/panel");
  });

  it("offers a retry when the board fails to load", async () => {
    server.use(
      http.get(`${API_URL}/panel/restaurants/3/orders`, () =>
        HttpResponse.json(
          { error: { code: "internal_error", message: "boom" } },
          { status: 500 },
        ),
      ),
    );
    renderPanel();
    const alert = await screen.findByRole("alert");
    expectBarControls("3");
    expect(
      within(alert).getByText("Something went wrong."),
    ).toBeInTheDocument();
    expect(
      within(alert).getByRole("button", { name: "Try again" }),
    ).toBeInTheDocument();
  });

  it("keeps the board and shows reconnecting when a poll fails", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    let gets = 0;
    server.use(
      http.get(`${API_URL}/panel/restaurants/3/orders`, () => {
        gets += 1;
        return gets === 1
          ? HttpResponse.json(board())
          : HttpResponse.json(
              { error: { code: "internal_error", message: "boom" } },
              { status: 500 },
            );
      }),
    );
    renderPanel();
    expect(await screen.findByText("#42")).toBeInTheDocument();
    await vi.advanceTimersByTimeAsync(5000);
    expect(
      await screen.findByText("Connection lost. Reconnecting…"),
    ).toBeInTheDocument();
    expect(screen.getByText("#42")).toBeInTheDocument();
  });
});

describe("panel restaurant list", () => {
  it("links each restaurant to its board", async () => {
    server.use(
      http.get(`${API_URL}/restaurants`, () =>
        HttpResponse.json([
          {
            id: 3,
            name: "Los Sombreros",
            neighborhood: "Brás",
            category: { title: "Mexicana" },
          },
        ]),
      ),
    );
    renderPanel("/panel");
    expect(
      await screen.findByRole("link", { name: /Los Sombreros/ }),
    ).toHaveAttribute("href", "/panel/3");
    expect(screen.getByText("Mexicana · Brás")).toBeInTheDocument();
  });

  it("shows an empty state without restaurants", async () => {
    server.use(http.get(`${API_URL}/restaurants`, () => HttpResponse.json([])));
    renderPanel("/panel");
    expect(await screen.findByText("No kitchens yet")).toBeInTheDocument();
  });
});
