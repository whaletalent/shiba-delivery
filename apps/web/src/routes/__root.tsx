import type { QueryClient } from "@tanstack/react-query";
import { createRootRouteWithContext, Outlet } from "@tanstack/react-router";
import { DemoNotice } from "@/components/layout/demo-notice";
import { Header } from "@/components/layout/header";
import { WakeUpBanner } from "@/components/layout/wake-up-banner";
import { Toaster } from "@/components/ui/sonner";

export type RouterContext = { queryClient: QueryClient };

export const Route = createRootRouteWithContext<RouterContext>()({
  component: RootLayout,
});

function RootLayout() {
  return (
    <div className="flex min-h-dvh flex-col">
      <WakeUpBanner />
      <Header />
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-6">
        <Outlet />
      </main>
      <footer className="border-t px-4 py-4">
        <DemoNotice />
      </footer>
      <Toaster />
    </div>
  );
}
