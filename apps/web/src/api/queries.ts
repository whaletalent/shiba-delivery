import { queryOptions } from "@tanstack/react-query";
import { api, unwrap } from "@/lib/api";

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

export const orderQuery = (publicId: string) =>
  queryOptions({
    queryKey: ["order", publicId],
    queryFn: () =>
      unwrap(api.orders[":publicId"].$get({ param: { publicId } })),
    refetchInterval: (query) =>
      query.state.data?.status === "delivered" ? false : 5000,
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
