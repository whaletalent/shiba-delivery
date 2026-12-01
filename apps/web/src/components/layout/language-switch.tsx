import { useTranslation } from "react-i18next";
import { LANGUAGES, type Language } from "@/i18n";
import { cn } from "@/lib/utils";

const LANGUAGE_LABELS: Record<Language, string> = { en: "EN", "pt-BR": "PT" };

/** EN/PT pill group; each button reports its state with aria-pressed. */
export function LanguageSwitch({ className }: { className?: string }) {
  const { t, i18n } = useTranslation();
  const current = i18n.resolvedLanguage;
  return (
    <div
      className={cn("lang", className)}
      role="group"
      aria-label={t("header.language")}
    >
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
  );
}
