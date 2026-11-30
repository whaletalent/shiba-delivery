import { Link } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { formatBRL } from "@/lib/format";
import type { OrderView } from "./types";

export function OrderDetails({ order }: { order: OrderView }) {
  const { t, i18n } = useTranslation();
  const money = (cents: number) => formatBRL(cents, i18n.language);
  return (
    <section className="flex flex-col gap-3">
      <Link
        to="/restaurants/$restaurantId"
        params={{ restaurantId: String(order.restaurant.id) }}
        className="text-brand text-lg font-semibold underline"
      >
        {order.restaurant.name}
      </Link>
      <h2 className="sr-only">{t("order.items")}</h2>
      <ul className="flex flex-col gap-2">
        {order.items.map((item) => (
          <li
            key={`${item.productId}-${item.comment ?? ""}`}
            className="flex justify-between gap-3"
          >
            <span className="flex flex-col">
              <span>
                {item.quantity}× {item.name}
              </span>
              {item.comment && (
                <span className="text-muted-foreground text-sm">
                  {item.comment}
                </span>
              )}
            </span>
            <span>{money(item.unitPriceCents * item.quantity)}</span>
          </li>
        ))}
      </ul>
      <dl className="flex flex-col gap-1 border-t pt-3 text-sm">
        <div className="flex justify-between">
          <dt>{t("order.subtotal")}</dt>
          <dd>{money(order.subtotalCents)}</dd>
        </div>
        <div className="flex justify-between">
          <dt>{t("order.deliveryFee")}</dt>
          <dd>{money(order.deliveryFeeCents)}</dd>
        </div>
        <div className="flex justify-between font-bold">
          <dt>{t("order.total")}</dt>
          <dd>{money(order.totalCents)}</dd>
        </div>
      </dl>
      <p className="text-muted-foreground text-sm">
        {t("order.deliveryTo", {
          neighborhood: order.delivery.neighborhood,
          city: order.delivery.city,
        })}
      </p>
    </section>
  );
}
