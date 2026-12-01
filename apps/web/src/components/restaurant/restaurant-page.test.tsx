import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  createMemoryHistory,
  createRouter,
  RouterProvider,
} from "@tanstack/react-router";
import { http, HttpResponse } from "msw";
import { beforeEach, describe, expect, it } from "vitest";
import { routeTree } from "@/routeTree.gen";
import { useCartStore } from "@/stores/cart";
import { API_URL, server } from "@/test/msw";

const detail = (id: number, over: object = {}) => ({
  id,
  name: `Resto ${id}`,
  description: "Great place",
  open: true,
  deliveryFeeCents: 500,
  city: "São Paulo",
  state: "SP",
  neighborhood: "Centro",
  street: "Rua A",
  number: "10",
  image: "restaurants/x.webp",
  category: { slug: "italiana", title: "Italiana" },
  rating: { average: 4.5, count: 1 },
  menu: [
    {
      id: 1,
      title: "Pizzas",
      products: [
        {
          id: 10,
          name: "Margherita",
          description: "Tomato and basil",
          priceCents: 2500,
          image: "products/p.webp",
        },
      ],
    },
  ],
  latestReviews: [
    {
      id: 1,
      customerName: "Ana",
      rating: 4,
      comment: "Tasty!",
      createdAt: "2026-11-01T12:00:00.000Z",
    },
  ],
  ...over,
});

function useRestaurants(...list: ReturnType<typeof detail>[]) {
  server.use(
    http.get(`${API_URL}/restaurants/:id`, ({ params }) => {
      const found = list.find((r) => String(r.id) === params.id);
      return found
        ? HttpResponse.json(found)
        : HttpResponse.json(
            { error: { code: "not_found", message: "no" } },
            { status: 404 },
          );
    }),
  );
}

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
  return router;
}

beforeEach(() => {
  useCartStore.setState({ restaurant: null, items: [] });
});

