import { lt } from "drizzle-orm";
import type { Db } from "../db/client";
import { orders } from "../db/schema";

const MAX_AGE_MS = 48 * 60 * 60 * 1000;

/** Deletes demo orders older than 48 h (items and order reviews cascade). */
export async function cleanupOldOrders(db: Db, now: Date): Promise<number> {
  const deleted = await db
    .delete(orders)
    .where(lt(orders.createdAt, new Date(now.getTime() - MAX_AGE_MS)))
    .returning({ id: orders.id });
  return deleted.length;
}
