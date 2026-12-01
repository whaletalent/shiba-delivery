import { useTranslation } from "react-i18next";
import { formatBRL } from "@/lib/format";
import { imageUrl } from "@/lib/image";
import {
  selectSubtotalCents,
  selectTotalCents,
  useCartStore,
} from "@/stores/cart";
import "@/components/cart/cart.css";

/** Cart lines, subtotal, delivery fee and total; the shiba when empty. */
export function CartSummary() {
  const { t, i18n } = useTranslation();
  const restaurant = useCartStore((s) => s.restaurant);
  const items = useCartStore((s) => s.items);
  const removeItem = useCartStore((s) => s.removeItem);
  const state = { restaurant, items };
  const money = (cents: number) => formatBRL(cents, i18n.language);

  if (items.length === 0) {
    return (
      <div className="cartbox__empty">
        <img src={imageUrl("brand/shiba.webp")} alt="" />
        <p className="font-bold">{t("cart.empty")}</p>
        <p className="text-ink-muted">{t("cart.emptyHint")}</p>
      </div>
    );
  }

  return (
    <div className="cartbox__body">
      {restaurant && (
        <p className="cartbox__from">
          {t("cart.from", { name: restaurant.name })}
        </p>
      )}
      <ul className="cartbox__lines">
        {items.map((item) => (
          <li key={item.key} className="cartbox__line">
            <span className="cartbox__q">{item.quantity}×</span>
            <span className="cartbox__name">
              {item.name}
              {item.comment && <small>{item.comment}</small>}
            </span>
            <span className="num">
              {money(item.priceCents * item.quantity)}
            </span>
            <button
              type="button"
              className="cartbox__remove"
              aria-label={t("cart.remove", { name: item.name })}
              onClick={() => removeItem(item.key)}
            >
              {t("cart.removeShort")}
            </button>
          </li>
        ))}
      </ul>
      <dl className="m-0">
        <div className="cartbox__sum">
          <dt>{t("cart.subtotal")}</dt>
          <dd className="num">{money(selectSubtotalCents(state))}</dd>
        </div>
        <div className="cartbox__sum">
          <dt>{t("cart.deliveryFee")}</dt>
          <dd className="num">
            {restaurant?.deliveryFeeCents
              ? money(restaurant.deliveryFeeCents)
              : t("restaurants.freeDelivery")}
          </dd>
        </div>
        <div className="cartbox__total">
          <dt>{t("cart.total")}</dt>
          <dd className="num">{money(selectTotalCents(state))}</dd>
        </div>
      </dl>
    </div>
  );
}
