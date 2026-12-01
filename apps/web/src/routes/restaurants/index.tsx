import { useState } from "react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { z } from "zod";
import { toCityKey } from "@shiba/shared";
import { categoriesQuery, citiesQuery, restaurantsQuery } from "@/api/queries";
import { AddressDialog } from "@/components/address/address-dialog";
import { QueryError } from "@/components/common/query-error";
import { CategoryCarousel } from "@/components/restaurants/category-carousel";
import { RestaurantCard } from "@/components/restaurants/restaurant-card";
import { SearchBox } from "@/components/restaurants/search-box";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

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
    <div className="grid gap-3 sm:grid-cols-2">
      {[0, 1, 2, 3].map((i) => (
        <Skeleton key={i} className="h-28 w-full" />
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
  // Keep showing the previous list (dimmed) while new filters load.
  const restaurants = useQuery({
    ...restaurantsQuery({ city, category, q }),
    placeholderData: keepPreviousData,
  });

  return (
    <div className="wrap py-6">
      <div className="flex flex-col gap-5">
        <div className="flex items-center justify-between gap-3">
          <h1 className="text-2xl font-bold">
            {cityName
              ? t("restaurants.titleIn", { city: cityName })
              : t("restaurants.title")}
          </h1>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setDialogOpen(true)}
          >
            {t("restaurants.change")}
          </Button>
        </div>
        <SearchBox
          value={q ?? ""}
          onChange={(value) =>
            void navigate({
              search: (prev) => ({ ...prev, q: value || undefined }),
              replace: true,
            })
          }
        />
        <CategoryCarousel
          active={category}
          onSelect={(slug) =>
            void navigate({ search: (prev) => ({ ...prev, category: slug }) })
          }
        />
        {restaurants.isPending ? (
          <ListSkeleton />
        ) : !restaurants.data ? (
          <QueryError onRetry={() => void restaurants.refetch()} />
        ) : restaurants.data.length === 0 ? (
          <p className="text-muted-foreground py-10 text-center">
            {t("restaurants.empty")}{" "}
            <Link
              to="/restaurants"
              search={{ city: "sao paulo" }}
              className="text-brand font-medium underline"
            >
              São Paulo
            </Link>
          </p>
        ) : (
          <div
            data-testid="restaurant-list"
            aria-busy={restaurants.isPlaceholderData || undefined}
            className={cn(
              "grid gap-3 transition-opacity sm:grid-cols-2",
              restaurants.isPlaceholderData && "opacity-60",
            )}
          >
            {restaurants.data.map((r) => (
              <RestaurantCard key={r.id} restaurant={r} />
            ))}
          </div>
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
