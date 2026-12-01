import { createFileRoute, Link } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { EmptyState } from "@/components/common/states";
import { MyOrderRow } from "@/components/my-orders/my-order-row";
import { buttonVariants } from "@/components/ui/button";
import { imageUrl } from "@/lib/image";
import { useMyOrdersStore } from "@/stores/my-orders";
import "@/components/my-orders/my-orders.css";

export const Route = createFileRoute("/orders/")({
  component: MyOrdersPage,
});

function MyOrdersPage() {
  const { t } = useTranslation();
  const orders = useMyOrdersStore((s) => s.orders);

  return (
    <div className="mo wrap">
      <div className="apptitle">
        <h1 className="d">{t("header.myOrders")}</h1>
      </div>
      <div className="side">
        {orders.length === 0 ? (
          <EmptyState
            title={t("order.myOrdersEmpty")}
            body={t("order.myOrdersEmptyBody")}
            action={
              <Link
                to="/"
                className={buttonVariants({ variant: "shu", size: "lg" })}
              >
                {t("order.startOrdering")}
              </Link>
            }
          />
        ) : (
          <ul className="list">
            {orders.map((o) => (
              <MyOrderRow key={o.publicId} saved={o} />
            ))}
          </ul>
        )}
        <aside className="hint" aria-labelledby="my-orders-saved">
          {/* The empty state already shows the shiba; show it once. */}
          {orders.length > 0 && (
            <img src={imageUrl("brand/shiba.webp")} alt="" />
          )}
          <h2 id="my-orders-saved">{t("order.savedTitle")}</h2>
          <p>{t("order.savedBody")}</p>
          <Link
            to="/restaurants"
            className={buttonVariants({ variant: "shu", size: "lg" })}
          >
            {t("order.orderAgain")}
          </Link>
        </aside>
      </div>
    </div>
  );
}
