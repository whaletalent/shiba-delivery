import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { ClipboardList, ShoppingCart, Store } from "lucide-react";
import { useTranslation } from "react-i18next";
import { CartSheet } from "@/components/cart/cart-sheet";
import { Button } from "@/components/ui/button";
import { LANGUAGES, type Language } from "@/i18n";
import { imageUrl } from "@/lib/image";
import { cn } from "@/lib/utils";
import { useCartStore } from "@/stores/cart";

const LANGUAGE_LABELS: Record<Language, string> = { en: "EN", "pt-BR": "PT" };

export function Header() {
  const { t, i18n } = useTranslation();
  const current = i18n.resolvedLanguage;
  const [cartOpen, setCartOpen] = useState(false);
  const count = useCartStore((s) =>
    s.items.reduce((n, i) => n + i.quantity, 0),
  );

  return (
    <header className="border-b bg-white">
      <div className="mx-auto flex h-16 max-w-5xl items-center gap-4 px-4">
        <Link to="/" aria-label={t("header.home")} className="shrink-0">
          <img
            src={imageUrl("brand/logo.webp")}
            alt="Shiba Delivery"
            className="h-9 w-auto"
          />
        </Link>
        <nav className="ml-auto flex items-center gap-1 text-sm font-medium sm:gap-3">
          {/* Icons on small screens, text from sm up; the text stays the accessible name. */}
          <Link
            to="/orders"
            className="hover:text-brand flex items-center px-2 py-1"
            activeProps={{ className: "text-brand" }}
          >
            <ClipboardList aria-hidden className="size-5 sm:hidden" />
            <span className="sr-only sm:not-sr-only">
              {t("header.myOrders")}
            </span>
          </Link>
          <Link
            to="/panel"
            className="hover:text-brand flex items-center px-2 py-1"
            activeProps={{ className: "text-brand" }}
          >
            <Store aria-hidden className="size-5 sm:hidden" />
            <span className="sr-only sm:not-sr-only">{t("header.panel")}</span>
          </Link>
          <div
            role="group"
            aria-label={t("header.language")}
            className="flex rounded-md border"
          >
            {LANGUAGES.map((lng) => (
              <Button
                key={lng}
                type="button"
                variant="ghost"
                size="sm"
                aria-pressed={current === lng}
                className={cn(
                  "h-8 rounded-none px-2 first:rounded-l-md last:rounded-r-md",
                  current === lng &&
                    "bg-brand hover:bg-brand text-white hover:text-white",
                )}
                onClick={() => void i18n.changeLanguage(lng)}
              >
                {LANGUAGE_LABELS[lng]}
              </Button>
            ))}
          </div>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="relative"
            aria-label={t("header.cart", { count })}
            onClick={() => setCartOpen(true)}
          >
            <ShoppingCart className="size-5" />
            {count > 0 && (
              <span
                aria-hidden
                className="bg-brand absolute -top-0.5 -right-0.5 flex min-w-4 items-center justify-center rounded-full px-1 text-[10px] font-bold text-white"
              >
                {count}
              </span>
            )}
          </Button>
        </nav>
        <CartSheet open={cartOpen} onOpenChange={setCartOpen} />
      </div>
    </header>
  );
}
