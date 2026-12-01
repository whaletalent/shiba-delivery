import { Link } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { SummaryLines } from "@/components/cart/summary-lines";
import type { OrderView } from "./types";

/** Restaurant, delivery area, items and totals (canvas `.ticket`). */
export function OrderTicket({ order }: { order: OrderView }) {
  const { t } = useTranslation();
  return (
    <aside className="ticket" aria-labelledby="order-ticket-title">
      <h2 id="order-ticket-title">
        <Link
          to="/restaurants/$restaurantId"
          params={{ restaurantId: String(order.restaurant.id) }}
        >
          {order.restaurant.name}
        </Link>
      </h2>
      <p className="ticket__to">
        {t("order.deliveryTo", {
          neighborhood: order.delivery.neighborhood,
          city: order.delivery.city,
        })}
      </p>
      <h3 className="sr-only">{t("order.items")}</h3>
      <SummaryLines
        lines={order.items.map((item, i) => ({
          key: `${i}-${item.productId}`,
          quantity: item.quantity,
          name: item.name,
          comment: item.comment,
          totalCents: item.unitPriceCents * item.quantity,
        }))}
        subtotalCents={order.subtotalCents}
        deliveryFeeCents={order.deliveryFeeCents}
        totalCents={order.totalCents}
      />
    </aside>
  );
}
