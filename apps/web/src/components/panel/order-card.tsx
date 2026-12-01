import { type OrderStatus, nextStatus } from "@shiba/shared";
import { useTranslation } from "react-i18next";
import { formatBRL } from "@/lib/format";
import { useNow } from "@/lib/use-now";
import type { PanelOrder } from "./types";

type Props = {
  order: PanelOrder;
  pending: boolean;
  onAdvance: (order: PanelOrder, next: OrderStatus) => void;
};

/** Ticket on the board: number, age, customer, items, total, move button. */
export function OrderCard({ order, pending, onAdvance }: Props) {
  const { t, i18n } = useTranslation();
  const next = nextStatus(order.status);
  // Polls often return identical data, so tick on our own to keep this fresh.
  const now = useNow(30_000);
  const minutes = Math.max(
    0,
    Math.floor((now - new Date(order.statusChangedAt).getTime()) / 60000),
  );

  return (
    <li className="card">
      <div className="card__top">
        <b>#{order.number}</b>
        <span>
          {minutes < 1
            ? t("panel.now")
            : t("panel.minutes", { count: minutes })}
        </span>
      </div>
      <p className="card__who">
        {order.customerFirstName} · {order.neighborhood}
      </p>
      <ul className="card__items">
        {order.items.map((item, i) => (
          <li key={i}>
            {item.quantity}× {item.name}
            {item.comment && <small>{item.comment}</small>}
          </li>
        ))}
      </ul>
      <div className="card__foot">
        <b className="num">{formatBRL(order.totalCents, i18n.language)}</b>
        {next && (
          <button
            type="button"
            className="mv"
            disabled={pending}
            onClick={() => onAdvance(order, next)}
          >
            {t("panel.moveTo", { status: t(`order.status.${next}`) })}
          </button>
        )}
      </div>
    </li>
  );
}
