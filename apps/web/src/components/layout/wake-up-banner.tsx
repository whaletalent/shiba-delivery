import { useEffect, useState } from "react";
import { useIsFetching, useIsMutating } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { HoppingDots } from "@/components/common/states";

export const WAKE_UP_DELAY_MS = 3000;

/** Non-blocking notice shown while any request has been pending ≥ 3 s. */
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

  return (
    <div className="wakebar">
      <p role="status" className="wake m-0">
        <HoppingDots />
        {t("wakeUp.message")}
      </p>
    </div>
  );
}
