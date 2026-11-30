import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { z } from "zod";
import { toCityKey } from "@shiba/shared";
import { citiesQuery, restaurantsQuery } from "@/api/queries";
import { AddressDialog } from "@/components/address/address-dialog";
import { QueryError } from "@/components/common/query-error";
import { CategoryCarousel } from "@/components/restaurants/category-carousel";
import { RestaurantCard } from "@/components/restaurants/restaurant-card";
import { SearchBox } from "@/components/restaurants/search-box";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";

const searchSchema = z.object({
  city: z.string().optional(),
  category: z.string().optional(),
  q: z.string().optional(),
});

export const Route = createFileRoute("/restaurants/")({
  validateSearch: searchSchema,
  component: RestaurantsPage,
});

function RestaurantsPage() {
  const { t } = useTranslation();
  const { city, category, q } = Route.useSearch();
  const navigate = useNavigate({ from: Route.fullPath });
  const [dialogOpen, setDialogOpen] = useState(false);

  const cities = useQuery(citiesQuery());
  const cityName = cities.data?.find((c) => c.key === city)?.city;
  const restaurants = useQuery(restaurantsQuery({ city, category, q }));

  return (
    <div className="flex flex-col gap-5">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">
          {cityName
            ? t("restaurants.titleIn", { city: cityName })
            : t("restaurants.title")}
        </h1>
        <Button variant="outline" size="sm" onClick={() => setDialogOpen(true)}>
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
        <div className="grid gap-3 sm:grid-cols-2">
          {[0, 1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-28 w-full" />
          ))}
        </div>
      ) : restaurants.isError ? (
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
        <div className="grid gap-3 sm:grid-cols-2">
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
  );
}
