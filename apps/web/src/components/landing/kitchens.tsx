import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { categoriesQuery, restaurantsQuery } from "@/api/queries";
import { Arch } from "@/components/common/arch";
import { QueryError } from "@/components/common/query-error";
import { buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { imageUrl } from "@/lib/image";

/** Cuisines teaser: one arch card per category with its restaurants' names. */
export function Kitchens() {
  const { t } = useTranslation();
  const categories = useQuery(categoriesQuery());
  const restaurants = useQuery(restaurantsQuery({}));

  const cuisines = (categories.data ?? [])
    .map((c) => ({
      ...c,
      names: (restaurants.data ?? [])
        .filter((r) => r.category.slug === c.slug)
        .map((r) => r.name),
    }))
    .filter((c) => c.names.length > 0);
  const kitchens = cuisines.reduce((n, c) => n + c.names.length, 0);

  const error = categories.isError || restaurants.isError;
  const loading = categories.isPending || restaurants.isPending;
  if (!error && !loading && cuisines.length === 0) return null;

  return (
    <section className="sec" aria-labelledby="kitchens-title">
      <div className="wrap">
        <div className="sec__head">
          <h2 id="kitchens-title">
            {loading || error
              ? t("home.kitchens.fallbackTitle")
              : t("home.kitchens.title", {
                  cuisines: cuisines.length,
                  count: kitchens,
                })}
          </h2>
          <Link
            to="/restaurants"
            className={buttonVariants({ variant: "ink", size: "lg" })}
          >
            {t("home.kitchens.seeAll")}
          </Link>
        </div>
        {error ? (
          <QueryError
            onRetry={() => {
              void categories.refetch();
              void restaurants.refetch();
            }}
          />
        ) : (
          <ul className="cuis">
            {loading
              ? [0, 1, 2, 3, 4].map((i) => (
                  <li key={i}>
                    <Skeleton className="aspect-[4/5] rounded-md" />
                  </li>
                ))
              : cuisines.map((c) => (
                  <li key={c.slug}>
                    <Link
                      to="/restaurants"
                      search={{ category: c.slug }}
                      className="ocard cui lift"
                    >
                      <Arch>
                        <img src={imageUrl(c.image)} alt="" />
                      </Arch>
                      <div className="ocard__body">
                        <h3>{c.title}</h3>
                        <p>{c.names.join(", ")}</p>
                      </div>
                    </Link>
                  </li>
                ))}
          </ul>
        )}
      </div>
    </section>
  );
}
