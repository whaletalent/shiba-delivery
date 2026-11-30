import { Link } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { CartSummary } from "@/components/cart/cart-summary";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { useCartStore } from "@/stores/cart";

type Props = { open: boolean; onOpenChange: (open: boolean) => void };

export function CartSheet({ open, onOpenChange }: Props) {
  const { t } = useTranslation();
  const hasItems = useCartStore((s) => s.items.length > 0);
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="flex flex-col overflow-y-auto">
        <SheetHeader>
          <SheetTitle>{t("cart.title")}</SheetTitle>
          <SheetDescription className="sr-only">
            {t("cart.description")}
          </SheetDescription>
        </SheetHeader>
        <div className="flex-1 px-4">
          <CartSummary />
        </div>
        {hasItems && (
          <SheetFooter>
            <Button
              asChild
              className="bg-brand hover:bg-brand/90 text-white"
              onClick={() => onOpenChange(false)}
            >
              <Link to="/checkout">{t("cart.checkout")}</Link>
            </Button>
          </SheetFooter>
        )}
      </SheetContent>
    </Sheet>
  );
}
