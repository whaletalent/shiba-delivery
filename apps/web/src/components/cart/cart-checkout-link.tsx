import { Link } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useCartStore } from "@/stores/cart";

/** Red "Checkout" pill under the cart; nothing while the cart is empty. */
export function CartCheckoutLink({ onClick }: { onClick?: () => void }) {
  const { t } = useTranslation();
  const hasItems = useCartStore((s) => s.items.length > 0);
  if (!hasItems) return null;
  return (
    <Link
      to="/checkout"
      onClick={onClick}
      className={cn(
        buttonVariants({ variant: "shu", size: "lg" }),
        "cartbox__go",
      )}
    >
      {t("cart.checkout")}
    </Link>
  );
}
