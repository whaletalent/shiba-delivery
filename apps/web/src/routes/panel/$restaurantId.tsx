import { useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { panelOrdersQuery } from "@/api/queries";
import { QueryError } from "@/components/common/query-error";
import { Reconnecting } from "@/components/common/reconnecting";
import { Stamp } from "@/components/common/stamp";
import { NotFoundState } from "@/components/common/states";
import { OrderBoard } from "@/components/panel/order-board";
import { PanelBar } from "@/components/panel/panel-bar";
import type { PanelData } from "@/components/panel/types";
import { buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { ApiError } from "@/lib/api";
import { parseRouteId } from "@/lib/route-id";
import "@/components/panel/panel.css";

export const Route = createFileRoute("/panel/$restaurantId")({
  loader: async ({ context: { queryClient }, params }) => {
    const id = parseRouteId(params.restaurantId);
    if (id === 0) return;
    // Errors stay in the query cache; the page shows them through useQuery.
    await queryClient
      .ensureQueryData(panelOrdersQuery(id))
      .catch(() => undefined);
  },
  pendingComponent: PanelPending,
  component: PanelRestaurantPage,
});

function PanelPending() {
  const id = parseRouteId(Route.useParams().restaurantId);
  return (
    <div className="pn">
      <PanelBar current={{ id }} />
      <div className="wrap pt-7">
        <PanelSkeleton />
      </div>
    </div>
  );
}

function PanelSkeleton() {
  return (
    <div className="board" aria-hidden="true">
      {[0, 1, 2, 3].map((i) => (
        <Skeleton key={i} className="h-64 rounded-[var(--radius-lg)]" />
      ))}
    </div>
  );
}

function NotFound() {
  const { t } = useTranslation();
  return (
    <NotFoundState
      title={t("panel.notFound")}
      body={t("panel.notFoundBody")}
      action={
        <Link
          to="/panel"
          className={buttonVariants({ variant: "peach", size: "lg" })}
        >
          {t("panel.backToList")}
        </Link>
      }
    />
  );
}

function PanelRestaurantPage() {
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

  return (
    <div className="pn">
      <PanelBar current={{ id, name: query.data?.restaurant.name }} />
      {id === 0 ? (
        <div className="wrap">
          <NotFound />
        </div>
      ) : query.isPending ? (
        <div className="wrap pt-7">
          <PanelSkeleton />
        </div>
      ) : query.data ? (
        <Board
          restaurantId={id}
          data={query.data}
          reconnecting={query.isError}
        />
      ) : (
        <div className="wrap">
          {query.error instanceof ApiError && query.error.status === 404 ? (
            <NotFound />
          ) : (
            <QueryError onRetry={() => void query.refetch()} />
          )}
        </div>
      )}
    </div>
  );
}

function Board({
  restaurantId,
  data,
  reconnecting,
}: {
  restaurantId: number;
  data: PanelData;
  reconnecting: boolean;
}) {
  const { t } = useTranslation();
  return (
    <div className="wrap">
      <div className="apptitle">
        <h1 className="d">{t("panel.boardTitle")}</h1>
        <p>{t("panel.boardSubtitle")}</p>
      </div>
      {reconnecting && <Reconnecting className="mb-5" />}
      <p className="note">
        <span aria-hidden="true" className="flex-none">
          <Stamp tone="violet">!</Stamp>
        </span>
        {t("panel.demoNote")}
      </p>
      <OrderBoard restaurantId={restaurantId} orders={data.orders} />
    </div>
  );
}
