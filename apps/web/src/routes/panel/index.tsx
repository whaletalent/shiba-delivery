import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ChevronRight } from "lucide-react";
import { useTranslation } from "react-i18next";
import { restaurantsQuery } from "@/api/queries";
import { QueryError } from "@/components/common/query-error";
import { EmptyState } from "@/components/common/states";
import { PanelBar } from "@/components/panel/panel-bar";
import { buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import "@/components/panel/panel.css";

export const Route = createFileRoute("/panel/")({
  component: PanelPage,
});

function PanelPage() {
  const { t } = useTranslation();
  const query = useQuery(restaurantsQuery({}));

  return (
    <div className="pn">
      <PanelBar />
      <div className="wrap">
        <div className="apptitle">
          <h1 className="d">{t("panel.title")}</h1>
          <p>{t("panel.pickRestaurant")}</p>
        </div>
        {query.isPending ? (
          <Skeleton className="h-40 w-full" />
        ) : query.isError ? (
          <QueryError onRetry={() => void query.refetch()} />
        ) : query.data.length === 0 ? (
          <EmptyState
            title={t("panel.noKitchens")}
            body={t("panel.noKitchensBody")}
            action={
              <Link
                to="/"
                className={buttonVariants({ variant: "shu", size: "lg" })}
              >
                {t("notFound.back")}
              </Link>
            }
          />
        ) : (
          <ul className="kitchens">
            {query.data.map((r) => (
              <li key={r.id}>
                <Link
                  to="/panel/$restaurantId"
                  params={{ restaurantId: String(r.id) }}
                  className="kitchen lift"
                >
                  <span>
                    <b>{r.name}</b>
                    <small>
                      {r.category.title} · {r.neighborhood}
                    </small>
                  </span>
                  <ChevronRight aria-hidden className="size-5" />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
