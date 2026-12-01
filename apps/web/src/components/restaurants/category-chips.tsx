import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { categoriesQuery } from "@/api/queries";
import { Skeleton } from "@/components/ui/skeleton";
import { imageUrl } from "@/lib/image";

type Props = {
  active?: string;
  onSelect: (slug: string | undefined) => void;
};

/** Scrollable row of category pills; pressing the active one clears it. */
export function CategoryChips({ active, onSelect }: Props) {
  const { t } = useTranslation();
  const { data, isPending } = useQuery(categoriesQuery());

  if (isPending) {
    return (
      <div className="chips" aria-hidden="true">
        {[0, 1, 2, 3, 4].map((i) => (
          <Skeleton key={i} className="h-13 w-32 shrink-0 rounded-full" />
        ))}
      </div>
    );
  }
  if (!data) return null;

  return (
    <div
      className="chips"
      role="group"
      aria-label={t("restaurants.categories")}
    >
      {data.map((c) => {
        const isActive = c.slug === active;
        return (
          <button
            key={c.id}
            type="button"
            className="chip"
            aria-pressed={isActive}
            onClick={() => onSelect(isActive ? undefined : c.slug)}
          >
            <img src={imageUrl(c.image)} alt="" />
            {c.title}
          </button>
        );
      })}
    </div>
  );
}
