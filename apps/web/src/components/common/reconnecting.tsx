import { useTranslation } from "react-i18next";
import { cn } from "@/lib/utils";
import { HoppingDots } from "./states";

/** Shown above data that is still on screen while a refetch keeps failing. */
export function Reconnecting({ className }: { className?: string }) {
  const { t } = useTranslation();
  return (
    <p role="status" className={cn("reconn", className)}>
      <HoppingDots />
      {t("common.reconnecting")}
    </p>
  );
}
