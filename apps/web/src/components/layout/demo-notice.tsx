import { useTranslation } from "react-i18next";
import { cn } from "@/lib/utils";

/**
 * "Demo project, data deleted after 48 h, no real personal data" note
 * (footer and checkout). Pass classes to restyle it, e.g. on the wine footer.
 */
export function DemoNotice({ className }: { className?: string }) {
  const { t } = useTranslation();
  return (
    <p className={cn("text-muted-foreground text-center text-xs", className)}>
      {t("demoNotice.message")}
    </p>
  );
}
