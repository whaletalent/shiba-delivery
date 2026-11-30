import { useTranslation } from "react-i18next";
import { cn } from "@/lib/utils";

/** "This is a demo, no real personal data" note (footer and checkout). */
export function DemoNotice({ className }: { className?: string }) {
  const { t } = useTranslation();
  return (
    <p className={cn("text-muted-foreground text-center text-xs", className)}>
      {t("demoNotice.message")}
    </p>
  );
}
