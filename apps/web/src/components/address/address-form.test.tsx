import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  createMemoryHistory,
  createRouter,
  RouterProvider,
} from "@tanstack/react-router";
import { http, HttpResponse } from "msw";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { routeTree } from "@/routeTree.gen";
import { useAddressStore } from "@/stores/address";
import { API_URL, server } from "@/test/msw";
import { AddressForm } from "./address-form";

const CITIES = [
  { city: "Rio de Janeiro", state: "RJ", key: "rio de janeiro" },
  { city: "São Paulo", state: "SP", key: "sao paulo" },
];

function useCities() {
  server.use(http.get(`${API_URL}/cities`, () => HttpResponse.json(CITIES)));
}

function newClient() {
  return new QueryClient({ defaultOptions: { queries: { retry: false } } });
}

beforeEach(() => {
  window.scrollTo = vi.fn();
  localStorage.clear();
  useAddressStore.setState({ address: null });
  useCities();
});

describe("AddressForm", () => {
  it("preselects São Paulo", async () => {
    render(
      <QueryClientProvider client={newClient()}>
        <AddressForm onSaved={() => {}} />
      </QueryClientProvider>,
    );
    const city = screen.getByRole("combobox", { name: "City" });
    await waitFor(() => expect(city).toHaveTextContent("São Paulo - SP"));
  });

  it("starts from a made-up São Paulo address when none is saved", async () => {
    render(
      <QueryClientProvider client={newClient()}>
        <AddressForm onSaved={() => {}} />
      </QueryClientProvider>,
    );
    expect(screen.getByLabelText("Neighborhood")).toHaveValue("Pinheiros");
    expect(screen.getByLabelText("Street")).toHaveValue("Rua dos Pinheiros");
    expect(screen.getByLabelText("Number")).toHaveValue("100");
    expect(screen.getByLabelText("ZIP code (CEP)")).toHaveValue("05422-001");
  });

  it("starts empty for Rio de Janeiro", () => {
    render(
      <QueryClientProvider client={newClient()}>
        <AddressForm
          onSaved={() => {}}
          defaultCity={{ city: "Rio de Janeiro", state: "RJ" }}
        />
      </QueryClientProvider>,
    );
    expect(screen.getByLabelText("Street")).toHaveValue("");
  });

  it("does not keep a saved street when another city is chosen", () => {
    useAddressStore.setState({
      address: {
        state: "SP",
        city: "São Paulo",
        neighborhood: "Brás",
        street: "Rua A",
        number: "10",
        cep: "01000-000",
      },
    });
    render(
      <QueryClientProvider client={newClient()}>
        <AddressForm
          onSaved={() => {}}
          defaultCity={{ city: "Rio de Janeiro", state: "RJ" }}
        />
      </QueryClientProvider>,
    );
    expect(screen.getByLabelText("Street")).toHaveValue("");
    expect(screen.getByLabelText("ZIP code (CEP)")).toHaveValue("");
  });

  it("shows a validation error for an invalid CEP", async () => {
    const user = userEvent.setup();
    const onSaved = vi.fn();
    render(
      <QueryClientProvider client={newClient()}>
        <AddressForm onSaved={onSaved} />
      </QueryClientProvider>,
    );
    await user.clear(screen.getByLabelText("ZIP code (CEP)"));
    await user.type(screen.getByLabelText("ZIP code (CEP)"), "123");
    await user.click(screen.getByRole("button", { name: "Save address" }));

    expect(await screen.findByText(/Enter a valid CEP/)).toBeInTheDocument();
    expect(onSaved).not.toHaveBeenCalled();
    expect(useAddressStore.getState().address).toBeNull();
  });

  it("saves and navigates to restaurants with the city key", async () => {
    const user = userEvent.setup();
    const router = createRouter({
      routeTree,
      history: createMemoryHistory({ initialEntries: ["/"] }),
      context: { queryClient: newClient() },
    });
    render(
      <QueryClientProvider client={router.options.context.queryClient}>
        <RouterProvider router={router} />
      </QueryClientProvider>,
    );
    await user.click(
      await screen.findByRole("button", { name: "Find restaurants" }),
    );
    const fields = {
      Neighborhood: "Centro",
      Street: "Rua A",
      Number: "10",
      "ZIP code (CEP)": "01000-000",
    };
    for (const [label, value] of Object.entries(fields)) {
      const input = await screen.findByLabelText(label);
      await user.clear(input);
      await user.type(input, value);
    }
    await user.click(screen.getByRole("button", { name: "Save address" }));

    await waitFor(() =>
      expect(router.state.location.pathname).toBe("/restaurants"),
    );
    expect(router.state.location.search).toEqual({ city: "sao paulo" });
    expect(useAddressStore.getState().address).toEqual({
      state: "SP",
      city: "São Paulo",
      neighborhood: "Centro",
      street: "Rua A",
      number: "10",
      cep: "01000-000",
    });
  });
});
