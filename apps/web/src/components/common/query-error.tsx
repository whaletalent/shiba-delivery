import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import "./states.css";

type Props = { onRetry: () => void };

/** Wine box with a retry button (canvas States.dc.html `.box--wake`). */
export function QueryError({ onRetry }: Props) {
  const { t } = useTranslation();
  return (
    <div role="alert" className="state state--error">
      <h2>{t("common.error")}</h2>
      <p>{t("common.errorBody")}</p>
      <Button variant="peach" size="lg" onClick={onRetry}>
        {t("common.retry")}
      </Button>
    </div>
  );
}
