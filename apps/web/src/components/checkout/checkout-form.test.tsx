import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  createMemoryHistory,
  createRouter,
  RouterProvider,
} from "@tanstack/react-router";
import { http, HttpResponse } from "msw";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import i18n from "@/i18n";
import { routeTree } from "@/routeTree.gen";
import { server, API_URL } from "@/test/msw";
import { useAddressStore } from "@/stores/address";
import { useCartStore } from "@/stores/cart";
import { useMyOrdersStore } from "@/stores/my-orders";

const address = {
  state: "SP",
  city: "São Paulo",
  neighborhood: "Brás",
  street: "Rua A",
  number: "10",
  cep: "01000-000",
};

beforeEach(async () => {
  await i18n.changeLanguage("en");
  useCartStore.setState({
    restaurant: { id: 1, name: "Resto", deliveryFeeCents: 500 },
    items: [
      {
        key: "k1",
        productId: 7,
        name: "Pizza",
        description: "",
        priceCents: 2500,
        image: "x",
        quantity: 2,
        comment: "no onions",
      },
    ],
  });
  useAddressStore.setState({ address });
  useMyOrdersStore.setState({ orders: [] });
});
afterEach(() => {
  useCartStore.setState({ restaurant: null, items: [] });
  useAddressStore.setState({ address: null });
});

function renderAt(path: string) {
  const router = createRouter({
    routeTree,
    history: createMemoryHistory({ initialEntries: [path] }),
    context: { queryClient: new QueryClient() },
  });
  render(
    <QueryClientProvider client={router.options.context.queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  );
  return router;
}

async function fillAndSubmit(user: ReturnType<typeof userEvent.setup>) {
  await user.type(await screen.findByLabelText("Name"), "Maria");
  await user.type(screen.getByLabelText("Phone"), "11987654321");
  await user.click(screen.getByRole("button", { name: "Place order" }));
}

describe("checkout", () => {
  it("places the order and navigates to its page", async () => {
    const user = userEvent.setup();
    let body: unknown;
    server.use(
      http.post(`${API_URL}/orders`, async ({ request }) => {
        body = await request.json();
        return HttpResponse.json({ publicId: "abc123" }, { status: 201 });
      }),
    );
    const router = renderAt("/checkout");

    await user.type(await screen.findByLabelText("Name"), "Maria");
    await user.type(screen.getByLabelText("Phone"), "11987654321");
    expect(screen.getByLabelText("Phone")).toHaveValue("(11) 98765-4321");
    await user.click(screen.getByRole("button", { name: "Place order" }));

    await waitFor(() =>
      expect(router.state.location.pathname).toBe("/orders/abc123"),
    );
    expect(body).toEqual({
      restaurantId: 1,
      customerName: "Maria",
      phone: "(11) 98765-4321",
      address,
      items: [{ productId: 7, quantity: 2, comment: "no onions" }],
    });
    expect(useCartStore.getState().items).toEqual([]);
    expect(useMyOrdersStore.getState().orders[0]).toMatchObject({
      publicId: "abc123",
      restaurantName: "Resto",
    });
  });

  it("disables the button while the order is being placed", async () => {
    const user = userEvent.setup();
    let calls = 0;
    server.use(
      http.post(`${API_URL}/orders`, async () => {
        calls += 1;
        await new Promise((r) => setTimeout(r, 200));
        return HttpResponse.json({ publicId: "abc123" }, { status: 201 });
      }),
    );
    const router = renderAt("/checkout");

    await fillAndSubmit(user);
    const button = screen.getByRole("button", { name: "Placing order…" });
    expect(button).toBeDisabled();
    await user.click(button);

    await waitFor(() =>
      expect(router.state.location.pathname).toBe("/orders/abc123"),
    );
    expect(calls).toBe(1);
  });

  it("shows restaurant closed error", async () => {
    const user = userEvent.setup();
    server.use(
      http.post(`${API_URL}/orders`, () =>
        HttpResponse.json(
          { error: { code: "restaurant_closed", message: "closed" } },
          { status: 409 },
        ),
      ),
    );
    renderAt("/checkout");

    await fillAndSubmit(user);

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "This restaurant is closed right now.",
    );
    expect(useCartStore.getState().items).toHaveLength(1);
  });

  it("validates name and phone and clears errors as they are fixed", async () => {
    const user = userEvent.setup();
    let calls = 0;
    server.use(
      http.post(`${API_URL}/orders`, () => {
        calls += 1;
        return HttpResponse.json({ publicId: "abc123" }, { status: 201 });
      }),
    );
    renderAt("/checkout");

    await user.type(await screen.findByLabelText("Name"), "M");
    await user.type(screen.getByLabelText("Phone"), "1198");
    await user.click(screen.getByRole("button", { name: "Place order" }));

    expect(await screen.findByText("Enter your name.")).toBeVisible();
    expect(
      screen.getByText("Enter a valid phone, like (11) 91234-5678."),
    ).toBeVisible();
    expect(screen.getByLabelText("Name")).toHaveAttribute(
      "aria-invalid",
      "true",
    );

    await user.type(screen.getByLabelText("Name"), "aria");
    await waitFor(() =>
      expect(screen.queryByText("Enter your name.")).not.toBeInTheDocument(),
    );
    expect(
      screen.getByText("Enter a valid phone, like (11) 91234-5678."),
    ).toBeVisible();

    await user.type(screen.getByLabelText("Phone"), "7654321");
    await waitFor(() =>
      expect(
        screen.queryByText("Enter a valid phone, like (11) 91234-5678."),
      ).not.toBeInTheDocument(),
    );
    expect(calls).toBe(0);
  });

  it("redirects when the cart is empty", async () => {
    useCartStore.setState({ restaurant: null, items: [] });
    const router = renderAt("/checkout");

    await waitFor(() =>
      expect(router.state.location.pathname).toBe("/restaurants"),
    );
  });

  it("requires a saved address", async () => {
    useAddressStore.setState({ address: null });
    renderAt("/checkout");

    expect(await screen.findByText("Add a delivery address")).toBeVisible();
    expect(screen.getByRole("button", { name: "Place order" })).toBeDisabled();
  });
});
