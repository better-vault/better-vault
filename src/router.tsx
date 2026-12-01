import { useTranslation } from "react-i18next";
import { createBrowserRouter, Outlet, useParams } from "react-router";
import { RouteError } from "@/components/common/route-error";
import { AppProviders } from "@/components/providers/app-providers";
import { I18nProvider } from "@/components/providers/i18n-provider";
import { routes } from "@/lib/routes";

function RouteLoading() {
  const { t } = useTranslation();
  return (
    <div role="status" className="grid h-dvh place-items-center text-sm text-muted-foreground">
      {t("status.loading")}
    </div>
  );
}

// The eager parent owns both the initial fallback and failures loading its page chunks.
const fallback = (
  <I18nProvider>
    <RouteLoading />
  </I18nProvider>
);
const errorElement = (
  <I18nProvider>
    <RouteError />
  </I18nProvider>
);

/** The app's pages; their paths come from lib/routes.ts. Each page loads on first visit. */
export const router = createBrowserRouter([
  // A sign-in popup's landing page, without the app around it.
  {
    path: "/oauth/callback",
    hydrateFallbackElement: fallback,
    errorElement,
    lazy: async () => ({ Component: (await import("./oauth-callback")).OAuthCallback }),
  },
  {
    hydrateFallbackElement: fallback,
    errorElement,
    element: (
      <AppProviders>
        <Outlet />
      </AppProviders>
    ),
    children: [
      {
        path: routes.home,
        lazy: async () => ({
          Component: (await import("@/components/home/notebook-home")).NotebookHome,
        }),
      },
      {
        path: routes.notebook(":id"),
        lazy: async () => {
          const { Workspace } = await import("@/components/workspace/workspace");
          function NotebookPage() {
            const { id = "" } = useParams();
            // A new key per notebook, so switching notebooks starts from a clean screen.
            return <Workspace key={id} notebookId={id} />;
          }
          return { Component: NotebookPage };
        },
      },
      {
        path: "*",
        lazy: async () => ({
          Component: (await import("@/components/home/notebook-home")).NotebookHome,
        }),
      },
    ],
  },
]);
