import { useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { toCityKey } from "@shiba/shared";
import { AddressDialog } from "@/components/address/address-dialog";
import { Button } from "@/components/ui/button";
import { imageUrl } from "@/lib/image";

export const Route = createFileRoute("/")({
  component: HomePage,
});

function HomePage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);

  return (
    <section className="mx-auto flex max-w-xl flex-col items-center gap-5 py-10 text-center sm:py-16">
      <img
        src={imageUrl("brand/logo.webp")}
        alt="Shiba Delivery"
        className="h-24 w-auto"
      />
      <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
        {t("home.title")}
      </h1>
      <p className="text-muted-foreground text-lg">{t("home.subtitle")}</p>
      <p className="text-brand text-sm font-medium">{t("home.tagline")}</p>
      <Button
        size="lg"
        className="bg-brand hover:bg-brand/90 text-white"
        onClick={() => setOpen(true)}
      >
        {t("home.cta")}
      </Button>
      <AddressDialog
        open={open}
        onOpenChange={setOpen}
        onSaved={(address) =>
          void navigate({
            to: "/restaurants",
            search: { city: toCityKey(address.city) },
          })
        }
      />
    </section>
  );
}
