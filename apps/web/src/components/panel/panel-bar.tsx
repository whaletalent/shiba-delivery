import { useQuery } from "@tanstack/react-query";
import { Link, useNavigate } from "@tanstack/react-router";
import { ChevronDown } from "lucide-react";
import { useTranslation } from "react-i18next";
import { restaurantsQuery } from "@/api/queries";

type Current = { id: number; name: string };

/**
 * Band under the global header (the canvas panel's own top bar): title and,
 * on a restaurant's board, the restaurant picker and the exit link.
 */
export function PanelBar({ current }: { current?: Current }) {
  const { t } = useTranslation();
  return (
    <div className="bar">
      <div className="wrap bar__in">
        <span className="bar__title">{t("panel.kicker")}</span>
        {current && (
          <div className="bar__who">
            <RestaurantPicker current={current} />
            <Link to="/panel">{t("panel.exit")}</Link>
          </div>
        )}
      </div>
    </div>
  );
}

function RestaurantPicker({ current }: { current: Current }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const query = useQuery(restaurantsQuery({}));
  const options = query.data?.some((r) => r.id === current.id)
    ? query.data
    : [current, ...(query.data ?? [])];

  return (
    <>
      <label htmlFor="panel-pick">{t("panel.showing")}</label>
      <span className="pick">
        <select
          id="panel-pick"
          value={current.id}
          onChange={(e) =>
            void navigate({
              to: "/panel/$restaurantId",
              params: { restaurantId: e.target.value },
            })
          }
        >
          {options.map((r) => (
            <option key={r.id} value={r.id}>
              {r.name}
            </option>
          ))}
        </select>
        <ChevronDown aria-hidden className="size-[18px]" />
      </span>
    </>
  );
}
