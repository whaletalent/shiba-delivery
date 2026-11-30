import { useTranslation } from "react-i18next";
import type { Product, RestaurantDetail } from "@/components/restaurant/types";
import { Button } from "@/components/ui/button";
import { formatBRL } from "@/lib/format";
import { imageUrl } from "@/lib/image";

type Props = {
  menu: RestaurantDetail["menu"];
  open: boolean;
  onSelect: (product: Product) => void;
};

export function MenuSection({ menu, open, onSelect }: Props) {
  const { t, i18n } = useTranslation();
  return (
    <div className="flex flex-col gap-6">
      {menu.map((section) => (
        <section key={section.id} className="flex flex-col gap-3">
          <h2 className="text-xl font-bold">{section.title}</h2>
          <ul className="grid gap-3 sm:grid-cols-2">
            {section.products.map((p) => (
              <li
                key={p.id}
                className="bg-card flex gap-3 rounded-xl border p-3"
              >
                <img
                  src={imageUrl(p.image)}
                  alt=""
                  className="size-20 shrink-0 rounded-lg object-cover"
                />
                <div className="flex min-w-0 flex-1 flex-col gap-1">
                  <h3 className="font-semibold">{p.name}</h3>
                  <p className="text-muted-foreground line-clamp-2 text-sm">
                    {p.description}
                  </p>
                  <div className="mt-auto flex items-center justify-between gap-2">
                    <span className="font-medium">
                      {formatBRL(p.priceCents, i18n.language)}
                    </span>
                    <Button
                      type="button"
                      size="sm"
                      disabled={!open}
                      aria-label={`${t("restaurant.add")} ${p.name}`}
                      className="bg-brand hover:bg-brand/90 text-white"
                      onClick={() => onSelect(p)}
                    >
                      {t("restaurant.add")}
                    </Button>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
