import { useTranslation } from "react-i18next";

/** Dashed note shown until the order is delivered and can be rated. */
export function RateLater() {
  const { t } = useTranslation();
  return (
    <section className="wait" aria-labelledby="rate-later-title">
      <h2 id="rate-later-title">{t("order.rateLaterTitle")}</h2>
      <p>{t("order.rateLaterBody")}</p>
    </section>
  );
}
