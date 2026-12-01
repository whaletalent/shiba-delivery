import { Link } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import type { InferResponseType } from "hono/client";
import { Arch } from "@/components/common/arch";
import { Stamp } from "@/components/common/stamp";
import type { api } from "@/lib/api";
import { formatBRL } from "@/lib/format";
import { imageUrl } from "@/lib/image";

type RestaurantSummary = InferResponseType<
  typeof api.restaurants.$get,
  200
>[number];

/** Photo card with a white panel overlapping it (home card language): stamp, name, cuisine, area, fee, rating. */
export function RestaurantCard({
  restaurant: r,
}: {
  restaurant: RestaurantSummary;
}) {
  const { t, i18n } = useTranslation();
  const isNew = r.rating.count === 0;
  return (
    <Link
      to="/restaurants/$restaurantId"
      params={{ restaurantId: String(r.id) }}
      className="ocard card lift"
      data-closed={!r.open}
    >
      {/* The stamp sits outside the arch so its rounded top cannot clip it. */}
      <div className="card__media">
        <Arch>
          <img src={imageUrl(r.image)} alt="" />
        </Arch>
        {!r.open ? (
          <Stamp>{t("restaurants.closed")}</Stamp>
        ) : isNew ? (
          <Stamp>{t("restaurants.new")}</Stamp>
        ) : (
          <Stamp tone="ramune">{t("restaurants.open")}</Stamp>
        )}
      </div>
      <div className="ocard__body">
        <h2>{r.name}</h2>
        <p className="meta">
          <span>{r.category.title}</span>
          <span>{r.neighborhood}</span>
          <span className="num">
            {r.deliveryFeeCents === 0
              ? t("restaurants.freeDelivery")
              : t("restaurants.fee", {
                  price: formatBRL(r.deliveryFeeCents, i18n.language),
                })}
          </span>
          {!isNew && (
            <b className="num">
              ★ {r.rating.average?.toFixed(1)} ({r.rating.count})
            </b>
          )}
        </p>
      </div>
    </Link>
  );
}
