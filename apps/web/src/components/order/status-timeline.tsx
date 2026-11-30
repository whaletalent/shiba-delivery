import { ORDER_STATUSES, type OrderStatus } from "@shiba/shared";
import { Check } from "lucide-react";
import { useTranslation } from "react-i18next";
import { cn } from "@/lib/utils";

type Props = { status: OrderStatus; statusChangedAt: string };

export function StatusTimeline({ status, statusChangedAt }: Props) {
  const { t, i18n } = useTranslation();
  const current = ORDER_STATUSES.indexOf(status);
  const time = new Intl.DateTimeFormat(i18n.language, {
    dateStyle: "short",
    timeStyle: "short",
  }).format(new Date(statusChangedAt));

  return (
    <ol aria-label={t("order.progress")} className="flex flex-col gap-4">
      {ORDER_STATUSES.map((s, i) => {
        const done = i < current;
        const isCurrent = i === current;
        return (
          <li
            key={s}
            aria-current={isCurrent ? "step" : undefined}
            data-state={done ? "done" : isCurrent ? "current" : "upcoming"}
            className="flex items-center gap-3"
          >
            <span
              aria-hidden="true"
              className={cn(
                "flex size-7 items-center justify-center rounded-full border text-xs",
                (done || isCurrent) && "bg-brand border-brand text-white",
              )}
            >
              {done ? <Check className="size-4" /> : i + 1}
            </span>
            <span className="flex flex-col">
              <span
                className={cn(
                  isCurrent ? "font-bold" : "text-muted-foreground",
                  done && "text-foreground",
                )}
              >
                {t(`order.status.${s}`)}
              </span>
              {isCurrent && (
                <time
                  dateTime={statusChangedAt}
                  className="text-muted-foreground text-sm"
                >
                  {time}
                </time>
              )}
            </span>
          </li>
        );
      })}
    </ol>
  );
}
