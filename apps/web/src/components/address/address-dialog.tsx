import { useTranslation } from "react-i18next";
import type { Address } from "@shiba/shared";
import { AddressForm } from "@/components/address/address-form";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSaved?: (address: Address) => void;
  defaultCity?: Pick<Address, "city" | "state">;
};

export function AddressDialog({
  open,
  onOpenChange,
  onSaved,
  defaultCity,
}: Props) {
  const { t } = useTranslation();
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-dvh overflow-y-auto sm:max-w-lg">
        <DialogHeader className="pr-12 text-left">
          <DialogTitle>{t("address.title")}</DialogTitle>
          <DialogDescription className="sr-only">
            {t("address.description")}
          </DialogDescription>
        </DialogHeader>
        <AddressForm
          defaultCity={defaultCity}
          onSaved={(address) => {
            onSaved?.(address);
            onOpenChange(false);
          }}
        />
      </DialogContent>
    </Dialog>
  );
}
