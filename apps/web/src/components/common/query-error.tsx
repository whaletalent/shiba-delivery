import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";

type Props = { onRetry: () => void };

export function QueryError({ onRetry }: Props) {
  const { t } = useTranslation();
  return (
    <div
      role="alert"
      className="flex flex-col items-center gap-3 py-10 text-center"
    >
      <p className="text-muted-foreground">{t("common.error")}</p>
      <Button variant="ink" size="lg" onClick={onRetry}>
        {t("common.retry")}
      </Button>
    </div>
  );
}
