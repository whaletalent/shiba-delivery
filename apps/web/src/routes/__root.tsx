import type { QueryClient } from "@tanstack/react-query";
import {
  createRootRouteWithContext,
  Outlet,
  useRouterState,
} from "@tanstack/react-router";
import { Footer } from "@/components/layout/footer";
import { Header } from "@/components/layout/header";
import { WakeUpBanner } from "@/components/layout/wake-up-banner";
import { Toaster } from "@/components/ui/sonner";

export type RouterContext = { queryClient: QueryClient };

export const Route = createRootRouteWithContext<RouterContext>()({
  component: RootLayout,
});

/** Full-width shell: each route sets its own width (usually `.wrap`). */
function RootLayout() {
  const isLanding = useRouterState({
    select: (s) => s.matches.some((m) => m.routeId === "/"),
  });
  return (
    <div className="flex min-h-dvh flex-col overflow-x-clip">
      <WakeUpBanner />
      <Header />
      <main className="flex-1">
        <Outlet />
      </main>
      <Footer variant={isLanding ? "full" : "base"} />
      <Toaster />
    </div>
  );
}
