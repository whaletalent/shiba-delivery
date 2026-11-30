import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  createMemoryHistory,
  createRouter,
  RouterProvider,
} from "@tanstack/react-router";
import { delay, http, HttpResponse } from "msw";
import { beforeEach, describe, expect, it } from "vitest";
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

  it("moves an order optimistically", async () => {
    server.use(
      http.get(`${API_URL}/panel/restaurants/3/orders`, () =>
        HttpResponse.json(board()),
      ),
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
  });

  it("rolls back on conflict", async () => {
    server.use(
      http.get(`${API_URL}/panel/restaurants/3/orders`, () =>
        HttpResponse.json(board()),
      ),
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
    await waitFor(() =>
      expect(within(column("Received")).getByText("#42")).toBeInTheDocument(),
    );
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
