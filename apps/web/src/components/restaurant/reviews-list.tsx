import { useTranslation } from "react-i18next";
import type { RestaurantDetail } from "@/components/restaurant/types";

export function ReviewsList({
  reviews,
}: {
  reviews: RestaurantDetail["latestReviews"];
}) {
  const { t, i18n } = useTranslation();
  const date = new Intl.DateTimeFormat(i18n.language, { dateStyle: "medium" });
  return (
    <section className="flex flex-col gap-3">
      <h2 className="text-xl font-bold">{t("restaurant.reviews")}</h2>
      {reviews.length === 0 ? (
        <p className="text-muted-foreground">{t("restaurant.noReviews")}</p>
      ) : (
        <ul className="flex flex-col gap-3">
          {reviews.map((r) => (
            <li key={r.id} className="bg-card rounded-xl border p-3">
              <div className="flex items-center justify-between gap-2 text-sm">
                <span className="font-semibold">{r.customerName}</span>
                <time dateTime={r.createdAt} className="text-muted-foreground">
                  {date.format(new Date(r.createdAt))}
                </time>
              </div>
              <p className="text-brand" role="img" aria-label={`${r.rating}/5`}>
                {"★".repeat(r.rating)}
                <span className="text-muted-foreground/40">
                  {"★".repeat(5 - r.rating)}
                </span>
              </p>
              {r.comment && <p className="mt-1 text-sm">{r.comment}</p>}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
