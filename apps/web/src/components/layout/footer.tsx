import { Link } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { DemoNotice } from "@/components/layout/demo-notice";
import { LANGUAGES, type Language } from "@/i18n";
import { imageUrl } from "@/lib/image";

const SOURCE_URL = "https://github.com/whaletalent/shiba-delivery";
const LANGUAGE_KEYS = {
  en: "footer.english",
  "pt-BR": "footer.portuguese",
} as const satisfies Record<Language, string>;

/**
 * Wine footer. "full" (landing) has the brand and link columns; "base" (app
 * pages) is only the demo line.
 */
export function Footer({ variant }: { variant: "full" | "base" }) {
  const { t, i18n } = useTranslation();

  const base = (
    <div className="ftr__base">
      <DemoNotice className="text-left text-sm text-inherit" />
      <span>{t("footer.copyright", { year: new Date().getFullYear() })}</span>
    </div>
  );

  if (variant === "base") {
    return (
      <footer className="ftr ftr--base">
        <div className="wrap">{base}</div>
      </footer>
    );
  }

  return (
    <footer className="ftr">
      <div className="wrap">
        <div className="ftr__grid">
          <div>
            <img
              src={imageUrl("brand/logo-text-light.svg")}
              alt="Shiba Delivery"
              className="block h-14 w-auto"
            />
            <p className="mt-4 max-w-[340px]">{t("footer.tagline")}</p>
          </div>
          <div>
            <h3>{t("footer.order")}</h3>
            <ul>
              <li>
                <Link to="/restaurants" className="ftr__link">
                  {t("header.restaurants")}
                </Link>
              </li>
              <li>
                <Link to="/orders" className="ftr__link">
                  {t("header.myOrders")}
                </Link>
              </li>
            </ul>
          </div>
          <div>
            <h3>{t("footer.kitchens")}</h3>
            <ul>
              <li>
                <Link to="/panel" className="ftr__link">
                  {t("footer.restaurantPanel")}
                </Link>
              </li>
              <li>
                <a href={SOURCE_URL} className="ftr__link">
                  {t("footer.source")}
                </a>
              </li>
            </ul>
          </div>
          <div>
            <h3>{t("footer.language")}</h3>
            <ul>
              {LANGUAGES.map((lng) => (
                <li key={lng}>
                  <button
                    type="button"
                    lang={lng}
                    className="ftr__link"
                    aria-pressed={i18n.resolvedLanguage === lng}
                    onClick={() => void i18n.changeLanguage(lng)}
                  >
                    {t(LANGUAGE_KEYS[lng])}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </div>
        {base}
      </div>
    </footer>
  );
}
