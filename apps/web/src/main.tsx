import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { QueryClientProvider } from "@tanstack/react-query";
import { createRouter, RouterProvider } from "@tanstack/react-router";
import "./index.css";
import i18n from "./i18n";
import { API_URL } from "./lib/api";
import { queryClient } from "./lib/query-client";
import { routeTree } from "./routeTree.gen";

// Start waking the free-tier API as early as possible.
void fetch(`${API_URL}/health`).catch(() => undefined);

document.documentElement.lang = i18n.resolvedLanguage ?? "en";
i18n.on("languageChanged", (lng) => {
  document.documentElement.lang = lng;
});

const router = createRouter({
  routeTree,
  context: { queryClient },
  basepath: import.meta.env.BASE_URL,
  defaultPreload: "intent",
  scrollRestoration: true,
});

declare module "@tanstack/react-router" {
  interface Register {
    router: typeof router;
  }
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>
  </StrictMode>,
);
