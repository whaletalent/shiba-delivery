import type { QueryClient } from "@tanstack/react-query";
import {
  createRootRouteWithContext,
  Link,
  Outlet,
  useRouterState,
} from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { NotFoundState } from "@/components/common/states";
import { Footer } from "@/components/layout/footer";
import { Header } from "@/components/layout/header";
import { WakeUpBanner } from "@/components/layout/wake-up-banner";
import { buttonVariants } from "@/components/ui/button";
import { Toaster } from "@/components/ui/sonner";

export type RouterContext = { queryClient: QueryClient };

export const Route = createRootRouteWithContext<RouterContext>()({
  component: RootLayout,
  notFoundComponent: PageNotFound,
});

function PageNotFound() {
  const { t } = useTranslation();
  return (
    <div className="wrap">
      <NotFoundState
        title={t("notFound.title")}
        body={t("notFound.body")}
        action={
          <Link
            to="/"
            className={buttonVariants({ variant: "peach", size: "lg" })}
          >
            {t("notFound.back")}
          </Link>
        }
      />
    </div>
  );
}

/** Full-width shell: each route sets its own width (usually `.wrap`). */
function RootLayout() {
  const isLanding = useRouterState({
    select: (s) => s.matches.some((m) => m.routeId === "/"),
  });
  return (
    <div className="flex min-h-dvh flex-col overflow-x-clip">
      <Header />
      <main className="flex-1">
        <WakeUpBanner />
        <Outlet />
      </main>
      <Footer variant={isLanding ? "full" : "base"} />
      <Toaster />
    </div>
  );
}
