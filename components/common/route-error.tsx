import { useTranslation } from "react-i18next";
import { useRouteError } from "react-router";
import { NibEmpty } from "@/components/nib/nib-empty";
import { Button } from "@/components/panelui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { routes } from "@/lib/routes";

/** Shown in place of a page that failed, with a way back. */
export function RouteError() {
  const { t } = useTranslation();
  const error = useRouteError();
  const detail = error instanceof Error ? error.message : String(error ?? "");
  return (
    <ScrollArea className="h-dvh bg-[radial-gradient(circle,theme(colors.border)_1px,transparent_1px)] bg-size-[26px_26px]">
      <main className="flex min-h-full items-center">
        <NibEmpty
          pose="puzzled"
          heading="h1"
          title={t("crash.title")}
          text={t("crash.description")}
          detail={
            detail ? (
              <p className="mt-5 max-w-full rounded-xl border bg-card px-3 py-2 font-mono text-xs break-all text-muted-foreground">
                {detail}
              </p>
            ) : null
          }
        >
          <Button size="lg" onClick={() => window.location.reload()}>
            {t("crash.reload")}
          </Button>
          <Button size="lg" variant="outline" onClick={() => window.location.assign(routes.home)}>
            {t("crash.home")}
          </Button>
        </NibEmpty>
      </main>
    </ScrollArea>
  );
}
