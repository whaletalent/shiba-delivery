import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { ServerState } from "./states";

type Props = { onRetry: () => void };

/** Failed request: the wine server box with a retry button. */
export function QueryError({ onRetry }: Props) {
  const { t } = useTranslation();
  return (
    <ServerState
      role="alert"
      title={t("common.error")}
      body={t("common.errorBody")}
      action={
        <Button variant="peach" size="lg" onClick={onRetry}>
          {t("common.retry")}
        </Button>
      }
    />
  );
}
