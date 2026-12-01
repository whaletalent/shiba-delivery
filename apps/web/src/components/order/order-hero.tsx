import { useTranslation } from "react-i18next";
import { Reconnecting } from "@/components/common/reconnecting";
import { Stamp } from "@/components/common/stamp";
import { imageUrl } from "@/lib/image";
import { STATUS_STAMP } from "./status";
import { StatusTimeline } from "./status-timeline";
import type { OrderView } from "./types";

/** Kicker, headline per status, steps and the bobbing shiba with its stamp. */
export function OrderHero({
  order,
  reconnecting,
}: {
  order: OrderView;
  reconnecting: boolean;
}) {
  const { t, i18n } = useTranslation();
  const time = new Intl.DateTimeFormat(i18n.language, {
    timeStyle: "short",
  }).format(new Date(order.statusChangedAt));
  const vars = {
    restaurant: order.restaurant.name,
    neighborhood: order.delivery.neighborhood,
    time,
  };
  return (
    <section className="hero">
      <div className="wrap hero__in">
        <div className="hero__text">
          {reconnecting && <Reconnecting className="bg-surface-raised mb-4" />}
          <p className="kicker">
            {t("order.title", { number: order.number })} ·{" "}
            {order.restaurant.name}
          </p>
          <h1 className="d">{t(`order.headline.${order.status}`, vars)}</h1>
          <p className="hero__sub">
            {t(`order.subline.${order.status}`, vars)}
          </p>
        </div>
        <StatusTimeline
          status={order.status}
          statusChangedAt={order.statusChangedAt}
        />
        <div className="hero__mascot">
          <img src={imageUrl("brand/shiba.webp")} alt="" />
          <Stamp tone={order.status === "delivered" ? "ramune" : "shu"}>
            <span aria-hidden="true">{STATUS_STAMP[order.status]}</span>
          </Stamp>
        </div>
      </div>
    </section>
  );
}
