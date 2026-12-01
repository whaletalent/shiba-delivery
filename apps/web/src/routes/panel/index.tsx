import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { restaurantsQuery } from "@/api/queries";
import { QueryError } from "@/components/common/query-error";
import { Skeleton } from "@/components/ui/skeleton";

export const Route = createFileRoute("/panel/")({
  component: PanelPage,
});

function PanelPage() {
  const { t } = useTranslation();
  const query = useQuery(restaurantsQuery({}));

  return (
    <div className="wrap py-6">
      <div className="flex flex-col gap-4">
        <h1 className="text-2xl font-bold">{t("panel.title")}</h1>
        <p className="text-muted-foreground">{t("panel.pickRestaurant")}</p>
        {query.isPending ? (
          <Skeleton className="h-40 w-full" />
        ) : query.isError ? (
          <QueryError onRetry={() => void query.refetch()} />
        ) : (
          <ul className="grid gap-2 sm:grid-cols-2">
            {query.data.map((r) => (
              <li key={r.id}>
                <Link
                  to="/panel/$restaurantId"
                  params={{ restaurantId: String(r.id) }}
                  className="hover:border-brand block rounded-lg border p-3 font-medium"
                >
                  {r.name}
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
