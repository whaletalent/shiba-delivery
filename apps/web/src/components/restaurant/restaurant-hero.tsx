import { Link } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { toCityKey } from "@shiba/shared";
import { Arch } from "@/components/common/arch";
import { Stamp } from "@/components/common/stamp";
import type { RestaurantDetail } from "@/components/restaurant/types";
import { formatBRL } from "@/lib/format";
import { imageUrl } from "@/lib/image";

/** Arch cover with the open/closed stamp, back link, name and fact pills. */
export function RestaurantHero({
  restaurant: r,
}: {
  restaurant: RestaurantDetail;
}) {
  const { t, i18n } = useTranslation();
  return (
    <section className="top" data-closed={!r.open}>
      <Arch>
        <img src={imageUrl(r.image)} alt="" />
        {r.open ? (
          <Stamp tone="ramune">{t("restaurant.openNow")}</Stamp>
        ) : (
          <Stamp>{t("restaurants.closed")}</Stamp>
        )}
      </Arch>
      <div>
        <Link
          to="/restaurants"
          search={{ city: toCityKey(r.city) }}
          className="crumb"
        >
          <span aria-hidden="true">←</span>
          {t("restaurants.titleIn", { city: r.city })}
        </Link>
        <h1 className="d">{r.name}</h1>
        {r.description && <p className="desc">{r.description}</p>}
        <ul className="facts">
          <li className="fact">{r.category.title}</li>
          <li className="fact">
            {r.neighborhood}, {r.city}
          </li>
          <li className="fact num">
            {r.deliveryFeeCents === 0
              ? t("restaurants.freeDelivery")
              : t("restaurants.fee", {
                  price: formatBRL(r.deliveryFeeCents, i18n.language),
                })}
          </li>
          <li className="fact fact--ramune">
            {r.rating.count === 0
              ? t("restaurants.new")
              : t("restaurant.rating", {
                  average: r.rating.average?.toFixed(1),
                  count: r.rating.count,
                })}
          </li>
        </ul>
        <address className="addr">
          {t("restaurant.address", {
            street: r.street,
            number: r.number,
            neighborhood: r.neighborhood,
            city: r.city,
            state: r.state,
          })}
        </address>
      </div>
    </section>
  );
}