describe("restaurant page", () => {
  it("opens the product dialog from the URL", async () => {
    useRestaurants(detail(1));
    renderAt("/restaurants/1?product=10");

    const dialog = await screen.findByRole("dialog", { name: "Margherita" });
    expect(within(dialog).getByText("Tomato and basil")).toBeInTheDocument();
    expect(screen.getByText("Tasty!")).toBeInTheDocument();
  });

  it("names each dish card 'Add {dish}' and describes it with its description and price", async () => {
    useRestaurants(detail(1));
    renderAt("/restaurants/1");

    const card = await screen.findByRole("button", { name: "Add Margherita" });
    expect(card).toHaveAccessibleDescription("Tomato and basil R$25.00");
  });

  it("opens the dialog from a product card and closes by clearing the URL", async () => {
    const user = userEvent.setup();
    useRestaurants(detail(1));
    const router = renderAt("/restaurants/1");

    await user.click(
      await screen.findByRole("button", { name: "Add Margherita" }),
    );
    await screen.findByRole("dialog", { name: "Margherita" });
    expect(router.state.location.search).toEqual({ product: 10 });

    await user.keyboard("{Escape}");
    await waitFor(() => expect(router.state.location.search).toEqual({}));
  });

  it("adds to cart with quantity and comment", async () => {
    const user = userEvent.setup();
    useRestaurants(detail(1));
    const router = renderAt("/restaurants/1?product=10");

    const dialog = await screen.findByRole("dialog", { name: "Margherita" });
    await user.click(
      within(dialog).getByRole("button", { name: "Increase quantity" }),
    );
    await user.type(within(dialog).getByLabelText(/Comment/), "no basil");
    expect(within(dialog).getByText("8/140")).toBeInTheDocument();
    await user.click(within(dialog).getByRole("button", { name: /^Add ·/ }));

    await waitFor(() =>
      expect(useCartStore.getState().items).toMatchObject([
        { productId: 10, quantity: 2, comment: "no basil" },
      ]),
    );
    expect(useCartStore.getState().restaurant?.id).toBe(1);
    expect(await screen.findByText("Added to cart")).toBeInTheDocument();
    await waitFor(() => expect(router.state.location.search).toEqual({}));
  });

  it("bounds the quantity stepper", async () => {
    const user = userEvent.setup();
    useRestaurants(detail(1));
    renderAt("/restaurants/1?product=10");

    const dialog = await screen.findByRole("dialog", { name: "Margherita" });
    const dec = within(dialog).getByRole("button", {
      name: "Decrease quantity",
    });
    expect(dec).toBeDisabled();
    const inc = within(dialog).getByRole("button", {
      name: "Increase quantity",
    });
    for (let i = 0; i < 29; i++) await user.click(inc);
    expect(inc).toBeDisabled();
    expect(within(dialog).getByText("30")).toBeInTheDocument();
  });

  it("asks before replacing a cart from another restaurant", async () => {
    const user = userEvent.setup();
    useCartStore.setState({
      restaurant: { id: 2, name: "Other Place", deliveryFeeCents: 0 },
      items: [
        {
          key: "k",
          productId: 99,
          name: "Old",
          description: "",
          priceCents: 100,
          image: "x",
          quantity: 1,
        },
      ],
    });
    useRestaurants(detail(1));
    renderAt("/restaurants/1?product=10");

    const dialog = await screen.findByRole("dialog", { name: "Margherita" });
    await user.click(within(dialog).getByRole("button", { name: /^Add ·/ }));

    const confirm = await screen.findByRole("dialog", {
      name: "Start a new cart?",
    });
    expect(
      within(confirm).getByText(
        "Your cart has items from Other Place. Start a new cart?",
      ),
    ).toBeInTheDocument();
    expect(useCartStore.getState().restaurant?.id).toBe(2);

    await user.click(
      within(confirm).getByRole("button", { name: "Start new cart" }),
    );
    await waitFor(() =>
      expect(useCartStore.getState().items).toMatchObject([{ productId: 10 }]),
    );
    expect(useCartStore.getState().restaurant?.id).toBe(1);
  });

  it("disables ordering when closed", async () => {
    useRestaurants(detail(1, { open: false }));
    renderAt("/restaurants/1?product=10");

    expect(
      await screen.findByText(/This restaurant is closed right now/),
    ).toBeInTheDocument();
    expect(screen.getByText("Closed")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Add Margherita" }),
    ).toBeDisabled();
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("shows the cover, facts and back link", async () => {
    useRestaurants(detail(1));
    renderAt("/restaurants/1");

    expect(
      await screen.findByRole("heading", { level: 1, name: "Resto 1" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Open now")).toBeInTheDocument();
    expect(screen.getByText("★ 4.5 · 1 review")).toBeInTheDocument();
    expect(screen.getByText("Centro, São Paulo")).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Restaurants in São Paulo" }),
    ).toHaveAttribute("href", "/restaurants?city=sao+paulo");
    expect(
      screen.getByRole("heading", { level: 2, name: "Pizzas" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { level: 2, name: "What people said" }),
    ).toBeInTheDocument();
  });

  it("keeps the cart beside the menu and removes items from it", async () => {
    const user = userEvent.setup();
    useCartStore.setState({
      restaurant: { id: 1, name: "Resto 1", deliveryFeeCents: 500 },
      items: [
        {
          key: "k",
          productId: 10,
          name: "Margherita",
          description: "",
          priceCents: 2500,
          image: "x",
          quantity: 2,
          comment: "no basil",
        },
      ],
    });
    useRestaurants(detail(1));
    renderAt("/restaurants/1");

    const aside = await screen.findByRole("complementary", {
      name: "Your cart",
    });
    expect(within(aside).getByText("From Resto 1")).toBeInTheDocument();
    expect(within(aside).getByText("no basil")).toBeInTheDocument();
    expect(aside).toHaveTextContent(/Total\s*R\$\s?55\.00/);
    expect(
      within(aside).getByRole("link", { name: "Checkout" }),
    ).toHaveAttribute("href", "/checkout");

    await user.click(
      within(aside).getByRole("button", { name: "Remove Margherita" }),
    );
    expect(within(aside).getByText("Your cart is empty.")).toBeInTheDocument();
    expect(
      within(aside).queryByRole("link", { name: "Checkout" }),
    ).not.toBeInTheDocument();
  });

  it("cancel closes the product dialog without adding", async () => {
    const user = userEvent.setup();
    useRestaurants(detail(1));
    const router = renderAt("/restaurants/1?product=10");

    const dialog = await screen.findByRole("dialog", { name: "Margherita" });
    await user.click(within(dialog).getByRole("button", { name: "Cancel" }));
    await waitFor(() => expect(router.state.location.search).toEqual({}));
    expect(useCartStore.getState().items).toEqual([]);
  });

  it("shows not found for an unknown restaurant", async () => {
    useRestaurants(detail(1));
    renderAt("/restaurants/999");

    expect(await screen.findByText("Restaurant not found")).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Back to restaurants" }),
    ).toHaveAttribute("href", "/restaurants");
  });
});
