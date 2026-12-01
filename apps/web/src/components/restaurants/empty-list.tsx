import { Link } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { imageUrl } from "@/lib/image";

type Props = { filtered: boolean; onClear: () => void };

/**
 * No restaurant matches: offers to clear the search and category (when set)
 * and always links to São Paulo, the city with the most kitchens.
 */
export function EmptyList({ filtered, onClear }: Props) {
  const { t } = useTranslation();
  return (
    <div className="empty">
      <img src={imageUrl("brand/shiba.webp")} alt="" />
      <h2>{t("restaurants.emptyTitle")}</h2>
      {filtered && (
        <>
          <p>{t("restaurants.emptyBody")}</p>
          <Button variant="ink" size="lg" onClick={onClear}>
            {t("restaurants.showAll")}
          </Button>
        </>
      )}
      <p>
        {t("restaurants.empty")}{" "}
        <Link to="/restaurants" search={{ city: "sao paulo" }}>
          São Paulo
        </Link>
      </p>
    </div>
  );
}
