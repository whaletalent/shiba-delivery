import { useState } from "react";
import { Link, useRouterState } from "@tanstack/react-router";
import { ShoppingBag } from "lucide-react";
import { useTranslation } from "react-i18next";
import { CartSheet } from "@/components/cart/cart-sheet";
import { MobileMenu } from "@/components/layout/mobile-menu";
import { LANGUAGES, type Language } from "@/i18n";
import { imageUrl } from "@/lib/image";
import { useCartStore } from "@/stores/cart";

const LANGUAGE_LABELS: Record<Language, string> = { en: "EN", "pt-BR": "PT" };

/**
 * Sticky header: logo, main nav (under 820px it moves into the burger menu),
 * language and cart pills.
 */
export function Header() {
  const { t, i18n } = useTranslation();
  const current = i18n.resolvedLanguage;
  const [cartOpen, setCartOpen] = useState(false);
  // "How it works" is a section of the landing, so it is linked only there.
  const isLanding = useRouterState({
    select: (s) => s.location.pathname === "/",
  });
  const count = useCartStore((s) =>
    s.items.reduce((n, i) => n + i.quantity, 0),
  );

  return (
    <header className="hdr">
      <div className="wrap hdr__in">
        <Link to="/" aria-label={t("header.home")} className="hdr__logo">
          <img src={imageUrl("brand/logo-text.svg")} alt="Shiba Delivery" />
        </Link>
        <nav className="hdr__nav" aria-label={t("header.mainNav")}>
          {/* Link marks the active route with aria-current="page". */}
          <Link to="/restaurants">{t("header.restaurants")}</Link>
          {isLanding && (
            <Link
              to="/"
              hash="how"
              activeOptions={{ includeHash: true }}
              activeProps={{ "aria-current": undefined }}
            >
              {t("header.howItWorks")}
            </Link>
          )}
          <Link to="/orders">{t("header.myOrders")}</Link>
          <Link to="/panel">{t("header.forRestaurants")}</Link>
        </nav>
        <div className="hdr__tools">
          <div className="lang" role="group" aria-label={t("header.language")}>
            {LANGUAGES.map((lng) => (
              <button
                key={lng}
                type="button"
                aria-pressed={current === lng}
                onClick={() => void i18n.changeLanguage(lng)}
              >
                {LANGUAGE_LABELS[lng]}
              </button>
            ))}
          </div>
          <button
            type="button"
            className="cartpill"
            aria-label={t("header.cart", { count })}
            onClick={() => setCartOpen(true)}
          >
            <ShoppingBag aria-hidden className="cartpill__icon size-5" />
            <span className="cartpill__label">{t("header.cartLabel")}</span>
            <b className="num">{count}</b>
          </button>
          <MobileMenu isLanding={isLanding} />
        </div>
        <CartSheet open={cartOpen} onOpenChange={setCartOpen} />
      </div>
    </header>
  );
}
