import { useTranslation } from "react-i18next";
import { SummaryLines } from "@/components/cart/summary-lines";
import { imageUrl } from "@/lib/image";
import {
  selectSubtotalCents,
  selectTotalCents,
  useCartStore,
} from "@/stores/cart";
import "@/components/cart/cart.css";

/**
 * Cart lines, subtotal, delivery fee and total; the shiba and its empty box
 * when empty.
 * `showFrom` adds the "From <restaurant>" line (off where a heading names it).
 */
export function CartSummary({ showFrom = true }: { showFrom?: boolean }) {
  const { t } = useTranslation();
  const restaurant = useCartStore((s) => s.restaurant);
  const items = useCartStore((s) => s.items);
  const removeItem = useCartStore((s) => s.removeItem);
  const state = { restaurant, items };

  if (items.length === 0) {
    return (
      <div className="cartbox__empty">
        <img src={imageUrl("illustrations/empty-cart.webp")} alt="" />
        <p className="font-bold">{t("cart.empty")}</p>
        <p className="text-ink-muted">{t("cart.emptyHint")}</p>
      </div>
    );
  }

  return (
    <div className="cartbox__body">
      {showFrom && restaurant && (
        <p className="cartbox__from">
          {t("cart.from", { name: restaurant.name })}
        </p>
      )}
      <SummaryLines
        lines={items.map((item) => ({
          key: item.key,
          quantity: item.quantity,
          name: item.name,
          comment: item.comment,
          totalCents: item.priceCents * item.quantity,
          action: (
            <button
              type="button"
              className="cartbox__remove"
              aria-label={t("cart.remove", { name: item.name })}
              onClick={() => removeItem(item.key)}
            >
              {t("cart.removeShort")}
            </button>
          ),
        }))}
        subtotalCents={selectSubtotalCents(state)}
        deliveryFeeCents={restaurant?.deliveryFeeCents ?? 0}
        totalCents={selectTotalCents(state)}
      />
    </div>
  );
}
