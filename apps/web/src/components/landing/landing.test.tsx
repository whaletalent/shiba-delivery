import { act, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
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
import { useAddressStore } from "@/stores/address";
import { API_URL, server } from "@/test/msw";

const CITIES = [
  { city: "Rio de Janeiro", state: "RJ", key: "rio de janeiro" },
  { city: "São Paulo", state: "SP", key: "sao paulo" },
];
const CATEGORIES = [
  { id: 1, slug: "mexicana", title: "Mexicana", image: "categories/m.webp" },
  { id: 2, slug: "vegana", title: "Vegana", image: "categories/v.webp" },
  { id: 3, slug: "peruana", title: "Peruana", image: "categories/p.webp" },
];
const restaurant = (
  id: number,
  name: string,
  city: string,
  slug: string,
  deliveryFeeCents: number,
) => ({
  id,
  name,
  description: "d",
  open: true,
  deliveryFeeCents,
  city,
  state: city === "São Paulo" ? "SP" : "RJ",
  neighborhood: "Centro",
  image: "restaurants/x.webp",
  category: { slug, title: slug },
  rating: { average: null, count: 0 },
});
const RESTAURANTS = [
  { ...restaurant(4, "Bravo", "São Paulo", "mexicana", 600), open: false },
  restaurant(1, "Los Sombreros", "São Paulo", "mexicana", 550),
  {
    ...restaurant(2, "Ola Que Tal", "São Paulo", "mexicana", 350),
    rating: { average: 4.5, count: 3 },
  },
  restaurant(5, "Okuyamah", "São Paulo", "mexicana", 700),
  restaurant(3, "Club Life", "Rio de Janeiro", "vegana", 830),
];

function useApi() {
  server.use(
    http.get(`${API_URL}/cities`, () => HttpResponse.json(CITIES)),
    http.get(`${API_URL}/categories`, () => HttpResponse.json(CATEGORIES)),
    http.get(`${API_URL}/restaurants`, () => HttpResponse.json(RESTAURANTS)),
  );
}

function renderLanding() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  const router = createRouter({
    routeTree,
    history: createMemoryHistory({ initialEntries: ["/"] }),
    context: { queryClient },
  });
  render(
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  );
  return router;
}

beforeEach(() => {
  localStorage.clear();
  useAddressStore.setState({ address: null });
  useApi();
});

afterEach(async () => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  await i18n.changeLanguage("en");
});

