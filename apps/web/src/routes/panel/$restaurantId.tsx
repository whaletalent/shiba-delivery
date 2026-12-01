import { useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { panelOrdersQuery } from "@/api/queries";
import { QueryError } from "@/components/common/query-error";
import { Reconnecting } from "@/components/common/reconnecting";
import { OrderBoard } from "@/components/panel/order-board";
import { Skeleton } from "@/components/ui/skeleton";
import { ApiError } from "@/lib/api";
import { parseRouteId } from "@/lib/route-id";

export const Route = createFileRoute("/panel/$restaurantId")({
  loader: async ({ context: { queryClient }, params }) => {
    const id = parseRouteId(params.restaurantId);
    if (id === 0) return;
    // Errors stay in the query cache; the page shows them through useQuery.
    await queryClient
      .ensureQueryData(panelOrdersQuery(id))
      .catch(() => undefined);
  },
  pendingComponent: () => (
    <div className="wrap py-6">
      <PanelSkeleton />
    </div>
  ),
  component: () => (
    <div className="wrap py-6">
      <PanelRestaurantPage />
    </div>
  ),
});

function PanelSkeleton() {
  return <Skeleton className="h-64 w-full" />;
}

function NotFound() {
  const { t } = useTranslation();
  return (
    <div className="flex flex-col items-center gap-3 py-10 text-center">
      <h1 className="text-2xl font-bold">{t("panel.notFound")}</h1>
      <Link to="/panel" className="text-brand font-medium underline">
        {t("panel.backToList")}
      </Link>
    </div>
  );
}

function PanelRestaurantPage() {
  const { t } = useTranslation();
  const { restaurantId } = Route.useParams();
  const id = parseRouteId(restaurantId);
  const queryClient = useQueryClient();
  const query = useQuery({
    ...panelOrdersQuery(id),
    enabled: id > 0,
    // Don't let polling overwrite an optimistic move that is still in flight.
    refetchInterval: () =>
      queryClient.isMutating({ mutationKey: ["panel-advance"] }) > 0
        ? false
        : 5000,
  });

  if (id === 0) return <NotFound />;
  if (query.isPending) return <PanelSkeleton />;
  if (!query.data) {
    return query.error instanceof ApiError && query.error.status === 404 ? (
      <NotFound />
    ) : (
      <QueryError onRetry={() => void query.refetch()} />
    );
  }

  return (
    <div className="flex flex-col gap-4">
      {query.isError && <Reconnecting />}
      <h1 className="text-2xl font-bold">{query.data.restaurant.name}</h1>
      <p className="bg-muted text-muted-foreground rounded-md px-3 py-2 text-sm">
        {t("panel.demoNote")}
      </p>
      <OrderBoard restaurantId={id} orders={query.data.orders} />
    </div>
  );
}
