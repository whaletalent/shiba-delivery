import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { toCityKey } from "@shiba/shared";
import { citiesQuery, restaurantsQuery } from "@/api/queries";
import { AddressDialog } from "@/components/address/address-dialog";
import { Button } from "@/components/ui/button";
import { formatBRL } from "@/lib/format";
import { useAddressStore } from "@/stores/address";

const DEFAULT_CITY_KEY = toCityKey("São Paulo");

/**
 * Hero card: pick a city (SP/RJ from the API), then "Find restaurants" opens
 * the address dialog with that city and goes to its restaurant list.
 */
export function CityFinder() {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const savedCity = useAddressStore((s) => s.address?.city);
  const [picked, setPicked] = useState<string | null>(null);
  const cities = useQuery(citiesQuery());
  const restaurants = useQuery(restaurantsQuery({}));

  const selectedKey =
    picked ?? (savedCity ? toCityKey(savedCity) : DEFAULT_CITY_KEY);
  const selected = cities.data?.find((c) => c.key === selectedKey);
  const inCity = (key: string) =>
    restaurants.data?.filter((r) => toCityKey(r.city) === key) ?? [];
  const fees = inCity(selectedKey).map((r) => r.deliveryFeeCents);
  const minFee = fees.length > 0 ? Math.min(...fees) : null;

  return (
    <div className="finder">
      <p className="finder__label">{t("home.finder.label")}</p>
      {cities.data && cities.data.length > 0 && (
        <div
          className="finder__cities"
          role="group"
          aria-label={t("home.finder.cities")}
        >
          {cities.data.map((c) => (
            <button
              key={c.key}
              type="button"
              className="city"
              aria-pressed={c.key === selectedKey}
              onClick={() => setPicked(c.key)}
            >
              {c.city}
              {restaurants.data && (
                <small>
                  {t("home.finder.count", { count: inCity(c.key).length })}
                </small>
              )}
            </button>
          ))}
        </div>
      )}
      <Button
        type="button"
        variant="shu"
        size="lg"
        className="w-full"
        onClick={() => setOpen(true)}
      >
        {t("home.cta")}
      </Button>
      {minFee !== null && (
        <p className="finder__fact">
          {minFee === 0
            ? t("restaurants.freeDelivery")
            : t("home.finder.fees", { fee: formatBRL(minFee, i18n.language) })}
        </p>
      )}
      <AddressDialog
        open={open}
        onOpenChange={setOpen}
        defaultCity={selected}
        onSaved={(address) =>
          void navigate({
            to: "/restaurants",
            search: { city: toCityKey(address.city) },
          })
        }
      />
    </div>
  );
}
