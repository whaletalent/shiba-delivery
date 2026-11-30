import { useTranslation } from "react-i18next";
import { cn } from "@/lib/utils";

export function Stars({
  value,
  className,
}: {
  value: number;
  className?: string;
}) {
  const { t } = useTranslation();
  return (
    <p
      className={cn("text-brand", className)}
      role="img"
      aria-label={t("review.stars", { count: value })}
    >
      {"★".repeat(value)}
      <span className="text-muted-foreground/40">{"★".repeat(5 - value)}</span>
    </p>
  );
}
