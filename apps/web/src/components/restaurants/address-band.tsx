import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { toCityKey } from "@shiba/shared";
import { useAddressStore } from "@/stores/address";

type Props = {
  /** City key from the URL (`?city=`). */
  city?: string;
  /** Display name of that city, once the cities query has it. */
  cityName?: string;
  onChange: () => void;
  children: ReactNode;
};

/**
 * Peach band on top of the list: where we deliver (the saved street when it is
 * in the listed city), the "Change" button, the page title and the search.
 */
export function AddressBand({ city, cityName, onChange, children }: Props) {
  const { t } = useTranslation();
  const address = useAddressStore((s) => s.address);
  const sameCity = !!address && !!city && toCityKey(address.city) === city;
  const where = cityName ?? (sameCity ? address.city : undefined);

  return (
    <div className="band">
      <div className="wrap apptitle">
        <div>
          <p className="where">
            {where ? (
              <>
                <span>
                  {t("restaurants.deliveringTo")} <b>{where}</b>
                </span>
                {sameCity && (
                  <span>
                    · {address.neighborhood}, {address.street}
                  </span>
                )}
              </>
            ) : (
              <span>{t("restaurants.pickAddress")}</span>
            )}
            <button type="button" className="ghost" onClick={onChange}>
              {address ? t("restaurants.change") : t("restaurants.setAddress")}
            </button>
          </p>
          <h1 className="d">
            {cityName
              ? t("restaurants.titleIn", { city: cityName })
              : t("restaurants.title")}
          </h1>
        </div>
        {children}
      </div>
    </div>
  );
}
