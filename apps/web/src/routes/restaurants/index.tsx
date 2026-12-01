import { useState } from "react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { z } from "zod";
import { toCityKey } from "@shiba/shared";
import { categoriesQuery, citiesQuery, restaurantsQuery } from "@/api/queries";
import { AddressDialog } from "@/components/address/address-dialog";
import { QueryError } from "@/components/common/query-error";
import { AddressBand } from "@/components/restaurants/address-band";
import { CategoryChips } from "@/components/restaurants/category-chips";
import { EmptyList } from "@/components/restaurants/empty-list";
import { RestaurantCard } from "@/components/restaurants/restaurant-card";
import { SearchBox } from "@/components/restaurants/search-box";
import { Skeleton } from "@/components/ui/skeleton";
import "@/components/restaurants/restaurants.css";

const searchSchema = z.object({
  city: z.string().optional(),
  category: z.string().optional(),
  q: z.string().optional(),
});

export const Route = createFileRoute("/restaurants/")({
  validateSearch: searchSchema,
  loaderDeps: ({ search }) => search,
  // Starts the requests without awaiting them: search and category changes
  // re-run this loader, and awaiting would hold the page (and the search box)
  // until the API answers. The page keeps the previous list while it loads.
  // Errors stay in the query cache; the page shows them through useQuery.
  loader: ({ context: { queryClient }, deps: { city, category, q } }) => {
    const ignore = () => undefined;
    void queryClient
      .ensureQueryData(restaurantsQuery({ city, category, q }))
      .catch(ignore);
    void queryClient.ensureQueryData(categoriesQuery()).catch(ignore);
    void queryClient.ensureQueryData(citiesQuery()).catch(ignore);
  },
  component: RestaurantsPage,
});

function ListSkeleton() {
  return (
    <div className="grid" aria-hidden="true">
      {[0, 1, 2].map((i) => (
        <Skeleton key={i} className="aspect-[4/3] w-full rounded-t-full" />
      ))}
    </div>
  );
}

function RestaurantsPage() {
  const { t } = useTranslation();
  const { city, category, q } = Route.useSearch();
  const navigate = useNavigate({ from: Route.fullPath });
  const [dialogOpen, setDialogOpen] = useState(false);

  const cities = useQuery(citiesQuery());
  const cityName = cities.data?.find((c) => c.key === city)?.city;
  const categories = useQuery(categoriesQuery());
  const categoryTitle = categories.data?.find(
    (c) => c.slug === category,
  )?.title;
  // Keep showing the previous list (dimmed) while new filters load.
  const restaurants = useQuery({
    ...restaurantsQuery({ city, category, q }),
    placeholderData: keepPreviousData,
  });

  return (
    <div className="rl">
      <AddressBand
        city={city}
        cityName={cityName}
        onChange={() => setDialogOpen(true)}
      >
        <SearchBox
          value={q ?? ""}
          onChange={(value) =>
            void navigate({
              search: (prev) => ({ ...prev, q: value || undefined }),
              replace: true,
            })
          }
        />
      </AddressBand>
      <div className="wrap">
        <CategoryChips
          active={category}
          onSelect={(slug) =>
            void navigate({ search: (prev) => ({ ...prev, category: slug }) })
          }
        />
        {restaurants.isPending ? (
          <ListSkeleton />
        ) : !restaurants.data ? (
          <div className="pb-16">
            <QueryError onRetry={() => void restaurants.refetch()} />
          </div>
        ) : (
          <>
            {/* Empty lists say so in the empty state below. */}
            <p className="count" aria-live="polite">
              {restaurants.data.length > 0 && (
                <>
                  {t("restaurants.count", { count: restaurants.data.length })}
                  {categoryTitle && ` · ${categoryTitle}`}
                </>
              )}
            </p>
            <div
              className="grid"
              data-testid="restaurant-list"
              aria-busy={restaurants.isPlaceholderData || undefined}
            >
              {restaurants.data.length === 0 ? (
                <EmptyList
                  filtered={!!category || !!q}
                  onClear={() =>
                    void navigate({
                      search: (prev) => ({
                        ...prev,
                        category: undefined,
                        q: undefined,
                      }),
                    })
                  }
                />
              ) : (
                restaurants.data.map((r) => (
                  <RestaurantCard key={r.id} restaurant={r} />
                ))
              )}
            </div>
          </>
        )}
        <AddressDialog
          open={dialogOpen}
          onOpenChange={setDialogOpen}
          onSaved={(address) =>
            void navigate({
              search: (prev) => ({ ...prev, city: toCityKey(address.city) }),
            })
          }
        />
      </div>
    </div>
  );
}
