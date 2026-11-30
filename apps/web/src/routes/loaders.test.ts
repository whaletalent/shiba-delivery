import { waitFor } from "@testing-library/react";
import { QueryClient } from "@tanstack/react-query";
import { createMemoryHistory, createRouter } from "@tanstack/react-router";
import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";
import { routeTree } from "@/routeTree.gen";
import { server, API_URL } from "@/test/msw";

function loadAt(path: string) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  const router = createRouter({
    routeTree,
    history: createMemoryHistory({ initialEntries: [path] }),
    context: { queryClient },
  });
  return { queryClient, load: () => router.load() };
}

describe("route loaders", () => {
  it("prefetch the restaurants list with its filters, categories and cities", async () => {
    server.use(
      http.get(`${API_URL}/restaurants`, () => HttpResponse.json([])),
      http.get(`${API_URL}/categories`, () => HttpResponse.json([])),
      http.get(`${API_URL}/cities`, () => HttpResponse.json([])),
    );
    const { queryClient, load } = loadAt(
      "/restaurants?city=sao%20paulo&q=taco",
    );
    await load();
    await waitFor(() => {
      expect(
        queryClient.getQueryData([
          "restaurants",
          { city: "sao paulo", category: undefined, q: "taco" },
        ]),
      ).toEqual([]);
      expect(queryClient.getQueryData(["categories"])).toEqual([]);
      expect(queryClient.getQueryData(["cities"])).toEqual([]);
    });
  });

  it("prefetch a restaurant", async () => {
    server.use(
      http.get(`${API_URL}/restaurants/3`, () => HttpResponse.json({ id: 3 })),
    );
    const { queryClient, load } = loadAt("/restaurants/3");
    await load();
    expect(queryClient.getQueryData(["restaurant", 3])).toEqual({ id: 3 });
  });

  it("prefetch an order", async () => {
    server.use(
      http.get(`${API_URL}/orders/abc123`, () =>
        HttpResponse.json({ publicId: "abc123" }),
      ),
    );
    const { queryClient, load } = loadAt("/orders/abc123");
    await load();
    expect(queryClient.getQueryData(["order", "abc123"])).toEqual({
      publicId: "abc123",
    });
  });

  it("prefetch the panel orders", async () => {
    server.use(
      http.get(`${API_URL}/panel/restaurants/3/orders`, () =>
        HttpResponse.json({ restaurant: { id: 3 } }),
      ),
    );
    const { queryClient, load } = loadAt("/panel/3");
    await load();
    expect(queryClient.getQueryData(["panel", 3])).toEqual({
      restaurant: { id: 3 },
    });
  });

  it("swallow loader errors so the page can render its own error state", async () => {
    server.use(
      http.get(`${API_URL}/orders/nope`, () =>
        HttpResponse.json(
          { error: { code: "not_found", message: "Order not found" } },
          { status: 404 },
        ),
      ),
    );
    const { queryClient, load } = loadAt("/orders/nope");
    await load();
    expect(queryClient.getQueryState(["order", "nope"])?.status).toBe("error");
  });

  it("skip invalid ids", async () => {
    const { queryClient, load } = loadAt("/restaurants/abc");
    await load();
    expect(queryClient.getQueryCache().getAll()).toHaveLength(0);
  });
});
