import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { toCityKey } from "@shiba/shared";
import { restaurantsQuery } from "@/api/queries";
import { Arch } from "@/components/common/arch";
import { Stamp } from "@/components/common/stamp";
import { Skeleton } from "@/components/ui/skeleton";
import { formatBRL } from "@/lib/format";
import { imageUrl } from "@/lib/image";
import { useAddressStore } from "@/stores/address";

const DEFAULT_CITY = "São Paulo";
const COUNT = 3;

/**
 * "Open tonight in <city>": three restaurants of the saved city (São Paulo
 * otherwise), open ones first. Errors are shown by the cuisines section, which
 * uses the same query, so this one just steps aside.
 */
export function Featured() {
  const { t, i18n } = useTranslation();
  const city = useAddressStore((s) => s.address?.city) ?? DEFAULT_CITY;
  const restaurants = useQuery(restaurantsQuery({}));

  const picks = (restaurants.data ?? [])
    .filter((r) => toCityKey(r.city) === toCityKey(city))
    .sort((a, b) => Number(b.open) - Number(a.open))
    .slice(0, COUNT);
  if (restaurants.isError || (restaurants.isSuccess && picks.length === 0)) {
    return null;
  }

  return (
    <section className="sec how" aria-labelledby="featured-title">
      <div className="wrap">
        <div className="sec__head">
          <h2 id="featured-title">{t("home.featured.title", { city })}</h2>
          <p>{t("home.featured.lead")}</p>
        </div>
        <ul className="feat">
          {restaurants.isPending
            ? Array.from({ length: COUNT }, (_, i) => (
                <li key={i}>
                  <Skeleton className="aspect-[4/3] rounded-md" />
                </li>
              ))
            : picks.map((r) => (
                <li key={r.id}>
                  <Link
                    to="/restaurants/$restaurantId"
                    params={{ restaurantId: String(r.id) }}
                    className="ocard rcard lift"
                  >
                    <Arch className={r.open ? undefined : "grayscale"}>
                      <img src={imageUrl(r.image)} alt="" />
                    </Arch>
                    {!r.open ? (
                      <Stamp tone="violet" className="rcard__stamp">
                        {t("restaurants.closed")}
                      </Stamp>
                    ) : r.rating.count === 0 ? (
                      <Stamp className="rcard__stamp">
                        {t("restaurants.new")}
                      </Stamp>
                    ) : (
                      <Stamp tone="ramune" className="rcard__stamp">
                        {t("home.featured.open")}
                      </Stamp>
                    )}
                    <div className="ocard__body">
                      <h3>{r.name}</h3>
                      <p>
                        <span>{r.category.title}</span>
                        <span>{r.neighborhood}</span>
                        <span className="num">
                          {r.deliveryFeeCents === 0
                            ? t("restaurants.freeDelivery")
                            : t("home.featured.fee", {
                                fee: formatBRL(
                                  r.deliveryFeeCents,
                                  i18n.language,
                                ),
                              })}
                        </span>
                      </p>
                    </div>
                  </Link>
                </li>
              ))}
        </ul>
      </div>
    </section>
  );
}
