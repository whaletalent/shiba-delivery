import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { MenuIcon, XIcon } from "lucide-react";
import { useTranslation } from "react-i18next";
import { LanguageSwitch } from "@/components/layout/language-switch";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";

/**
 * Phone navigation (canvas Mobile.dc.html `.burger`): a round button, shown
 * under 820px where `.hdr__nav` is hidden, opening a side sheet with the main
 * links and the language switch (hidden from the header under 440px). Radix
 * traps focus inside the sheet and returns it to the button; following a link
 * closes the sheet.
 */
export function MobileMenu({ isLanding }: { isLanding: boolean }) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger className="hdr__burger" aria-label={t("header.openMenu")}>
        <MenuIcon className="size-5" aria-hidden />
      </SheetTrigger>
      <SheetContent
        side="right"
        showCloseButton={false}
        aria-describedby={undefined}
        className="menubox bg-surface-alt gap-0 overflow-y-auto rounded-l-[28px] border-0 p-5 pt-4 sm:max-w-[420px]"
      >
        <SheetHeader className="flex-row items-center justify-between gap-3 p-0">
          <SheetTitle className="menubox__title text-ink m-0 font-normal">
            {t("header.menu")}
          </SheetTitle>
          <SheetClose className="text-ink grid size-11 shrink-0 cursor-pointer place-items-center rounded-full border-2 border-current transition-transform active:scale-[.97]">
            <XIcon className="size-5" aria-hidden />
            <span className="sr-only">{t("common.close")}</span>
          </SheetClose>
        </SheetHeader>
        <nav className="menubox__nav" aria-label={t("header.menuNav")}>
          <Link to="/restaurants" onClick={close}>
            {t("header.restaurants")}
          </Link>
          {isLanding && (
            <Link
              to="/"
              hash="how"
              activeOptions={{ includeHash: true }}
              activeProps={{ "aria-current": undefined }}
              onClick={close}
            >
              {t("header.howItWorks")}
            </Link>
          )}
          <Link to="/orders" onClick={close}>
            {t("header.myOrders")}
          </Link>
          <Link to="/panel" onClick={close}>
            {t("header.forRestaurants")}
          </Link>
        </nav>
        <LanguageSwitch className="menubox__lang" />
      </SheetContent>
    </Sheet>
  );
}
