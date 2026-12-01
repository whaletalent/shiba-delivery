import { useEffect, useState, type CSSProperties } from "react";
import { Link } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { Stamp } from "@/components/common/stamp";
import { buttonVariants } from "@/components/ui/button";
import { formatBRL } from "@/lib/format";
import { imageUrl } from "@/lib/image";

const STEP_MS = 2600;
const STEPS = [
  { status: "received", time: "19:02" },
  { status: "preparing", time: "19:05" },
  { status: "out_for_delivery", time: "19:21" },
  { status: "delivered", time: "19:38" },
] as const;

/** Illustrative sample order (not real data) shown on the ticket. */
const SAMPLE = {
  number: 1042,
  restaurant: "Los Sombreros",
  neighborhood: "Pinheiros",
  city: "São Paulo",
  items: [
    { name: "Nacho Guacamole", quantity: 2, cents: 3800 },
    { name: "Nacho", quantity: 1, cents: 1900 },
  ],
  feeCents: 550,
};
const TOTAL_CENTS =
  SAMPLE.items.reduce((n, i) => n + i.cents, 0) + SAMPLE.feeCents;

/**
 * "Live order" moment: a sample order walks through the four statuses on its
 * own, with the shiba running along the road. The pause button stops it.
 */
export function LiveOrder() {
  const { t, i18n } = useTranslation();
  const [step, setStep] = useState(0);
  // Reduced motion: the timeline waits for Play instead of moving on its own.
  const [paused, setPaused] = useState(
    () => window.matchMedia("(prefers-reduced-motion: reduce)").matches,
  );
  const brl = (cents: number) => formatBRL(cents, i18n.language);

  useEffect(() => {
    if (paused) return;
    const id = setInterval(
      () => setStep((s) => (s + 1) % STEPS.length),
      STEP_MS,
    );
    return () => clearInterval(id);
  }, [paused]);

  const progress = step / (STEPS.length - 1);

  return (
    <section className="sec live" aria-labelledby="live-title">
      <div className="wrap">
        <div className="sec__head">
          <h2 id="live-title">{t("home.live.title")}</h2>
          <p>{t("home.live.lead")}</p>
        </div>
        <div className="live__grid">
          <div className="road">
            <div>
              <div
                className="road__line"
                // Back to the start in one jump, not a run backwards.
                data-reset={step === 0}
                style={{ "--progress": progress } as CSSProperties}
              >
                <span className="road__fill" />
                <span className="road__run">
                  <span className="road__dog">
                    <img
                      src={imageUrl("illustrations/shiba-run.webp")}
                      alt=""
                    />
                  </span>
                </span>
              </div>
              <ol className="road__stops" aria-label={t("home.live.progress")}>
                {STEPS.map(({ status, time }, i) => (
                  <li
                    key={status}
                    className="stop"
                    data-on={i <= step}
                    aria-current={i === step ? "step" : undefined}
                  >
                    <b>{t(`order.status.${status}`)}</b>
                    <span className="num">{i <= step ? time : "—"}</span>
                  </li>
                ))}
              </ol>
            </div>
            <div className="road__ctl">
              <span className="font-bold">
                {t(`home.live.line.${STEPS[step].status}`, {
                  restaurant: SAMPLE.restaurant,
                })}
              </span>
              <button
                type="button"
                className="pause"
                onClick={() => setPaused((p) => !p)}
              >
                {paused ? t("home.live.play") : t("home.live.pause")}
              </button>
            </div>
          </div>
          <article className="ticket">
            <Stamp className="ticket__stamp">#{SAMPLE.number}</Stamp>
            <h3>{SAMPLE.restaurant}</h3>
            <p className="ticket__to">
              {t("order.deliveryTo", {
                neighborhood: SAMPLE.neighborhood,
                city: SAMPLE.city,
              })}
            </p>
            {SAMPLE.items.map((item) => (
              <div key={item.name} className="row">
                <span>
                  {item.quantity}× {item.name}
                </span>
                <span className="num">{brl(item.cents)}</span>
              </div>
            ))}
            <div className="row">
              <span>{t("order.deliveryFee")}</span>
              <span className="num">{brl(SAMPLE.feeCents)}</span>
            </div>
            <div className="tot">
              <span>{t("order.total")}</span>
              <span className="num">{brl(TOTAL_CENTS)}</span>
            </div>
            <Link
              to="/restaurants"
              className={buttonVariants({
                variant: "shu",
                size: "lg",
                className: "mt-3",
              })}
            >
              {t("home.live.cta")}
            </Link>
          </article>
        </div>
      </div>
    </section>
  );
}
