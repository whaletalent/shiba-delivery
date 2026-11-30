import { useEffect, useState } from "react";
import { useIsFetching, useIsMutating } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { LoaderCircle } from "lucide-react";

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
    <div
      role="status"
      className="bg-brand/10 text-foreground flex items-center justify-center gap-2 px-4 py-2 text-sm"
    >
      <LoaderCircle className="text-brand size-4 animate-spin" aria-hidden />
      {t("wakeUp.message")}
    </div>
  );
}
