export const ORDER_STATUSES = [
  "received",
  "preparing",
  "out_for_delivery",
  "delivered",
] as const;

export type OrderStatus = (typeof ORDER_STATUSES)[number];

export function nextStatus(s: OrderStatus): OrderStatus | null {
  const i = ORDER_STATUSES.indexOf(s);
  return ORDER_STATUSES[i + 1] ?? null;
}
