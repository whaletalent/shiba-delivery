import { createFileRoute, redirect } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { CheckoutForm } from "@/components/checkout/checkout-form";
import { useCartStore } from "@/stores/cart";

export const Route = createFileRoute("/checkout")({
  beforeLoad: () => {
    if (useCartStore.getState().items.length === 0) {
      throw redirect({ to: "/restaurants" });
    }
  },
  component: CheckoutPage,
});

function CheckoutPage() {
  const { t } = useTranslation();
  return (
    <div className="wrap py-6">
      <div className="mx-auto flex max-w-xl flex-col gap-5">
        <h1 className="text-2xl font-bold">{t("checkout.title")}</h1>
        <CheckoutForm />
      </div>
    </div>
  );
}
