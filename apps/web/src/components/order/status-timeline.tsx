import type { CSSProperties } from "react";
import { ORDER_STATUSES, type OrderStatus } from "@shiba/shared";
import { useTranslation } from "react-i18next";
import { STATUS_COLOR } from "./status";

type Props = { status: OrderStatus; statusChangedAt: string };

/** Four coloured steps; the current one pings until delivered. */
export function StatusTimeline({ status, statusChangedAt }: Props) {
  const { t, i18n } = useTranslation();
  const current = ORDER_STATUSES.indexOf(status);
  const time = new Intl.DateTimeFormat(i18n.language, {
    timeStyle: "short",
  }).format(new Date(statusChangedAt));
  return (
    <ol aria-label={t("order.progress")} className="steps">
      {ORDER_STATUSES.map((s, i) => {
        const isCurrent = i === current;
        // Delivered is the last step: it shows as done, without the ping.
        const state =
          i < current || (isCurrent && s === "delivered")
            ? "done"
            : isCurrent
              ? "current"
              : "upcoming";
        return (
          <li
            key={s}
            aria-current={isCurrent ? "step" : undefined}
            data-state={state}
            className="st"
            style={{ "--c": STATUS_COLOR[s] } as CSSProperties}
          >
            <span className="st__dot" aria-hidden="true" />
            <b>{t(`order.status.${s}`)}</b>
            {isCurrent ? (
              <time dateTime={statusChangedAt} className="st__time num">
                {time}
              </time>
            ) : (
              <span className="st__time">
                {i < current ? t("order.stepDone") : t("order.stepNext")}
              </span>
            )}
          </li>
        );
      })}
    </ol>
  );
}
