import { createFileRoute } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";

// Placeholder: the Home screen arrives in a later task.
export const Route = createFileRoute("/")({
  component: HomePage,
});

function HomePage() {
  const { t } = useTranslation();
  return (
    <section className="py-12 text-center">
      <h1 className="text-3xl font-bold">{t("home.title")}</h1>
      <p className="text-muted-foreground mt-2">{t("home.subtitle")}</p>
    </section>
  );
}
