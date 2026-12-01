import type { CSSProperties, Ref } from "react";
import { useTranslation } from "react-i18next";
import { cn } from "@/lib/utils";
import type { AudioOverviewData } from "./definition";
import "./hosts.css";

const bars = [0.3, 0.65, 1, 0.48, 0.84, 0.37, 0.72, 0.24];

export function Hosts({
  hosts,
  speaker,
  stageRef,
}: {
  hosts: AudioOverviewData["hosts"];
  speaker: 0 | 1 | null;
  stageRef: Ref<HTMLDivElement>;
}) {
  const { t } = useTranslation("studio");
  const solo = hosts.length === 1;

  return (
    <div
      ref={stageRef}
      className="flex min-h-0 flex-1 flex-col gap-3 p-3 sm:p-5"
      data-speaker={speaker}
    >
      <div className="audio-hosts-well grid min-h-0 flex-1 place-items-center px-2 sm:px-4">
        <div className="audio-hosts-art" data-solo={solo} aria-hidden="true">
          <img
            src={solo ? "/art/hosts/one.webp" : "/art/hosts/two.webp"}
            alt=""
            draggable={false}
          />
          <span className="audio-host-eye audio-host-eye-a" />
          <span className="audio-host-eye audio-host-eye-b" />
          <span className="audio-host-mouth audio-host-mouth-a" />
          {!solo && (
            <>
              <span className="audio-host-eye audio-host-eye-c" />
              <span className="audio-host-eye audio-host-eye-d" />
              <span className="audio-host-mouth audio-host-mouth-b" />
            </>
          )}
        </div>
      </div>
      <div className={cn("grid gap-2.5", !solo && "grid-cols-2")} aria-live="polite">
        {hosts.map((host, index) => {
          const active = index === speaker;
          const status = active
            ? t("audio-overview.viewer.speaking", { name: host.name })
            : host.name;
          return (
            <div
              key={index}
              className={cn(
                "flex min-w-0 items-center justify-between gap-2 px-2 text-sm lg:rounded-2xl lg:px-4 lg:py-3",
                solo && "max-lg:justify-center",
                !solo && index === 1 && "max-lg:justify-end",
                active
                  ? "font-semibold lg:bg-card lg:text-foreground"
                  : "lg:inset-ring lg:inset-ring-current/15",
              )}
              data-active={active}
            >
              <span className="truncate">{status}</span>
              <span
                aria-hidden
                className={cn(
                  "audio-host-wave hidden h-7 shrink-0 items-center gap-[3px] lg:flex",
                  index === 0 ? "text-chart-3" : "text-chart-5",
                )}
              >
                {bars.map((bar, at) => (
                  <span key={at} style={{ "--bar-height": bar } as CSSProperties} />
                ))}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
