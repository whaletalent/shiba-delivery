import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { formatBRL } from "@/lib/format";
import "@/components/cart/cart.css";

export type SummaryLine = {
  key: string;
  quantity: number;
  name: string;
  comment?: string | null;
  /** Price of the whole line (unit price × quantity). */
  totalCents: number;
  /** Extra control under the line, e.g. the cart's Remove button. */
  action?: ReactNode;
};

type Props = {
  lines: SummaryLine[];
  subtotalCents: number;
  deliveryFeeCents: number;
  totalCents: number;
};

/**
 * Item lines, subtotal, delivery fee and total (canvas `.line`/`.row`/
 * `.total`). Shared by the cart, the checkout summary and the order ticket.
 */
export function SummaryLines({
  lines,
  subtotalCents,
  deliveryFeeCents,
  totalCents,
}: Props) {
  const { t, i18n } = useTranslation();
  const money = (cents: number) => formatBRL(cents, i18n.language);
  return (
    <>
      <ul className="cartbox__lines">
        {lines.map((line) => (
          <li key={line.key} className="cartbox__line">
            <span className="cartbox__q">{line.quantity}×</span>
            <span className="cartbox__name">
              {line.name}
              {line.comment && <small>{line.comment}</small>}
            </span>
            <span className="num">{money(line.totalCents)}</span>
            {line.action}
          </li>
        ))}
      </ul>
      <dl className="m-0">
        <div className="cartbox__sum">
          <dt>{t("cart.subtotal")}</dt>
          <dd className="num">{money(subtotalCents)}</dd>
        </div>
        <div className="cartbox__sum">
          <dt>{t("cart.deliveryFee")}</dt>
          <dd className="num">
            {deliveryFeeCents
              ? money(deliveryFeeCents)
              : t("restaurants.freeDelivery")}
          </dd>
        </div>
        <div className="cartbox__total">
          <dt>{t("cart.total")}</dt>
          <dd className="num">{money(totalCents)}</dd>
        </div>
      </dl>
    </>
  );
}
