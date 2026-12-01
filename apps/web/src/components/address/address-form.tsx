import { useQuery } from "@tanstack/react-query";
import { useForm } from "@tanstack/react-form";
import { useTranslation } from "react-i18next";
import { addressSchema, toCityKey, type Address } from "@shiba/shared";
import { citiesQuery } from "@/api/queries";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useAddressStore } from "@/stores/address";

const DEFAULT_CITY = { city: "São Paulo", state: "SP" };
/** A made-up São Paulo address so the demo can be tried in one click. */
const DEMO_ADDRESS = {
  neighborhood: "Pinheiros",
  street: "Rua dos Pinheiros",
  number: "100",
  cep: "05422-001",
};

type TextField =
  "neighborhood" | "street" | "number" | "cep" | "complement" | "reference";

const TEXT_FIELDS: { name: TextField; autoComplete: string }[] = [
  { name: "neighborhood", autoComplete: "address-level3" },
  { name: "street", autoComplete: "address-line1" },
  { name: "number", autoComplete: "off" },
  { name: "cep", autoComplete: "postal-code" },
  { name: "complement", autoComplete: "address-line2" },
  { name: "reference", autoComplete: "off" },
];

type Props = {
  onSaved: (address: Address) => void;
  /** Preselects this city (e.g. picked on the landing) over the saved one. */
  defaultCity?: Pick<Address, "city" | "state">;
};

export function AddressForm({ onSaved, defaultCity }: Props) {
  const { t } = useTranslation();
  const saved = useAddressStore((s) => s.address);
  const setAddress = useAddressStore((s) => s.setAddress);
  const cities = useQuery(citiesQuery());

  const city = defaultCity?.city ?? saved?.city ?? DEFAULT_CITY.city;
  /** Street fields for a city: the saved ones when they belong to it, the demo address for São Paulo, else empty. */
  const streetFor = (c: string) =>
    saved?.city === c
      ? saved
      : c === DEFAULT_CITY.city
        ? DEMO_ADDRESS
        : { neighborhood: "", street: "", number: "", cep: "" };
  const start = streetFor(city);
  const defaultValues: Address = {
    state: defaultCity?.state ?? saved?.state ?? DEFAULT_CITY.state,
    city,
    neighborhood: start.neighborhood,
    street: start.street,
    number: start.number,
    cep: start.cep,
    complement: saved?.city === city ? (saved.complement ?? "") : "",
    reference: saved?.city === city ? (saved.reference ?? "") : "",
  };

  const form = useForm({
    defaultValues,
    validators: { onSubmit: addressSchema },
    onSubmit: ({ value }) => {
      const address = addressSchema.parse({
        ...value,
        complement: value.complement || undefined,
        reference: value.reference || undefined,
      });
      setAddress(address);
      onSaved(address);
    },
  });

  return (
    <form
      noValidate
      className="grid gap-4"
      onSubmit={(e) => {
        e.preventDefault();
        void form.handleSubmit();
      }}
    >
      <form.Field name="city">
        {(field) => (
          <div className="grid gap-1.5">
            <Label htmlFor="address-city" className="font-bold">
              {t("address.city")}
            </Label>
            {cities.isError ? (
              <div className="flex items-center gap-2 text-sm" role="alert">
                <span className="text-destructive">
                  {t("address.citiesError")}
                </span>
                <Button
                  type="button"
                  variant="ink"
                  className="min-h-11"
                  onClick={() => void cities.refetch()}
                >
                  {t("common.retry")}
                </Button>
              </div>
            ) : (
              <Select
                value={toCityKey(field.state.value)}
                onValueChange={(key) => {
                  const city = cities.data?.find((c) => c.key === key);
                  if (!city) return;
                  if (city.city === field.state.value) return;
                  field.handleChange(city.city);
                  form.setFieldValue("state", city.state);
                  // never keep one city's street under another city
                  const next = streetFor(city.city);
                  form.setFieldValue("neighborhood", next.neighborhood);
                  form.setFieldValue("street", next.street);
                  form.setFieldValue("number", next.number);
                  form.setFieldValue("cep", next.cep);
                }}
              >
                <SelectTrigger
                  id="address-city"
                  className="bg-surface min-h-12 w-full rounded-sm border-2"
                >
                  <SelectValue placeholder={t("address.cityPlaceholder")} />
                </SelectTrigger>
                <SelectContent>
                  {cities.data?.map((c) => (
                    <SelectItem key={c.key} value={c.key}>
                      {c.city} - {c.state}
                    </SelectItem>
                  )) ?? (
                    <SelectItem value={toCityKey(DEFAULT_CITY.city)}>
                      {DEFAULT_CITY.city} - {DEFAULT_CITY.state}
                    </SelectItem>
                  )}
                </SelectContent>
              </Select>
            )}
          </div>
        )}
      </form.Field>

      {TEXT_FIELDS.map(({ name, autoComplete }) => (
        <form.Field key={name} name={name}>
          {(field) => {
            const invalid = field.state.meta.errors.length > 0;
            return (
              <div className="grid gap-1.5">
                <Label htmlFor={`address-${name}`} className="font-bold">
                  {t(`address.${name}`)}
                  {name === "complement" || name === "reference"
                    ? ` (${t("address.optional")})`
                    : ""}
                </Label>
                <Input
                  id={`address-${name}`}
                  className="bg-surface h-12 rounded-sm border-2 text-base"
                  name={name}
                  autoComplete={autoComplete}
                  value={field.state.value ?? ""}
                  aria-invalid={invalid}
                  aria-describedby={
                    invalid ? `address-${name}-error` : undefined
                  }
                  onBlur={field.handleBlur}
                  onChange={(e) => field.handleChange(e.target.value)}
                />
                {invalid && (
                  <p
                    id={`address-${name}-error`}
                    className="text-destructive text-sm"
                  >
                    {t(`address.errors.${name}`)}
                  </p>
                )}
              </div>
            );
          }}
        </form.Field>
      ))}

      <Button type="submit" variant="shu" size="lg" className="mt-1">
        {t("address.save")}
      </Button>
    </form>
  );
}
