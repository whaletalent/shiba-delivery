import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  createMemoryHistory,
  createRouter,
  RouterProvider,
} from "@tanstack/react-router";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import i18n from "@/i18n";
import { routeTree } from "@/routeTree.gen";
import { useCartStore } from "@/stores/cart";

const item = (key: string, name: string, priceCents: number, quantity = 1) => ({
  key,
  productId: Number(key),
  name,
  description: "",
  priceCents,
  image: "x",
  quantity,
});

beforeEach(async () => {
  await i18n.changeLanguage("pt-BR");
  useCartStore.setState({
    restaurant: { id: 1, name: "Resto", deliveryFeeCents: 500 },
    items: [item("1", "Pizza", 2500, 2), item("2", "Suco", 1850)],
  });
});
afterEach(async () => {
  await i18n.changeLanguage("en");
  useCartStore.setState({ restaurant: null, items: [] });
});

function renderApp() {
  const router = createRouter({
    routeTree,
    history: createMemoryHistory({ initialEntries: ["/"] }),
    context: { queryClient: new QueryClient() },
  });
  render(
    <QueryClientProvider client={router.options.context.queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  );
}

const norm = (s: string | null) => (s ?? "").replace(/\s/g, " ");

describe("cart sheet", () => {
  it("shows totals in BRL", async () => {
    const user = userEvent.setup();
    renderApp();

    await user.click(
      await screen.findByRole("button", { name: "Carrinho (3 itens)" }),
    );
    const sheet = await screen.findByRole("dialog", { name: "Seu carrinho" });
    expect(sheet).toHaveTextContent(/R\$\s68,50/);
    expect(norm(sheet.textContent)).toContain("R$ 73,50");
    expect(within(sheet).getByText("De Resto")).toBeInTheDocument();
    expect(
      within(sheet).getByRole("link", { name: "Finalizar pedido" }),
    ).toHaveAttribute("href", "/checkout");
  });

  it("pluralizes the cart label and translates the close button", async () => {
    const user = userEvent.setup();
    useCartStore.setState({ items: [item("1", "Pizza", 2500)] });
    renderApp();

    await user.click(
      await screen.findByRole("button", { name: "Carrinho (1 item)" }),
    );
    const sheet = await screen.findByRole("dialog", { name: "Seu carrinho" });
    await user.click(within(sheet).getByRole("button", { name: "Fechar" }));

    await i18n.changeLanguage("en");
    expect(
      await screen.findByRole("button", { name: "Cart (1 item)" }),
    ).toBeInTheDocument();
  });

  it("removes items and shows the empty state", async () => {
    const user = userEvent.setup();
    renderApp();

    await user.click(
      await screen.findByRole("button", { name: "Carrinho (3 itens)" }),
    );
    const sheet = await screen.findByRole("dialog", { name: "Seu carrinho" });
    await user.click(
      within(sheet).getByRole("button", { name: "Remover Pizza" }),
    );
    await user.click(
      within(sheet).getByRole("button", { name: "Remover Suco" }),
    );
    expect(within(sheet).getByText("Seu carrinho está vazio.")).toBeVisible();
    expect(
      within(sheet).getByText("Escolha um prato para começar um pedido."),
    ).toBeVisible();
    expect(
      sheet.querySelector('img[src$="illustrations/empty-cart.webp"]'),
    ).not.toBeNull();
    expect(
      within(sheet).queryByRole("link", { name: "Finalizar pedido" }),
    ).not.toBeInTheDocument();
  });
});
