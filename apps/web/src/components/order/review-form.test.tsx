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
import i18n from "@/i18n";
import { routeTree } from "@/routeTree.gen";
import { server, API_URL } from "@/test/msw";

const baseOrder = {
  publicId: "abc123",
  number: 42,
  status: "delivered",
  createdAt: "2026-11-30T12:00:00.000Z",
  statusChangedAt: "2026-11-30T12:05:00.000Z",
  restaurant: { id: 3, name: "Los Sombreros", image: "x" },
  items: [
    {
      productId: 7,
      name: "Taco",
      quantity: 2,
      comment: null,
      unitPriceCents: 1900,
    },
  ],
  subtotalCents: 3800,
  deliveryFeeCents: 500,
  totalCents: 4300,
  delivery: { city: "São Paulo", neighborhood: "Brás" },
  review: null as null | {
    rating: number;
    comment: string | null;
    createdAt: string;
  },
};

const existing = {
  rating: 4,
  comment: "Great tacos",
  createdAt: "2026-11-30T13:00:00.000Z",
};

beforeEach(async () => {
  await i18n.changeLanguage("en");
});

function renderOrder() {
  const router = createRouter({
    routeTree,
    history: createMemoryHistory({ initialEntries: ["/orders/abc123"] }),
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

describe("review form", () => {
  it("is hidden until delivered", async () => {
    server.use(
      http.get(`${API_URL}/orders/abc123`, () =>
        HttpResponse.json({ ...baseOrder, status: "preparing" }),
      ),
    );
    renderOrder();
    expect(
      await screen.findByRole("heading", {
        name: "Rate your meal once it arrives",
      }),
    ).toBeInTheDocument();
    expect(screen.queryByRole("radiogroup")).toBeNull();
    expect(screen.queryByRole("button", { name: "Submit review" })).toBeNull();
  });

  it("requires a rating", async () => {
    let posted = 0;
    server.use(
      http.get(`${API_URL}/orders/abc123`, () => HttpResponse.json(baseOrder)),
      http.post(`${API_URL}/orders/abc123/review`, () => {
        posted++;
        return HttpResponse.json(existing, { status: 201 });
      }),
    );
    renderOrder();
    const user = userEvent.setup();
    await user.click(
      await screen.findByRole("button", { name: "Submit review" }),
    );
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Choose a rating from 1 to 5 stars.",
    );
    expect(posted).toBe(0);
    await user.click(screen.getByRole("radio", { name: "4 stars" }));
    await waitFor(() =>
      expect(
        screen.queryByText("Choose a rating from 1 to 5 stars."),
      ).not.toBeInTheDocument(),
    );
  });

  it("submits and shows the review", async () => {
    let review: typeof baseOrder.review = null;
    let body: unknown;
    server.use(
      http.get(`${API_URL}/orders/abc123`, () =>
        HttpResponse.json({ ...baseOrder, review }),
      ),
      http.post(`${API_URL}/orders/abc123/review`, async ({ request }) => {
        body = await request.json();
        review = existing;
        return HttpResponse.json(existing, { status: 201 });
      }),
    );
    renderOrder();
    const user = userEvent.setup();
    expect(await screen.findByRole("radiogroup")).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "How was Los Sombreros?" }),
    ).toBeInTheDocument();
    expect(screen.getAllByRole("radio")).toHaveLength(5);
    await user.click(screen.getByRole("radio", { name: "4 stars" }));
    await user.type(screen.getByLabelText("Comment (optional)"), "Great tacos");
    await user.click(screen.getByRole("button", { name: "Submit review" }));
    expect(
      await screen.findByRole("heading", { name: "Thanks for your review" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Great tacos")).toBeInTheDocument();
    expect(screen.getByRole("img", { name: "4 stars" })).toBeInTheDocument();
    expect(body).toEqual({ rating: 4, comment: "Great tacos" });
    expect(screen.queryByRole("button", { name: "Submit review" })).toBeNull();
  });

  it("shows already reviewed error gracefully", async () => {
    let review: typeof baseOrder.review = null;
    server.use(
      http.get(`${API_URL}/orders/abc123`, () =>
        HttpResponse.json({ ...baseOrder, review }),
      ),
      http.post(`${API_URL}/orders/abc123/review`, () => {
        review = existing;
        return HttpResponse.json(
          { error: { code: "already_reviewed", message: "x" } },
          { status: 409 },
        );
      }),
    );
    renderOrder();
    const user = userEvent.setup();
    await user.click(await screen.findByRole("radio", { name: "5 stars" }));
    await user.click(screen.getByRole("button", { name: "Submit review" }));
    await waitFor(() =>
      expect(screen.getByText("Thanks for your review")).toBeInTheDocument(),
    );
    expect(screen.getByText("Great tacos")).toBeInTheDocument();
    expect(screen.queryByRole("alert")).toBeNull();
  });
});
