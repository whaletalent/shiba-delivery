import type { OrderStatus } from "@shiba/shared";

/** Step colour of each status (canvas Order.dc.html `--c`). */
export const STATUS_COLOR: Record<OrderStatus, string> = {
  received: "var(--indigo)",
  preparing: "var(--plum)",
  out_for_delivery: "var(--shu)",
  delivered: "var(--ramune-ink)",
};

/** Decorative Japanese hanko word per status (kept literal, aria-hidden). */
export const STATUS_STAMP: Record<OrderStatus, string> = {
  received: "受付",
  preparing: "調理中",
  out_for_delivery: "配達中",
  delivered: "完了",
};
