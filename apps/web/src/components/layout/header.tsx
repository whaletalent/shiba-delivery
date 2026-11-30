import { Link } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { LANGUAGES, type Language } from "@/i18n";
import { imageUrl } from "@/lib/image";
import { cn } from "@/lib/utils";

const LANGUAGE_LABELS: Record<Language, string> = { en: "EN", "pt-BR": "PT" };

export function Header() {
  const { t, i18n } = useTranslation();
  const current = i18n.resolvedLanguage;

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
          <Link
            to="/orders"
            className="hover:text-brand px-2 py-1"
            activeProps={{ className: "text-brand" }}
          >
            {t("header.myOrders")}
          </Link>
          <Link
            to="/panel"
            className="hover:text-brand px-2 py-1"
            activeProps={{ className: "text-brand" }}
          >
            {t("header.panel")}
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
        </nav>
      </div>
    </header>
  );
}
