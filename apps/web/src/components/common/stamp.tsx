import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

type StampTone = "shu" | "violet" | "ramune";

/** Small tilted "hanko" label in the display font (canvas `.stamp`). */
export function Stamp({
  tone = "shu",
  className,
  children,
}: {
  tone?: StampTone;
  className?: string;
  children: ReactNode;
}) {
  return (
    <span
      className={cn("stamp", tone !== "shu" && `stamp--${tone}`, className)}
    >
      {children}
    </span>
  );
}
