import { useTranslation } from "react-i18next";
import { Stars } from "@/components/common/stars";
import type { RestaurantDetail } from "@/components/restaurant/types";

/** Latest reviews as peach cards, with a decorative Japanese subtitle. */
export function ReviewsList({
  reviews,
}: {
  reviews: RestaurantDetail["latestReviews"];
}) {
  const { t, i18n } = useTranslation();
  const date = new Intl.DateTimeFormat(i18n.language, { dateStyle: "medium" });
  return (
    <section className="sec">
      <h2>
        {t("restaurant.reviews")} <span aria-hidden="true">レビュー</span>
      </h2>
      {reviews.length === 0 ? (
        <p className="text-ink-muted m-0">{t("restaurant.noReviews")}</p>
      ) : (
        <ul className="reviews">
          {reviews.map((r) => (
            <li key={r.id} className="rev">
              <div className="rev__head">
                <span className="min-w-0 break-words">{r.customerName}</span>
                <Stars value={r.rating} />
              </div>
              <time dateTime={r.createdAt}>
                {date.format(new Date(r.createdAt))}
              </time>
              {r.comment && <p className="rev__text">{r.comment}</p>}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
