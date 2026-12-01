import { useId } from "react";
import { useTranslation } from "react-i18next";
import type { Product, RestaurantDetail } from "@/components/restaurant/types";
import { formatBRL } from "@/lib/format";
import { imageUrl } from "@/lib/image";

/** Decorative Japanese subtitle per cuisine (aria-hidden, not translated). */
const CUISINE_JP: Record<string, string> = {
  mexicana: "メキシコ料理",
  italiana: "イタリア料理",
  japonesa: "日本料理",
  vegana: "ヴィーガン",
  peruana: "ペルー料理",
};
const MENU_JP = "メニュー";

type Props = {
  menu: RestaurantDetail["menu"];
  category: string;
  open: boolean;
  onSelect: (product: Product) => void;
};

/**
 * One section per menu group; each dish is a button that opens its dialog.
 * Its name is "Add {dish}"; description and price are its description.
 */
export function MenuSection({ menu, category, open, onSelect }: Props) {
  const { t, i18n } = useTranslation();
  const jp = CUISINE_JP[category] ?? MENU_JP;
  const idBase = useId();
  return (
    <>
      {menu.map((section) => (
        <section key={section.id} className="sec">
          <h2>
            {section.title} <span aria-hidden="true">{jp}</span>
          </h2>
          <ul className="items">
            {section.products.map((p) => {
              const descId = `${idBase}-${p.id}-desc`;
              const priceId = `${idBase}-${p.id}-price`;
              return (
                <li key={p.id}>
                  <button
                    type="button"
                    className="item"
                    disabled={!open}
                    aria-label={`${t("restaurant.add")} ${p.name}`}
                    aria-describedby={
                      p.description ? `${descId} ${priceId}` : priceId
                    }
                    onClick={() => onSelect(p)}
                  >
                    <span className="item__img">
                      <img src={imageUrl(p.image)} alt="" />
                    </span>
                    <span className="item__body">
                      <span className="item__name">{p.name}</span>
                      {p.description && (
                        <span id={descId} className="item__desc">
                          {p.description}
                        </span>
                      )}
                      <span className="item__foot">
                        <span id={priceId} className="item__price num">
                          {formatBRL(p.priceCents, i18n.language)}
                        </span>
                        <span className="plus" aria-hidden="true">
                          <svg
                            width="20"
                            height="20"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2.6"
                            strokeLinecap="round"
                          >
                            <path d="M12 5v14M5 12h14" />
                          </svg>
                        </span>
                      </span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </>
  );
}
