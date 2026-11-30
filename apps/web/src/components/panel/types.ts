import type { OrderStatus } from "@shiba/shared";

export type PanelOrder = {
  id: number;
  number: number;
  status: OrderStatus;
  customerFirstName: string;
  neighborhood: string;
  items: { name: string; quantity: number; comment: string | null }[];
  totalCents: number;
  createdAt: string;
  statusChangedAt: string;
};

export type PanelData = {
  restaurant: { id: number; name: string };
  orders: Record<OrderStatus, PanelOrder[]>;
};
