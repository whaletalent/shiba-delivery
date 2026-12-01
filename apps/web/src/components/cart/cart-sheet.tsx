import { XIcon } from "lucide-react";
import { useTranslation } from "react-i18next";
import { CartCheckoutLink } from "@/components/cart/cart-checkout-link";
import { CartSummary } from "@/components/cart/cart-summary";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { useMediaQuery } from "@/lib/use-media-query";
import { cn } from "@/lib/utils";

type Props = { open: boolean; onOpenChange: (open: boolean) => void };

/** Header cart: a side panel on wide screens, a bottom sheet on phones. */
export function CartSheet({ open, onOpenChange }: Props) {
  const { t } = useTranslation();
  const phone = useMediaQuery("(max-width: 820px)");
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side={phone ? "bottom" : "right"}
        showCloseButton={false}
        className={cn(
          "cartbox bg-surface-alt gap-0 overflow-y-auto border-0 p-5 pt-3",
          phone
            ? "max-h-[85dvh] rounded-t-[28px] shadow-[0_-12px_32px_rgba(61,0,32,0.18)]"
            : "rounded-l-[28px] sm:max-w-[420px]",
        )}
      >
        {phone && <div className="cartbox__grab" aria-hidden="true" />}
        <SheetHeader className="flex-row items-center justify-between gap-3 p-0">
          <SheetTitle className="cartbox__title text-ink m-0 font-normal">
            {t("cart.title")}
          </SheetTitle>
          <SheetClose className="text-ink grid size-11 shrink-0 cursor-pointer place-items-center rounded-full border-2 border-current transition-transform active:scale-[.97]">
            <XIcon className="size-5" aria-hidden />
            <span className="sr-only">{t("common.close")}</span>
          </SheetClose>
        </SheetHeader>
        <SheetDescription className="sr-only">
          {t("cart.description")}
        </SheetDescription>
        <CartSummary />
        <CartCheckoutLink onClick={() => onOpenChange(false)} />
      </SheetContent>
    </Sheet>
  );
}
