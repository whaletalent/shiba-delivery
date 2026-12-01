import type { CSSProperties } from "react";
import { Link } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import type { OrderStatus } from "@shiba/shared";
import { buttonVariants } from "@/components/ui/button";
import { imageUrl } from "@/lib/image";

type Ticket = { number: number; name: string; area: string; items: number };

/** Illustrative board (sample tickets, first names only, as the panel shows). */
const COLUMNS: { status: OrderStatus; count: number; tickets: Ticket[] }[] = [
  {
    status: "received",
    count: 2,
    tickets: [
      { number: 1043, name: "Ana", area: "Pinheiros", items: 2 },
      { number: 1044, name: "Bruno", area: "Brás", items: 1 },
    ],
  },
  {
    status: "preparing",
    count: 1,
    tickets: [{ number: 1041, name: "Carla", area: "Mooca", items: 3 }],
  },
  {
    status: "out_for_delivery",
    count: 1,
    tickets: [{ number: 1042, name: "Diego", area: "Pinheiros", items: 3 }],
  },
  {
    status: "delivered",
    count: 4,
    tickets: [
      { number: 1038, name: "Eva", area: "Brás", items: 2 },
      { number: 1039, name: "Felipe", area: "Bela Vista", items: 1 },
    ],
  },
];

/** "Kitchens run one board": a sample of the restaurant panel. */
export function PanelTeaser() {
  const { t } = useTranslation();
  return (
    <section className="sec kitchen" aria-labelledby="board-title">
      <span
        className="kitchen__carp"
        aria-hidden="true"
        style={
          {
            "--carp": `url(${imageUrl("illustrations/carp.svg")})`,
          } as CSSProperties
        }
      />
      <div className="wrap">
        <div className="sec__head">
          <h2 id="board-title">{t("home.board.title")}</h2>
          <p>{t("home.board.lead")}</p>
        </div>
        <div className="board">
          {COLUMNS.map((col, c) => (
            <div key={col.status} className="col">
              <h3>
                {t(`order.status.${col.status}`)} <span>{col.count}</span>
              </h3>
              {col.tickets.map((tk, i) => (
                <div
                  key={tk.number}
                  className={c === 0 && i === 0 ? "tk tk--hot" : "tk"}
                >
                  <b>
                    #{tk.number} · {tk.name}
                  </b>
                  {tk.area} · {t("home.board.items", { count: tk.items })}
                </div>
              ))}
            </div>
          ))}
        </div>
        <p className="board__cta">
          <Link
            to="/panel"
            className={buttonVariants({ variant: "peach", size: "lg" })}
          >
            {t("home.board.cta")}
          </Link>
        </p>
      </div>
    </section>
  );
}
