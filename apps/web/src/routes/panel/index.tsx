import { createFileRoute } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";

// Placeholder: the restaurant panel arrives in a later task.
export const Route = createFileRoute("/panel/")({
  component: PanelPage,
});

function PanelPage() {
  const { t } = useTranslation();
  return <h1 className="text-2xl font-bold">{t("header.panel")}</h1>;
}
