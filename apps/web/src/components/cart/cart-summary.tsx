import { Trash2 } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { formatBRL } from "@/lib/format";
import {
  selectSubtotalCents,
  selectTotalCents,
  useCartStore,
} from "@/stores/cart";

export function CartSummary() {
  const { t, i18n } = useTranslation();
  const restaurant = useCartStore((s) => s.restaurant);
  const items = useCartStore((s) => s.items);
  const removeItem = useCartStore((s) => s.removeItem);
  const state = { restaurant, items };
  const money = (cents: number) => formatBRL(cents, i18n.language);

  if (items.length === 0) {
    return (
      <p className="text-muted-foreground py-6 text-center">
        {t("cart.empty")}
      </p>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      {restaurant && <p className="font-semibold">{restaurant.name}</p>}
      <ul className="flex flex-col gap-3">
        {items.map((item) => (
          <li key={item.key} className="flex items-start gap-3">
            <div className="min-w-0 flex-1">
              <p className="font-medium">
                {item.quantity}× {item.name}
              </p>
              {item.comment && (
                <p className="text-muted-foreground text-sm break-words">
                  {item.comment}
                </p>
              )}
            </div>
            <span className="text-sm">
              {money(item.priceCents * item.quantity)}
            </span>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="size-8"
              aria-label={t("cart.remove", { name: item.name })}
              onClick={() => removeItem(item.key)}
            >
              <Trash2 className="size-4" />
            </Button>
          </li>
        ))}
      </ul>
      <dl className="grid grid-cols-[1fr_auto] gap-x-4 gap-y-1 border-t pt-3 text-sm">
        <dt>{t("cart.subtotal")}</dt>
        <dd>{money(selectSubtotalCents(state))}</dd>
        <dt>{t("cart.deliveryFee")}</dt>
        <dd>
          {restaurant?.deliveryFeeCents
            ? money(restaurant.deliveryFeeCents)
            : t("restaurants.freeDelivery")}
        </dd>
        <dt className="text-base font-bold">{t("cart.total")}</dt>
        <dd className="text-base font-bold">
          {money(selectTotalCents(state))}
        </dd>
      </dl>
    </div>
  );
}
