import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  createMemoryHistory,
  createRouter,
  RouterProvider,
} from "@tanstack/react-router";
import { afterEach, describe, expect, it } from "vitest";
import i18n from "@/i18n";
import { routeTree } from "@/routeTree.gen";
import { useCartStore } from "@/stores/cart";

afterEach(async () => {
  await i18n.changeLanguage("en");
  useCartStore.setState({ restaurant: null, items: [] });
});

function renderApp(path: string) {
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
}

const header = async () => {
  await screen.findByRole("link", { name: "Shiba Delivery home" });
  return within(screen.getByRole("banner"));
};

describe("header", () => {
  it("renders the logo link, the main nav, the language group and the cart", async () => {
    renderApp("/orders");
    const h = await header();

    const logo = h.getByRole("link", { name: "Shiba Delivery home" });
    expect(logo).toHaveAttribute("href", "/");
    expect(within(logo).getByRole("img", { name: "Shiba Delivery" }));

    const nav = h.getByRole("navigation", { name: "Main" });
    const links = within(nav).getAllByRole("link");
    expect(links.map((l) => [l.textContent, l.getAttribute("href")])).toEqual([
      ["Restaurants", "/restaurants"],
      ["My orders", "/orders"],
      ["For restaurants", "/panel"],
    ]);
    expect(
      within(nav).getByRole("link", { name: "My orders" }),
    ).toHaveAttribute("aria-current", "page");
    expect(
      within(nav).getByRole("link", { name: "Restaurants" }),
    ).not.toHaveAttribute("aria-current");

    const lang = h.getByRole("group", { name: "Language" });
    expect(within(lang).getByRole("button", { name: "EN" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    expect(within(lang).getByRole("button", { name: "PT" })).toHaveAttribute(
      "aria-pressed",
      "false",
    );

    const cart = h.getByRole("button", { name: "Cart (0 items)" });
    expect(cart).toHaveTextContent("Cart0");
  });

  it("shows the cart count and opens the cart sheet", async () => {
    const user = userEvent.setup();
    useCartStore.setState({
      restaurant: { id: 1, name: "Resto", deliveryFeeCents: 500 },
      items: [
        {
          key: "1",
          productId: 1,
          name: "Pizza",
          description: "",
          priceCents: 2500,
          image: "x",
          quantity: 2,
        },
      ],
    });
    renderApp("/orders");
    const h = await header();

    const cart = h.getByRole("button", { name: "Cart (2 items)" });
    expect(cart).toHaveTextContent("2");
    await user.click(cart);
    expect(
      await screen.findByRole("dialog", { name: "Your cart" }),
    ).toBeInTheDocument();
  });

  it("switches the language and updates the header strings", async () => {
    const user = userEvent.setup();
    renderApp("/orders");
    const h = await header();

    await user.click(h.getByRole("button", { name: "PT" }));

    const nav = h.getByRole("navigation", { name: "Principal" });
    expect(
      within(nav)
        .getAllByRole("link")
        .map((l) => l.textContent),
    ).toEqual(["Restaurantes", "Meus pedidos", "Para restaurantes"]);
    expect(h.getByRole("button", { name: "PT" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    expect(
      h.getByRole("button", { name: "Carrinho (0 item)" }),
    ).toBeInTheDocument();
  });
});

describe("mobile menu", () => {
  it("opens a focus-trapped sheet with the main links and closes on navigation", async () => {
    const user = userEvent.setup();
    renderApp("/restaurants");
    const h = await header();

    const burger = h.getByRole("button", { name: "Open menu" });
    await user.click(burger);
    const dialog = await screen.findByRole("dialog", { name: "Menu" });
    const nav = within(dialog).getByRole("navigation", { name: "Menu" });
    expect(
      within(nav)
        .getAllByRole("link")
        .map((l) => [l.textContent, l.getAttribute("href")]),
    ).toEqual([
      ["Restaurants", "/restaurants"],
      ["My orders", "/orders"],
      ["For restaurants", "/panel"],
    ]);
    expect(
      within(nav).getByRole("link", { name: "Restaurants" }),
    ).toHaveAttribute("aria-current", "page");

    // Focus starts inside the sheet and Tab keeps it there.
    expect(dialog).toContainElement(document.activeElement as HTMLElement);
    for (let i = 0; i < 6; i++) {
      await user.tab();
      expect(dialog).toContainElement(document.activeElement as HTMLElement);
    }

    // The language switch is in the sheet too (the header hides it on small phones).
    expect(
      within(dialog).getByRole("group", { name: "Language" }),
    ).toBeInTheDocument();

    await user.click(within(nav).getByRole("link", { name: "My orders" }));
    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
    );
    expect(
      await screen.findByRole("heading", { level: 1, name: /my orders/i }),
    ).toBeInTheDocument();
  });

  it("adds How it works on the landing and switches the language from the sheet", async () => {
    const user = userEvent.setup();
    renderApp("/");
    const h = await header();

    await user.click(h.getByRole("button", { name: "Open menu" }));
    let dialog = await screen.findByRole("dialog", { name: "Menu" });
    await user.click(within(dialog).getByRole("button", { name: "PT" }));
    expect(within(dialog).getByRole("button", { name: "PT" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    await user.keyboard("{Escape}");
    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
    );

    await user.click(h.getByRole("button", { name: "Abrir menu" }));
    dialog = await screen.findByRole("dialog", { name: "Menu" });
    expect(
      within(dialog)
        .getAllByRole("link")
        .map((l) => l.textContent),
    ).toEqual([
      "Restaurantes",
      "Como funciona",
      "Meus pedidos",
      "Para restaurantes",
    ]);

    await user.keyboard("{Escape}");
    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
    );
    expect(h.getByRole("button", { name: "Abrir menu" })).toHaveFocus();
  });
});

describe("footer", () => {
  it("is the full footer on the landing page", async () => {
    renderApp("/");
    const footer = within(await screen.findByRole("contentinfo"));
    expect(footer.getByRole("img", { name: "Shiba Delivery" })).toHaveAttribute(
      "src",
      expect.stringContaining("brand/logo-text-light.svg"),
    );
    expect(
      footer.getByRole("link", { name: "Restaurant panel" }),
    ).toHaveAttribute("href", "/panel");
    expect(footer.getByText(/deleted after 48 hours/)).toBeInTheDocument();
  });

  it("is the single demo line on app pages", async () => {
    renderApp("/orders");
    const footer = within(await screen.findByRole("contentinfo"));
    expect(footer.getByText(/deleted after 48 hours/)).toBeInTheDocument();
    expect(footer.queryByRole("link")).not.toBeInTheDocument();
  });
});

describe("not found page", () => {
  it("shows the 404 box inside the layout and follows the language", async () => {
    renderApp("/nowhere");
    expect(
      await screen.findByRole("heading", {
        level: 1,
        name: "This page took another road",
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Back to the start" }),
    ).toHaveAttribute("href", "/");
    expect(screen.getByRole("banner")).toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "PT" }));
    expect(
      await screen.findByRole("heading", {
        name: "Esta página pegou outro caminho",
      }),
    ).toBeInTheDocument();
  });
});
