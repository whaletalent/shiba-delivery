import { queryOptions } from "@tanstack/react-query";
import { api, ApiError, unwrap } from "@/lib/api";

export type RestaurantFilters = {
  city?: string;
  category?: string;
  q?: string;
};

export const categoriesQuery = () =>
  queryOptions({
    queryKey: ["categories"],
    queryFn: () => unwrap(api.categories.$get()),
  });

export const citiesQuery = () =>
  queryOptions({
    queryKey: ["cities"],
    queryFn: () => unwrap(api.cities.$get()),
  });

export const restaurantsQuery = (f: RestaurantFilters) =>
  queryOptions({
    queryKey: ["restaurants", f],
    queryFn: () => unwrap(api.restaurants.$get({ query: f })),
  });

export const restaurantQuery = (id: number) =>
  queryOptions({
    queryKey: ["restaurant", id],
    queryFn: () =>
      unwrap(api.restaurants[":id"].$get({ param: { id: String(id) } })),
  });

/** Order status page polling; lists of saved orders poll more slowly. */
export const ORDER_POLL_MS = 5000;
export const SAVED_ORDER_POLL_MS = 30_000;

/**
 * Polls every `pollMs` until the order is delivered or gone: a 404 means the
 * 48 h cleanup deleted it, so it never comes back.
 */
export const orderQuery = (publicId: string, pollMs = ORDER_POLL_MS) =>
  queryOptions({
    queryKey: ["order", publicId],
    queryFn: () =>
      unwrap(api.orders[":publicId"].$get({ param: { publicId } })),
    refetchInterval: (query) => {
      const { data, error } = query.state;
      if (data?.status === "delivered") return false;
      if (error instanceof ApiError && error.status === 404) return false;
      return pollMs;
    },
  });

export const panelOrdersQuery = (restaurantId: number) =>
  queryOptions({
    queryKey: ["panel", restaurantId],
    queryFn: () =>
      unwrap(
        api.panel.restaurants[":id"].orders.$get({
          param: { id: String(restaurantId) },
        }),
      ),
    refetchInterval: 5000,
  });
