import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { Clock } from "lucide-react";
import { useTranslation } from "react-i18next";
import { z } from "zod";
import { restaurantQuery } from "@/api/queries";
import { CartAside } from "@/components/cart/cart-aside";
import { QueryError } from "@/components/common/query-error";
import { NotFoundState } from "@/components/common/states";
import { Reconnecting } from "@/components/common/reconnecting";
import { MenuSection } from "@/components/restaurant/menu-section";
import { ProductDialog } from "@/components/restaurant/product-dialog";
import { RestaurantHero } from "@/components/restaurant/restaurant-hero";
import { ReviewsList } from "@/components/restaurant/reviews-list";
import { buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { ApiError } from "@/lib/api";
import { parseRouteId } from "@/lib/route-id";
import "@/components/restaurant/restaurant.css";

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
    <div className="rp wrap">
      <RestaurantSkeleton />
    </div>
  ),
  component: () => (
    <div className="rp wrap">
      <RestaurantPage />
    </div>
  ),
});

function RestaurantSkeleton() {
  return (
    <div className="top" aria-hidden="true">
      <Skeleton className="aspect-[5/4] w-full rounded-t-full" />
      <div className="flex flex-col gap-4">
        <Skeleton className="h-16 w-3/4" />
        <Skeleton className="h-20 w-full" />
        <Skeleton className="h-10 w-1/2 rounded-full" />
      </div>
    </div>
  );
}

function NotFound() {
  const { t } = useTranslation();
  return (
    <NotFoundState
      title={t("restaurant.notFound")}
      body={t("restaurant.notFoundBody")}
      action={
        <Link
          to="/restaurants"
          className={buttonVariants({ variant: "peach", size: "lg" })}
        >
          {t("restaurant.backToList")}
        </Link>
      }
    />
  );
}

function RestaurantPage() {
  const { t } = useTranslation();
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
      <div className="py-16">
        <QueryError onRetry={() => void query.refetch()} />
      </div>
    );
  }

  const r = query.data;
  const selected = r.menu
    .flatMap((m) => m.products)
    .find((p) => p.id === productId);

  return (
    <>
      {query.isError && (
        <div className="pt-4">
          <Reconnecting />
        </div>
      )}
      <RestaurantHero restaurant={r} />
      {!r.open && (
        <p role="status" className="ban">
          <Clock aria-hidden className="size-[22px]" />
          {t("restaurant.closedNotice")}
        </p>
      )}
      <div className="layout">
        <div>
          <MenuSection
            menu={r.menu}
            category={r.category.slug}
            open={r.open}
            onSelect={(p) =>
              void navigate({ search: (prev) => ({ ...prev, product: p.id }) })
            }
          />
          <ReviewsList reviews={r.latestReviews} />
        </div>
        <CartAside className="cart-aside" />
      </div>
      <ProductDialog
        restaurant={r}
        product={r.open ? selected : undefined}
        onClose={() =>
          void navigate({
            search: (prev) => ({ ...prev, product: undefined }),
          })
        }
      />
    </>
  );
}
