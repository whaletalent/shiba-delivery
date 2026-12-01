import { ORDER_STATUSES, type OrderStatus } from "@shiba/shared";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { type CSSProperties, useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { panelOrdersQuery } from "@/api/queries";
import { STATUS_COLOR } from "@/components/order/status";
import { ApiError, api, unwrap } from "@/lib/api";
import { OrderCard } from "./order-card";
import type { PanelData, PanelOrder } from "./types";

type Props = { restaurantId: number; orders: PanelData["orders"] };
type Vars = { order: PanelOrder; next: OrderStatus };

export function OrderBoard({ restaurantId, orders }: Props) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const key = panelOrdersQuery(restaurantId).queryKey;
  const [pendingIds, setPendingIds] = useState<ReadonlySet<number>>(new Set());
  const setPending = (id: number, on: boolean) =>
    setPendingIds((prev) => {
      const s = new Set(prev);
      if (on) s.add(id);
      else s.delete(id);
      return s;
    });

  const advance = useMutation({
    mutationKey: ["panel-advance"],
    mutationFn: ({ order, next }: Vars) =>
      unwrap(
        api.panel.orders[":id"].status.$patch({
          param: { id: String(order.id) },
          json: { status: next },
        }),
      ),
    onMutate: async ({ order, next }) => {
      setPending(order.id, true);
      await queryClient.cancelQueries({ queryKey: key });
      const previous = queryClient.getQueryData<PanelData>(key);
      if (previous) {
        const moved = {
          ...order,
          status: next,
          statusChangedAt: new Date().toISOString(),
        };
        queryClient.setQueryData<PanelData>(key, {
          ...previous,
          orders: {
            ...previous.orders,
            [order.status]: previous.orders[order.status].filter(
              (o) => o.id !== order.id,
            ),
            [next]: [...previous.orders[next], moved].sort(
              (a, b) => a.createdAt.localeCompare(b.createdAt) || a.id - b.id,
            ),
          },
        });
      }
      return { previous };
    },
    onError: (err, _vars, ctx) => {
      if (ctx?.previous) queryClient.setQueryData(key, ctx.previous);
      toast.error(
        err instanceof ApiError && err.status === 409
          ? t("panel.conflict")
          : t("panel.updateFailed"),
      );
    },
    onSettled: (_data, _err, { order }) => {
      setPending(order.id, false);
      void queryClient.invalidateQueries({ queryKey: key });
    },
  });

  return (
    <div className="board">
      {ORDER_STATUSES.map((status) => (
        <section
          key={status}
          aria-labelledby={`col-${status}`}
          className="col"
          style={{ "--c": STATUS_COLOR[status] } as CSSProperties}
        >
          <h2 id={`col-${status}`} className="col__h">
            <b>
              <i aria-hidden="true" />
              {t(`order.status.${status}`)}
            </b>
            <span>{orders[status].length}</span>
          </h2>
          {orders[status].length === 0 ? (
            <p className="empty">{t("panel.empty")}</p>
          ) : (
            <ul className="cards">
              {orders[status].map((order) => (
                <OrderCard
                  key={order.id}
                  order={order}
                  pending={pendingIds.has(order.id)}
                  onAdvance={(o, next) => advance.mutate({ order: o, next })}
                />
              ))}
            </ul>
          )}
        </section>
      ))}
    </div>
  );
}
