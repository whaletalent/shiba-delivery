import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/** Arch-topped image frame (canvas `.arch`); the child image fills it. */
export function Arch({
  className,
  children,
}: {
  className?: string;
  children: ReactNode;
}) {
  return <div className={cn("arch", className)}>{children}</div>;
}