describe("landing page", () => {
  it("renders the headline, the layered shiba, the city picker and the CTA", async () => {
    renderLanding();
    expect(
      await screen.findByRole("heading", {
        level: 1,
        name: "Ramen, tacos and sushi from São Paulo and Rio, at your door.",
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("img", { name: /A shiba inu with its tongue out/ }),
    ).toBeInTheDocument();

    const picker = await screen.findByRole("group", { name: "City" });
    const sp = within(picker).getByRole("button", { name: /São Paulo/ });
    const rj = within(picker).getByRole("button", { name: /Rio de Janeiro/ });
    expect(sp).toHaveAttribute("aria-pressed", "true");
    expect(rj).toHaveAttribute("aria-pressed", "false");
    await waitFor(() => expect(sp).toHaveTextContent("4 restaurants"));
    expect(rj).toHaveTextContent("1 restaurant");
    expect(
      screen.getByText(/^Delivery fees from R\$\s?3\.50$/),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Find restaurants" }),
    ).toBeInTheDocument();
  });

  it("opens the address dialog with the picked city and goes to its restaurants", async () => {
    const user = userEvent.setup();
    const router = renderLanding();
    const picker = await screen.findByRole("group", { name: "City" });
    await user.click(
      within(picker).getByRole("button", { name: /Rio de Janeiro/ }),
    );
    expect(
      within(picker).getByRole("button", { name: /Rio de Janeiro/ }),
    ).toHaveAttribute("aria-pressed", "true");

    await user.click(screen.getByRole("button", { name: "Find restaurants" }));
    const dialog = await screen.findByRole("dialog", {
      name: "Where should we deliver?",
    });
    expect(
      within(dialog).getByRole("combobox", { name: "City" }),
    ).toHaveTextContent("Rio de Janeiro - RJ");
    await user.type(within(dialog).getByLabelText("Neighborhood"), "Centro");
    await user.type(within(dialog).getByLabelText("Street"), "Rua A");
    await user.type(within(dialog).getByLabelText("Number"), "10");
    await user.type(
      within(dialog).getByLabelText("ZIP code (CEP)"),
      "20000-000",
    );
    await user.click(
      within(dialog).getByRole("button", { name: "Save address" }),
    );

    await waitFor(() =>
      expect(router.state.location.pathname).toBe("/restaurants"),
    );
    expect(router.state.location.search).toEqual({ city: "rio de janeiro" });
    expect(useAddressStore.getState().address).toMatchObject({
      city: "Rio de Janeiro",
      state: "RJ",
    });
  });

  it("lists cuisines with their restaurants from the API", async () => {
    renderLanding();
    expect(
      await screen.findByRole("heading", { name: "2 cuisines, 5 kitchens" }),
    ).toBeInTheDocument();
    const mexicana = screen.getByRole("link", { name: /Mexicana/ });
    expect(mexicana).toHaveTextContent(
      "Bravo, Los Sombreros, Ola Que Tal, Okuyamah",
    );
    expect(mexicana).toHaveAttribute("href", "/restaurants?category=mexicana");
    // Peruana has no restaurant, so it is left out.
    expect(
      screen.queryByRole("link", { name: /Peruana/ }),
    ).not.toBeInTheDocument();
  });

  it("advances the live order on its own and pauses", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    renderLanding();
    const progress = await screen.findByRole("list", {
      name: "Sample order progress",
    });
    const current = () =>
      progress.querySelector('[aria-current="step"]')?.textContent;
    expect(current()).toContain("Received");

    act(() => vi.advanceTimersByTime(2600));
    expect(current()).toContain("Preparing");

    await user.click(screen.getByRole("button", { name: "Pause" }));
    act(() => vi.advanceTimersByTime(2600 * 3));
    expect(current()).toContain("Preparing");
    expect(screen.getByRole("button", { name: "Play" })).toBeInTheDocument();
  });

  it("translates the new strings", async () => {
    renderLanding();
    await screen.findByRole("heading", { level: 1 });
    await act(() => i18n.changeLanguage("pt-BR"));
    expect(
      screen.getByRole("heading", {
        level: 1,
        name: "Lámen, tacos e sushi de São Paulo e do Rio, na sua porta.",
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Encontrar restaurantes" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Pausar" })).toBeInTheDocument();
  });

  it("shows how it works and links it from the header on the landing", async () => {
    renderLanding();
    const how = await screen.findByRole("region", {
      name: "Three taps to dinner",
    });
    expect(how).toHaveAttribute("id", "how");
    expect(
      within(how)
        .getAllByRole("heading", { level: 3 })
        .map((h) => h.textContent),
    ).toEqual(["Pick your city", "Fill your cart", "Shiba runs"]);
    const nav = within(screen.getByRole("navigation", { name: "Main" }));
    const link = nav.getByRole("link", { name: "How it works" });
    expect(link).toHaveAttribute("href", "/#how");
    expect(link).not.toHaveAttribute("aria-current");
  });

  it("features three restaurants of the city, open ones first", async () => {
    renderLanding();
    const featured = await screen.findByRole("region", {
      name: "Open tonight in São Paulo",
    });
    const cards = await within(featured).findAllByRole("link");
    expect(cards.map((c) => c.querySelector("h3")?.textContent)).toEqual([
      "Los Sombreros",
      "Ola Que Tal",
      "Okuyamah",
    ]);
    expect(cards[0]).toHaveAttribute("href", "/restaurants/1");
    expect(cards[0]).toHaveTextContent("New");
    expect(cards[1]).toHaveTextContent("Open");
  });

  it("teases the restaurant panel", async () => {
    renderLanding();
    const board = await screen.findByRole("region", {
      name: "Kitchens run one board",
    });
    expect(
      within(board).getByRole("link", { name: "Open the restaurant panel" }),
    ).toHaveAttribute("href", "/panel");
    expect(within(board).getByText("#1043 · Ana")).toBeInTheDocument();
  });

  it("jumps back to the start without animating", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    renderLanding();
    const progress = await screen.findByRole("list", {
      name: "Sample order progress",
    });
    const line = progress.parentElement!.querySelector(".road__line")!;
    expect(line).toHaveAttribute("data-reset", "true");
    act(() => vi.advanceTimersByTime(2600));
    expect(line).toHaveAttribute("data-reset", "false");
    act(() => vi.advanceTimersByTime(2600 * 3));
    expect(line).toHaveAttribute("data-reset", "true");
  });

  it("starts the live order paused under reduced motion", async () => {
    vi.spyOn(window, "matchMedia").mockImplementation(
      (query: string) =>
        ({
          matches: query.includes("prefers-reduced-motion"),
          // The header's cart sheet subscribes to its own query.
          addEventListener: () => {},
          removeEventListener: () => {},
        }) as unknown as MediaQueryList,
    );
    vi.useFakeTimers({ shouldAdvanceTime: true });
    renderLanding();
    const progress = await screen.findByRole("list", {
      name: "Sample order progress",
    });
    expect(screen.getByRole("button", { name: "Play" })).toBeInTheDocument();
    act(() => vi.advanceTimersByTime(2600 * 2));
    expect(
      progress.querySelector('[aria-current="step"]')?.textContent,
    ).toContain("Received");
  });
});
