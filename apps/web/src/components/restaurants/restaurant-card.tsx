import { Link } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import type { InferResponseType } from "hono/client";
import { Badge } from "@/components/ui/badge";
import type { api } from "@/lib/api";
import { formatBRL } from "@/lib/format";
import { imageUrl } from "@/lib/image";
import { cn } from "@/lib/utils";

type RestaurantSummary = InferResponseType<
  typeof api.restaurants.$get,
  200
>[number];

export function RestaurantCard({
  restaurant: r,
}: {
  restaurant: RestaurantSummary;
}) {
  const { t, i18n } = useTranslation();
  return (
    <Link
      to="/restaurants/$restaurantId"
      params={{ restaurantId: String(r.id) }}
      className="bg-card hover:bg-muted/50 flex gap-3 rounded-xl border p-3 transition-colors"
    >
      <img
        src={imageUrl(r.image)}
        alt=""
        className={cn(
          "size-20 shrink-0 rounded-lg object-cover",
          !r.open && "grayscale",
        )}
      />
      <div className="flex min-w-0 flex-col gap-1">
        <div className="flex items-center gap-2">
          <h2 className="truncate font-semibold">{r.name}</h2>
          {!r.open && (
            <Badge variant="secondary">{t("restaurants.closed")}</Badge>
          )}
        </div>
        <p className="text-muted-foreground text-sm">{r.category.title}</p>
        <div className="flex items-center gap-3 text-sm">
          {r.rating.count === 0 ? (
            <Badge variant="outline">{t("restaurants.new")}</Badge>
          ) : (
            <span>
              ★ {r.rating.average?.toFixed(1)} ({r.rating.count})
            </span>
          )}
          <span className="text-muted-foreground">
            {r.deliveryFeeCents === 0
              ? t("restaurants.freeDelivery")
              : formatBRL(r.deliveryFeeCents, i18n.language)}
          </span>
        </div>
      </div>
    </Link>
  );
}
