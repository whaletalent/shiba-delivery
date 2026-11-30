import { useTranslation } from "react-i18next";

/** Shown above data that is still on screen while a refetch keeps failing. */
export function Reconnecting() {
  const { t } = useTranslation();
  return (
    <p
      role="status"
      className="bg-muted text-muted-foreground rounded-md px-3 py-2 text-sm"
    >
      {t("common.reconnecting")}
    </p>
  );
}
