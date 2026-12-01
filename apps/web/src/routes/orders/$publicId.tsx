import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { orderQuery } from "@/api/queries";
import { QueryError } from "@/components/common/query-error";
import { NotFoundState } from "@/components/common/states";
import { OrderHero } from "@/components/order/order-hero";
import { OrderTicket } from "@/components/order/order-ticket";
import { RateLater } from "@/components/order/rate-later";
import { ReviewForm, YourReview } from "@/components/order/review-form";
import { buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { ApiError } from "@/lib/api";
import "@/components/order/order.css";

export const Route = createFileRoute("/orders/$publicId")({
  // Errors stay in the query cache; the page shows them through useQuery.
  loader: ({ context: { queryClient }, params }) =>
    queryClient.ensureQueryData(orderQuery(params.publicId)).then(
      () => undefined,
      () => undefined,
    ),
  pendingComponent: OrderSkeleton,
  component: OrderPage,
});

function OrderSkeleton() {
  return (
    <div className="wrap flex flex-col gap-4 py-7">
      <Skeleton className="h-5 w-48" />
      <Skeleton className="h-16 w-3/4" />
      <Skeleton className="h-10 w-full" />
      <Skeleton className="h-64 w-full" />
    </div>
  );
}

function NotFound() {
  const { t } = useTranslation();
  return (
    <NotFoundState
      title={t("order.notFound")}
      body={t("order.notFoundBody")}
      action={
        <Link
          to="/"
          className={buttonVariants({ variant: "peach", size: "lg" })}
        >
          {t("order.backHome")}
        </Link>
      }
    />
  );
}

function OrderPage() {
  const { publicId } = Route.useParams();
  const query = useQuery(orderQuery(publicId));

  if (query.isPending) return <OrderSkeleton />;
  // A 404 wins over cached data: the order was deleted (48 h cleanup) and
  // polling has stopped, so "reconnecting" would never end.
  const gone = query.error instanceof ApiError && query.error.status === 404;
  if (!query.data || gone) {
    return (
      <div className="op wrap">
        {gone ? (
          <NotFound />
        ) : (
          <QueryError onRetry={() => void query.refetch()} />
        )}
      </div>
    );
  }

  const order = query.data;
  return (
    <div className="op">
      <OrderHero order={order} reconnecting={query.isError} />
      <div className="wrap op__body">
        <div>
          {order.status !== "delivered" ? (
            <RateLater />
          ) : order.review ? (
            <YourReview review={order.review} />
          ) : (
            <ReviewForm publicId={publicId} restaurant={order.restaurant} />
          )}
        </div>
        <OrderTicket order={order} />
      </div>
    </div>
  );
}
