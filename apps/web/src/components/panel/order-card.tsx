import { type OrderStatus, nextStatus } from "@shiba/shared";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { formatBRL } from "@/lib/format";
import { useNow } from "@/lib/use-now";
import type { PanelOrder } from "./types";

type Props = {
  order: PanelOrder;
  pending: boolean;
  onAdvance: (order: PanelOrder, next: OrderStatus) => void;
};

export function OrderCard({ order, pending, onAdvance }: Props) {
  const { t, i18n } = useTranslation();
  const next = nextStatus(order.status);
  // Polls often return identical data, so tick on our own to keep this fresh.
  const now = useNow(30_000);
  const minutes = Math.max(
    0,
    Math.floor((now - new Date(order.statusChangedAt).getTime()) / 60000),
  );

  return (
    <li className="bg-card flex flex-col gap-2 rounded-lg border p-3 text-sm">
      <div className="flex items-baseline justify-between gap-2">
        <span className="font-bold">#{order.number}</span>
        <span className="text-muted-foreground text-xs">
          {minutes < 1
            ? t("panel.now")
            : t("panel.minutes", { count: minutes })}
        </span>
      </div>
      <div>
        {order.customerFirstName} · {order.neighborhood}
      </div>
      <ul className="text-muted-foreground">
        {order.items.map((item, i) => (
          <li key={i}>
            {item.quantity}× {item.name}
            {item.comment ? ` (${item.comment})` : ""}
          </li>
        ))}
      </ul>
      <div className="font-medium">
        {formatBRL(order.totalCents, i18n.language)}
      </div>
      {next && (
        <Button
          size="sm"
          disabled={pending}
          onClick={() => onAdvance(order, next)}
        >
          {t("panel.moveTo", { status: t(`order.status.${next}`) })}
        </Button>
      )}
    </li>
  );
}
