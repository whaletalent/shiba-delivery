import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { z } from "zod";
import { restaurantQuery } from "@/api/queries";
import { QueryError } from "@/components/common/query-error";
import { Reconnecting } from "@/components/common/reconnecting";
import { MenuSection } from "@/components/restaurant/menu-section";
import { ProductDialog } from "@/components/restaurant/product-dialog";
import { ReviewsList } from "@/components/restaurant/reviews-list";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { ApiError } from "@/lib/api";
import { formatBRL } from "@/lib/format";
import { imageUrl } from "@/lib/image";
import { parseRouteId } from "@/lib/route-id";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/restaurants/$restaurantId")({
  validateSearch: z.object({ product: z.coerce.number().optional() }),
  loader: async ({ context: { queryClient }, params }) => {
    const id = parseRouteId(params.restaurantId);
    if (id === 0) return;
    // Errors stay in the query cache; the page shows them through useQuery.
    await queryClient
      .ensureQueryData(restaurantQuery(id))
      .catch(() => undefined);
  },
  pendingComponent: () => (
    <div className="wrap py-6">
      <RestaurantSkeleton />
    </div>
  ),
  component: () => (
    <div className="wrap py-6">
      <RestaurantPage />
    </div>
  ),
});

function RestaurantSkeleton() {
  return (
    <div className="flex flex-col gap-4">
      <Skeleton className="h-48 w-full" />
      <Skeleton className="h-8 w-1/2" />
      <Skeleton className="h-32 w-full" />
    </div>
  );
}

function NotFound() {
  const { t } = useTranslation();
  return (
    <div className="flex flex-col items-center gap-3 py-10 text-center">
      <h1 className="text-2xl font-bold">{t("restaurant.notFound")}</h1>
      <Link to="/restaurants" className="text-brand font-medium underline">
        {t("restaurant.backToList")}
      </Link>
    </div>
  );
}

function RestaurantPage() {
  const { t, i18n } = useTranslation();
  const { restaurantId } = Route.useParams();
  const { product: productId } = Route.useSearch();
  const navigate = useNavigate({ from: Route.fullPath });
  const id = parseRouteId(restaurantId);
  const query = useQuery({ ...restaurantQuery(id), enabled: id > 0 });

  if (id === 0) return <NotFound />;
  if (query.isPending) return <RestaurantSkeleton />;
  if (!query.data) {
    return query.error instanceof ApiError && query.error.status === 404 ? (
      <NotFound />
    ) : (
      <QueryError onRetry={() => void query.refetch()} />
    );
  }

  const r = query.data;
  const selected = r.menu
    .flatMap((m) => m.products)
    .find((p) => p.id === productId);

  return (
    <div className="flex flex-col gap-6">
      {query.isError && <Reconnecting />}
      <img
        src={imageUrl(r.image)}
        alt=""
        className={cn(
          "h-48 w-full rounded-xl object-cover sm:h-64",
          !r.open && "grayscale",
        )}
      />
      <div className="flex flex-col gap-1">
        <div className="flex items-center gap-2">
          <h1 className="text-2xl font-bold">{r.name}</h1>
          {!r.open && (
            <Badge variant="secondary">{t("restaurants.closed")}</Badge>
          )}
        </div>
        <p className="text-muted-foreground">{r.description}</p>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
          <span>{r.category.title}</span>
          {r.rating.count === 0 ? (
            <Badge variant="outline">{t("restaurants.new")}</Badge>
          ) : (
            <span>
              ★ {r.rating.average?.toFixed(1)} ({r.rating.count})
            </span>
          )}
          <span>
            {t("restaurant.deliveryFee")}:{" "}
            {r.deliveryFeeCents === 0
              ? t("restaurants.freeDelivery")
              : formatBRL(r.deliveryFeeCents, i18n.language)}
          </span>
        </div>
        <p className="text-muted-foreground text-sm">
          {t("restaurant.address", {
            street: r.street,
            number: r.number,
            neighborhood: r.neighborhood,
            city: r.city,
            state: r.state,
          })}
        </p>
      </div>
      {!r.open && (
        <p role="status" className="bg-muted rounded-lg p-3 text-sm">
          {t("restaurant.closedNotice")}
        </p>
      )}
      <MenuSection
        menu={r.menu}
        open={r.open}
        onSelect={(p) =>
          void navigate({ search: (prev) => ({ ...prev, product: p.id }) })
        }
      />
      <ReviewsList reviews={r.latestReviews} />
      <ProductDialog
        restaurant={r}
        product={r.open ? selected : undefined}
        onClose={() =>
          void navigate({
            search: (prev) => ({ ...prev, product: undefined }),
          })
        }
      />
    </div>
  );
}
