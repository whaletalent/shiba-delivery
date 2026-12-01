import { useTranslation } from "react-i18next";
import { CartCheckoutLink } from "@/components/cart/cart-checkout-link";
import { CartSummary } from "@/components/cart/cart-summary";
import { cn } from "@/lib/utils";

/** The cart beside the menu on wide screens (same store as the sheet). */
export function CartAside({ className }: { className?: string }) {
  const { t } = useTranslation();
  return (
    <aside
      aria-labelledby="cart-aside-title"
      className={cn("cartbox cartbox--aside", className)}
    >
      <h2 id="cart-aside-title" className="cartbox__title">
        {t("cart.title")}
      </h2>
      <CartSummary />
      <CartCheckoutLink />
    </aside>
  );
}
