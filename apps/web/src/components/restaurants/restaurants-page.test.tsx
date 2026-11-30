import { render, screen, waitFor } from "@testing-library/react";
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
import { API_URL, server } from "@/test/msw";

const CATEGORIES = [
  {
    id: 1,
    slug: "italiana",
    title: "Italiana",
    image: "categories/italiana.webp",
  },
  {
    id: 2,
    slug: "japonesa",
    title: "Japonesa",
    image: "categories/japonesa.webp",
  },
];
const CITIES = [{ city: "São Paulo", state: "SP", key: "sao paulo" }];
const restaurant = (id: number, over: object = {}) => ({
  id,
  name: `Resto ${id}`,
  description: "d",
  open: true,
  deliveryFeeCents: 500,
  city: "São Paulo",
  state: "SP",
  neighborhood: "Centro",
  image: "restaurants/x.webp",
  category: { slug: "italiana", title: "Italiana" },
  rating: { average: 4.5, count: 12 },
  ...over,
});

let requests: URL[] = [];

function useApi(list: (url: URL) => Response | Promise<Response>) {
  server.use(
    http.get(`${API_URL}/categories`, () => HttpResponse.json(CATEGORIES)),
    http.get(`${API_URL}/cities`, () => HttpResponse.json(CITIES)),
    http.get(`${API_URL}/restaurants`, ({ request }) => {
      const url = new URL(request.url);
      requests.push(url);
      return list(url);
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
  requests = [];
});

describe("restaurants page", () => {
  it("renders restaurants for the city in the URL", async () => {
    useApi(() =>
      HttpResponse.json([
        restaurant(1),
        restaurant(2, { open: false, rating: { average: null, count: 0 } }),
      ]),
    );
    renderAt("/restaurants?city=sao%20paulo");

    expect(await screen.findByText("Resto 1")).toBeInTheDocument();
    expect(screen.getByText("★ 4.5 (12)")).toBeInTheDocument();
    expect(screen.getByText("Closed")).toBeInTheDocument();
    expect(screen.getByText("New")).toBeInTheDocument();
    expect(
      await screen.findByRole("heading", { name: "Restaurants in São Paulo" }),
    ).toBeInTheDocument();
    expect(requests[0]?.searchParams.get("city")).toBe("sao paulo");
  });

  it("selecting a category updates the URL", async () => {
    const user = userEvent.setup();
    useApi(() => HttpResponse.json([restaurant(1)]));
    const router = renderAt("/restaurants?city=sao%20paulo");

    const button = await screen.findByRole("button", { name: "Italiana" });
    await user.click(button);
    await waitFor(() =>
      expect(router.state.location.search).toEqual({
        city: "sao paulo",
        category: "italiana",
      }),
    );
    expect(button).toHaveAttribute("aria-pressed", "true");

    await user.click(button);
    await waitFor(() =>
      expect(router.state.location.search).toEqual({ city: "sao paulo" }),
    );
  });

  it("keeps the current list while a new category loads", async () => {
    const user = userEvent.setup();
    let release: () => void = () => {};
    useApi(async (url) => {
      if (url.searchParams.get("category") !== "japonesa") {
        return HttpResponse.json([restaurant(1)]);
      }
      await new Promise<void>((r) => (release = r));
      return HttpResponse.json([restaurant(2)]);
    });
    renderAt("/restaurants?city=sao%20paulo");

    expect(await screen.findByText("Resto 1")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Japonesa" }));

    await waitFor(() =>
      expect(screen.getByTestId("restaurant-list")).toHaveAttribute(
        "aria-busy",
        "true",
      ),
    );
    expect(screen.getByText("Resto 1")).toBeInTheDocument();

    release();
    expect(await screen.findByText("Resto 2")).toBeInTheDocument();
    expect(screen.getByTestId("restaurant-list")).not.toHaveAttribute(
      "aria-busy",
    );
  });

  it("debounces search into q", async () => {
    const user = userEvent.setup();
    useApi(() => HttpResponse.json([restaurant(1)]));
    const router = renderAt("/restaurants?city=sao%20paulo");

    await user.type(
      await screen.findByRole("searchbox", { name: "Search restaurants" }),
      "piz",
    );
    expect(router.state.location.search.q).toBeUndefined();
    await waitFor(() => expect(router.state.location.search.q).toBe("piz"), {
      timeout: 1500,
    });
  });

  it("shows empty state with a link to São Paulo", async () => {
    const user = userEvent.setup();
    useApi((url) =>
      HttpResponse.json(
        url.searchParams.get("city") === "sao paulo" ? [restaurant(1)] : [],
      ),
    );
    const router = renderAt("/restaurants?city=rio&category=italiana&q=x");

    await user.click(await screen.findByRole("link", { name: "São Paulo" }));
    expect(await screen.findByText("Resto 1")).toBeInTheDocument();
    expect(router.state.location.search).toEqual({ city: "sao paulo" });
  });

  it("shows retry on error", async () => {
    const user = userEvent.setup();
    // The route loader and the page's own query both hit the failing API.
    let failing = true;
    useApi(() =>
      failing
        ? HttpResponse.json(
            { error: { code: "internal", message: "boom" } },
            { status: 500 },
          )
        : HttpResponse.json([restaurant(1)]),
    );
    renderAt("/restaurants?city=sao%20paulo");

    expect(await screen.findByRole("alert")).toBeInTheDocument();
    failing = false;
    await user.click(screen.getByRole("button", { name: "Try again" }));
    expect(await screen.findByText("Resto 1")).toBeInTheDocument();
  });
});
