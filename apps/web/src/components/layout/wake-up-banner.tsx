import { useEffect, useState } from "react";
import { useIsFetching, useIsMutating } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { ServerState } from "@/components/common/states";

export const WAKE_UP_DELAY_MS = 3000;

/**
 * Non-blocking wine box (canvas `.box--wake`) shown while any request has
 * been pending ≥ 3 s. It floats at the bottom of the viewport (out of the page
 * flow) so the content underneath does not jump.
 */
export function WakeUpBanner() {
  const { t } = useTranslation();
  const pending = useIsFetching() + useIsMutating() > 0;
  const [slow, setSlow] = useState(false);

  useEffect(() => {
    if (!pending) return;
    const timer = setTimeout(() => setSlow(true), WAKE_UP_DELAY_MS);
    return () => {
      clearTimeout(timer);
      setSlow(false);
    };
  }, [pending]);

  if (!pending || !slow) return null;

  // Nothing to retry yet: the request is still pending, so no action.
  return (
    <div className="wakebox">
      <ServerState
        pill={t("wakeUp.message")}
        title={t("wakeUp.title")}
        body={t("wakeUp.body")}
      />
    </div>
  );
}
