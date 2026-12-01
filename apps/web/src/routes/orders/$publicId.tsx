import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { orderQuery } from "@/api/queries";
import { QueryError } from "@/components/common/query-error";
import { Reconnecting } from "@/components/common/reconnecting";
import { ReviewForm, YourReview } from "@/components/order/review-form";
import { OrderDetails } from "@/components/order/order-details";
import { StatusTimeline } from "@/components/order/status-timeline";
import { Skeleton } from "@/components/ui/skeleton";
import { ApiError } from "@/lib/api";
import { imageUrl } from "@/lib/image";

export const Route = createFileRoute("/orders/$publicId")({
  // Errors stay in the query cache; the page shows them through useQuery.
  loader: ({ context: { queryClient }, params }) =>
    queryClient.ensureQueryData(orderQuery(params.publicId)).then(
      () => undefined,
      () => undefined,
    ),
  pendingComponent: () => (
    <div className="wrap py-6">
      <OrderSkeleton />
    </div>
  ),
  component: () => (
    <div className="wrap py-6">
      <OrderPage />
    </div>
  ),
});

function OrderSkeleton() {
  return (
    <div className="flex flex-col gap-4">
      <Skeleton className="h-8 w-1/2" />
      <Skeleton className="h-40 w-full" />
      <Skeleton className="h-32 w-full" />
    </div>
  );
}

function NotFound() {
  const { t } = useTranslation();
  return (
    <div className="flex flex-col items-center gap-3 py-10 text-center">
      <h1 className="text-2xl font-bold">{t("order.notFound")}</h1>
      <Link to="/" className="text-brand font-medium underline">
        {t("order.backHome")}
      </Link>
    </div>
  );
}

function OrderPage() {
  const { t } = useTranslation();
  const { publicId } = Route.useParams();
  const query = useQuery(orderQuery(publicId));

  if (query.isPending) return <OrderSkeleton />;
  if (!query.data) {
    return query.error instanceof ApiError && query.error.status === 404 ? (
      <NotFound />
    ) : (
      <QueryError onRetry={() => void query.refetch()} />
    );
  }

  const order = query.data;
  return (
    <div className="mx-auto flex max-w-xl flex-col gap-6">
      {query.isError && <Reconnecting />}
      <h1 className="text-2xl font-bold">
        {t("order.title", { number: order.number })}
      </h1>
      {order.status === "delivered" && (
        <img
          src={imageUrl("brand/order-done.webp")}
          alt={t("order.deliveredAlt")}
          className="mx-auto max-h-48"
        />
      )}
      <StatusTimeline
        status={order.status}
        statusChangedAt={order.statusChangedAt}
      />
      <OrderDetails order={order} />
      {order.status === "delivered" &&
        (order.review ? (
          <YourReview review={order.review} />
        ) : (
          <ReviewForm publicId={publicId} restaurantId={order.restaurant.id} />
        ))}
    </div>
  );
}
