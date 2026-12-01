import type { CSSProperties } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { orderQuery, SAVED_ORDER_POLL_MS } from "@/api/queries";
import { ApiError } from "@/lib/api";
import { Arch } from "@/components/common/arch";
import { STATUS_COLOR } from "@/components/order/status";
import { formatBRL } from "@/lib/format";
import { imageUrl } from "@/lib/image";
import type { MyOrder } from "@/stores/my-orders";

/**
 * One saved order (canvas `.ord`). The browser only keeps the id, restaurant
 * name and date; photo, number, status and price come from the order itself
 * and are left out while it loads or once the API has deleted it.
 */
export function MyOrderRow({ saved }: { saved: MyOrder }) {
  const { t, i18n } = useTranslation();
  const { data, error } = useQuery(
    orderQuery(saved.publicId, SAVED_ORDER_POLL_MS),
  );
  // deleted by the 48 h cleanup: drop the cached status and price
  const gone = error instanceof ApiError && error.status === 404;
  const order = gone ? undefined : data;
  const date = new Intl.DateTimeFormat(i18n.language, {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(saved.createdAt));
  const count = order?.items.reduce((n, i) => n + i.quantity, 0) ?? 0;

  return (
    <li>
      <Link
        to="/orders/$publicId"
        params={{ publicId: saved.publicId }}
        className="ord lift"
      >
        <Arch>
          {order && <img src={imageUrl(order.restaurant.image)} alt="" />}
        </Arch>
        <div>
          <h2>{order?.restaurant.name ?? saved.restaurantName}</h2>
          <p>
            {order && `${t("order.title", { number: order.number })} · `}
            {date}
            {order && ` · ${t("order.itemCount", { count })}`}
          </p>
        </div>
        {order && (
          <>
            <span
              className="badge"
              data-status={order.status}
              style={{ "--c": STATUS_COLOR[order.status] } as CSSProperties}
            >
              <i aria-hidden="true" />
              {t(`order.status.${order.status}`)}
            </span>
            <span className="ord__price num">
              {formatBRL(order.totalCents, i18n.language)}
            </span>
          </>
        )}
      </Link>
    </li>
  );
}
