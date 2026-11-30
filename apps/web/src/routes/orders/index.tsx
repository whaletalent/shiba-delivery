import { createFileRoute } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";

// Placeholder: "My orders" arrives in a later task.
export const Route = createFileRoute("/orders/")({
  component: MyOrdersPage,
});

function MyOrdersPage() {
  const { t } = useTranslation();
  return <h1 className="text-2xl font-bold">{t("header.myOrders")}</h1>;
}
