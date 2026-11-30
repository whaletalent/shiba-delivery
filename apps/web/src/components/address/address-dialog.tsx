import { useTranslation } from "react-i18next";
import type { Address } from "@shiba/shared";
import { AddressForm } from "@/components/address/address-form";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSaved?: (address: Address) => void;
};

export function AddressDialog({ open, onOpenChange, onSaved }: Props) {
  const { t } = useTranslation();
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-dvh overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{t("address.title")}</DialogTitle>
        </DialogHeader>
        <AddressForm
          onSaved={(address) => {
            onSaved?.(address);
            onOpenChange(false);
          }}
        />
      </DialogContent>
    </Dialog>
  );
}
