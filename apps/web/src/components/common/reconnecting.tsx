import { useTranslation } from "react-i18next";
import { cn } from "@/lib/utils";

/** Shown above data that is still on screen while a refetch keeps failing. */
export function Reconnecting({ className }: { className?: string }) {
  const { t } = useTranslation();
  return (
    <p
      role="status"
      className={cn(
        "bg-muted text-muted-foreground rounded-md px-3 py-2 text-sm",
        className,
      )}
    >
      {t("common.reconnecting")}
    </p>
  );
}
