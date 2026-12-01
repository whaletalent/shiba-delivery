import { createFileRoute, Link } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { useMyOrdersStore } from "@/stores/my-orders";

export const Route = createFileRoute("/orders/")({
  component: MyOrdersPage,
});

function MyOrdersPage() {
  const { t, i18n } = useTranslation();
  const orders = useMyOrdersStore((s) => s.orders);
  const date = new Intl.DateTimeFormat(i18n.language, { dateStyle: "medium" });

  return (
    <div className="wrap py-6">
      <div className="mx-auto flex max-w-xl flex-col gap-4">
        <h1 className="text-2xl font-bold">{t("header.myOrders")}</h1>
        {orders.length === 0 ? (
          <div className="flex flex-col items-start gap-2">
            <p className="text-muted-foreground">{t("order.myOrdersEmpty")}</p>
            <Link to="/" className="text-brand font-medium underline">
              {t("order.startOrdering")}
            </Link>
          </div>
        ) : (
          <ul className="flex flex-col gap-2">
            {orders.map((o) => (
              <li key={o.publicId}>
                <Link
                  to="/orders/$publicId"
                  params={{ publicId: o.publicId }}
                  className="hover:bg-muted flex flex-col rounded-lg border p-3"
                >
                  <span className="font-semibold">{o.restaurantName}</span>
                  <span className="text-muted-foreground text-sm">
                    {date.format(new Date(o.createdAt))}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
