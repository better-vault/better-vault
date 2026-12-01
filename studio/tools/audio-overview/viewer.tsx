import {
  ArrowLeft01Icon,
  Download04Icon,
  GoBackward15SecIcon,
  GoForward15SecIcon,
  PauseIcon,
  PlayIcon,
} from "@hugeicons/core-free-icons";
import {
  Fragment,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
  type Ref,
} from "react";
import { useTranslation } from "react-i18next";
import { Citation } from "@/components/chat/citation";
import { Icon } from "@/components/icon";
import { Button } from "@/components/panelui/button";
import { Soundwave } from "@/components/panelui/soundwave";
import { ScrollArea } from "@/components/ui/scroll-area";
import { loadBlob } from "@/lib/db/blobs";
import { cn } from "@/lib/utils";
import type { ToolViewerProps } from "@/studio/shared/form";
import { OutputMenu } from "@/studio/shared/output-menu";
import type { AudioOverviewData } from "./definition";
import { Hosts } from "./hosts";
import { useAudioLevel } from "./use-audio-level";

const speeds = [1, 1.25, 1.5, 2] as const;
/** How many bars the recording's shape is drawn with. */
const BARS = 120;

/** The recording, its hosts, and the transcript that follows playback. */
export function AudioOverviewViewer({
  data,
  title,
  chrome,
  onOpenPassage,
}: ToolViewerProps<AudioOverviewData>) {
  const { t } = useTranslation("studio");
  const [audio, setAudio] = useState<HTMLAudioElement | null>(null);
  // The same element as `audio`, for changing playback; state is only read.
  const player = useRef<HTMLAudioElement | null>(null);
  const [missing, setMissing] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [time, setTime] = useState(0);
  const [duration, setDuration] = useState(data.audio.duration);
  const [speed, setSpeed] = useState<(typeof speeds)[number]>(1);
  const [levels, setLevels] = useState<number[] | null>(null);
  const activeLine = useRef<HTMLLIElement | null>(null);
  const stage = useRef<HTMLDivElement>(null);
  const resumeAnalyser = useAudioLevel(audio, stage);

  // The recording, from the notebook's files, as an <audio> element.
  useEffect(() => {
    let url: string | null = null;
    let element: HTMLAudioElement | null = null;
    let live = true;
    void loadBlob(data.audio.fileId).then(async (blob) => {
      if (!live) return;
      if (!blob) {
        setMissing(true);
        return;
      }
      url = URL.createObjectURL(blob);
      element = new Audio(url);
      element.preload = "auto";
      element.addEventListener("play", () => setPlaying(true));
      element.addEventListener("pause", () => setPlaying(false));
      element.addEventListener("ended", () => setPlaying(false));
      element.addEventListener("timeupdate", () => setTime(element!.currentTime));
      element.addEventListener("loadedmetadata", () => {
        if (Number.isFinite(element!.duration)) setDuration(element!.duration);
      });
      player.current = element;
      setAudio(element);
      const shape = await shapeOf(blob);
      if (live) setLevels(shape);
    });
    return () => {
      live = false;
      element?.pause();
      if (url) URL.revokeObjectURL(url);
    };
  }, [data.audio.fileId]);

  useEffect(() => {
    if (player.current) player.current.playbackRate = speed;
  }, [audio, speed]);

  const current = useMemo(() => {
    let last = -1;
    data.turns.forEach((turn, at) => {
      if (turn.start <= time) last = at;
    });
    return last;
  }, [data.turns, time]);

  // The transcript keeps the line being spoken in view.
  useEffect(() => {
    if (!playing) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    activeLine.current?.scrollIntoView({
      block: "nearest",
      behavior: reduced ? "instant" : "smooth",
    });
  }, [current, playing]);

  const seek = (seconds: number) => {
    const element = player.current;
    if (!element) return;
    element.currentTime = Math.max(0, Math.min(duration, seconds));
    setTime(element.currentTime);
  };
  const toggle = () => {
    const element = player.current;
    if (!element) return;
    if (element.paused) {
      resumeAnalyser();
      void element.play().catch(() => {});
    } else element.pause();
  };

  const turn = data.turns[current];
  const speaker = playing && turn && time < turn.end ? turn.speaker : null;
  const progress = duration > 0 ? time / duration : 0;
  const download = chrome?.downloads.find((item) => item.format === "mp3");
  const stageColor = "lg:bg-pad lg:text-on-pad lg:dark:bg-night-edge lg:dark:text-ice";

  return (
    <div className="grid min-h-[30rem] min-w-0 flex-1 grid-rows-[auto_auto_minmax(0,1fr)_auto] gap-y-2 lg:grid-cols-[minmax(0,3fr)_minmax(0,4fr)] lg:grid-rows-[auto_minmax(0,1fr)_auto] lg:gap-x-3 lg:gap-y-0">
      <header
        className={cn(
          "flex items-center gap-2 rounded-t-[1.75rem] lg:col-start-1 lg:row-start-1 lg:p-3 lg:pb-0",
          stageColor,
        )}
      >
        {chrome && (
          <Button
            variant="ghost"
            size="icon"
            aria-label={t("viewer.back")}
            onClick={chrome.onClose}
          >
            <Icon icon={ArrowLeft01Icon} size={18} className="rtl:rotate-180" />
          </Button>
        )}
        <div className="min-w-0 flex-1 px-1 text-center lg:text-start">
          <h2 className="truncate text-base font-semibold" title={title}>
            {title}
          </h2>
          {chrome && <p className="truncate text-xs opacity-75">{chrome.meta}</p>}
        </div>
        {chrome && <OutputMenu chrome={chrome} />}
      </header>

      <div className="flex min-h-0 flex-col rounded-[1.75rem] bg-pad text-on-pad lg:col-start-1 lg:row-start-2 lg:rounded-t-none dark:bg-night-edge dark:text-ice">
        {missing ? (
          <p className="grid flex-1 place-items-center p-6 text-center text-sm">
            {t("audio-overview.viewer.missing")}
          </p>
        ) : (
          <Hosts hosts={data.hosts} speaker={speaker} stageRef={stage} />
        )}
      </div>

      <section
        aria-label={t("audio-overview.viewer.transcript")}
        className="flex min-h-0 flex-col overflow-hidden lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:rounded-[1.75rem] lg:border lg:border-border"
      >
        <header className="px-3 pt-1 pb-2 lg:px-9 lg:pt-5">
          <h3 className="text-sm font-semibold">{t("audio-overview.viewer.transcript")}</h3>
        </header>
        <ScrollArea className="min-h-0 flex-1">
          <ol className="flex flex-col gap-1 px-2 pb-3 lg:px-4">
            {data.turns.map((turn, index) => (
              <TranscriptLine
                key={index}
                lineRef={index === current ? activeLine : undefined}
                name={
                  data.hosts.length > 1
                    ? (data.hosts[turn.speaker] ?? data.hosts[0]).name
                    : undefined
                }
                timecode={clock(turn.start)}
                speaker={turn.speaker}
                active={index === current}
                onSelect={() => seek(turn.start)}
              >
                {turn.text}
                {turn.cites
                  .map((n) => data.passages.find((passage) => passage.n === n))
                  .filter((passage) => passage !== undefined)
                  .map((passage) => (
                    <span key={passage.n} onClick={(event) => event.stopPropagation()}>
                      <Citation
                        passage={passage}
                        numbers={[passage.n]}
                        onOpen={onOpenPassage}
                        className="ms-1 bg-card align-middle text-[0.75em] text-foreground ring-1 ring-border"
                      />
                    </span>
                  ))}
              </TranscriptLine>
            ))}
          </ol>
        </ScrollArea>
      </section>

      {!missing && (
        <footer className="grid items-center gap-x-5 gap-y-1 border-t border-border px-2 pt-2 lg:col-span-2 lg:mt-3 lg:grid-cols-[auto_minmax(0,1fr)_auto] lg:rounded-[1.75rem] lg:border lg:px-5 lg:py-3">
          <div className="min-w-0 lg:col-start-2 lg:row-start-1">
            <Timeline
              data={data}
              duration={duration}
              current={current}
              levels={levels}
              progress={progress}
              onSeek={seek}
            />
            <div
              className="mt-1 flex items-center justify-between font-mono text-xs text-muted-foreground tabular-nums"
              dir="ltr"
            >
              <span className="text-foreground">{clock(time)}</span>
              <span>
                {current >= 0 &&
                  t("audio-overview.viewer.turnOf", {
                    turn: current + 1,
                    total: data.turns.length,
                  })}
              </span>
              <span>{clock(duration)}</span>
            </div>
          </div>
          <div className="grid grid-cols-[1fr_auto_1fr] items-center justify-items-center gap-1 lg:contents">
            <Button
              variant="secondary"
              size="sm"
              className="w-12 font-mono tabular-nums max-lg:col-start-1 max-lg:row-start-1 max-lg:justify-self-start lg:col-start-3 lg:row-start-1 lg:me-12"
              aria-label={t("audio-overview.viewer.speed", { speed })}
              onClick={() => setSpeed(speeds[(speeds.indexOf(speed) + 1) % speeds.length])}
            >
              {speed}×
            </Button>
            <div className="col-span-3 col-start-1 row-start-1 flex items-center justify-center gap-1 sm:gap-2 lg:col-span-1">
              <Button
                variant="ghost"
                size="icon"
                aria-label={t("audio-overview.viewer.back15")}
                title={t("audio-overview.viewer.back15")}
                onClick={() => seek(time - 15)}
                disabled={!audio}
              >
                <Icon icon={GoBackward15SecIcon} size={18} />
              </Button>
              <Button
                size="icon-lg"
                className="size-12 rounded-2xl sm:size-14 sm:rounded-[1.25rem]"
                aria-label={
                  playing ? t("audio-overview.viewer.pause") : t("audio-overview.viewer.play")
                }
                onClick={toggle}
                disabled={!audio}
              >
                <Icon icon={playing ? PauseIcon : PlayIcon} size={22} />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                aria-label={t("audio-overview.viewer.forward15")}
                title={t("audio-overview.viewer.forward15")}
                onClick={() => seek(time + 15)}
                disabled={!audio}
              >
                <Icon icon={GoForward15SecIcon} size={18} />
              </Button>
            </div>
            {download && (
              <Button
                variant="ghost"
                size="icon"
                className="col-start-3 row-start-1 justify-self-end"
                aria-label={t("audio-overview.viewer.download")}
                title={t("audio-overview.viewer.download")}
                onClick={download.onSelect}
                disabled={chrome?.busy}
              >
                <Icon icon={Download04Icon} size={18} />
              </Button>
            )}
          </div>
        </footer>
      )}
    </div>
  );
}

const hostName = ["audio-speaker-a", "audio-speaker-b"] as const;
const hostTint = ["bg-chart-3/10", "bg-chart-5/10"] as const;
const hostTurn = ["bg-chart-3", "bg-chart-5"] as const;
const hostInk = ["var(--chart-3)", "var(--chart-5)"];

function TranscriptLine({
  lineRef,
  name,
  timecode,
  speaker,
  active,
  onSelect,
  children,
}: {
  lineRef?: Ref<HTMLLIElement>;
  name?: string;
  timecode: string;
  speaker: 0 | 1;
  active: boolean;
  onSelect: () => void;
  children: ReactNode;
}) {
  const id = useId();
  return (
    <li
      ref={lineRef}
      className={cn(
        "relative grid cursor-pointer rounded-2xl p-2 lg:grid-cols-[3.25rem_minmax(0,1fr)] lg:gap-4 lg:px-5 lg:py-3",
        active ? hostTint[speaker] : "hover:bg-muted/50",
      )}
      onClick={onSelect}
    >
      <button
        type="button"
        aria-labelledby={`${id}-time ${name ? `${id}-speaker ` : ""}${id}-line`}
        aria-current={active ? "true" : undefined}
        className="pointer-events-none absolute inset-0 rounded-[inherit] outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset"
      />
      <span
        id={`${id}-time`}
        dir="ltr"
        className="font-mono text-xs leading-6 text-muted-foreground tabular-nums max-lg:sr-only"
      >
        {timecode}
      </span>
      <div>
        {name && (
          <span
            id={`${id}-speaker`}
            className={cn("block text-[0.8125rem] font-semibold", hostName[speaker])}
          >
            {name}
          </span>
        )}
        <p
          id={`${id}-line`}
          className={cn(
            "leading-snug break-words",
            active
              ? "text-xl tracking-tight lg:text-2xl"
              : "text-sm text-muted-foreground lg:text-base",
          )}
        >
          {children}
        </p>
      </div>
    </li>
  );
}

/**
 * The recording: its shape, played part in full ink, and under it each turn
 * as a mark in its host's neutral step, the one being spoken in the accent.
 * Pressing or dragging anywhere moves the playhead.
 */
function Timeline({
  data,
  duration,
  current,
  levels,
  progress,
  onSeek,
}: {
  data: AudioOverviewData;
  duration: number;
  current: number;
  levels: number[] | null;
  progress: number;
  onSeek: (seconds: number) => void;
}) {
  const { t } = useTranslation("studio");
  const ref = useRef<HTMLDivElement>(null);
  const inkId = `audio-ink-${useId().replace(/[^\w-]/g, "")}`;
  const at = (clientX: number) => {
    const box = ref.current?.getBoundingClientRect();
    return box ? Math.max(0, Math.min(1, (clientX - box.left) / box.width)) * duration : 0;
  };
  const total = duration || 1;
  return (
    <div
      ref={ref}
      dir="ltr"
      role="slider"
      tabIndex={0}
      aria-label={t("audio-overview.viewer.seek")}
      aria-valuemin={0}
      aria-valuemax={Math.round(duration)}
      aria-valuenow={Math.round(progress * duration)}
      aria-valuetext={clock(progress * duration)}
      className="flex cursor-pointer flex-col gap-1.5 rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-ring"
      onPointerDown={(event) => {
        event.currentTarget.setPointerCapture(event.pointerId);
        onSeek(at(event.clientX));
      }}
      onPointerMove={(event) => {
        if (event.currentTarget.hasPointerCapture(event.pointerId)) onSeek(at(event.clientX));
      }}
      onKeyDown={(event) => {
        if (event.key === "ArrowRight") onSeek(progress * duration + 5);
        if (event.key === "ArrowLeft") onSeek(progress * duration - 5);
      }}
    >
      <svg aria-hidden className="absolute size-0">
        <defs>
          <linearGradient id={inkId} gradientUnits="userSpaceOnUse" x1="0%" x2="100%">
            {data.turns.map((turn, index) => (
              <Fragment key={index}>
                <stop
                  offset={Math.max(0, Math.min(1, turn.start / total))}
                  stopColor={hostInk[turn.speaker]}
                />
                <stop
                  offset={Math.max(0, Math.min(1, turn.end / total))}
                  stopColor={hostInk[turn.speaker]}
                />
              </Fragment>
            ))}
          </linearGradient>
        </defs>
      </svg>
      <Soundwave
        aria-hidden
        variant="bars"
        levels={levels ?? Array.from({ length: BARS }, () => 0.12)}
        progress={progress}
        bars={BARS}
        barWidth={2}
        height={44}
        centered
        className="audio-overview-wave text-foreground"
        style={
          data.turns.length ? ({ "--audio-ink": `url(#${inkId})` } as CSSProperties) : undefined
        }
        label={t("audio-overview.viewer.seek")}
      />
      <div aria-hidden className="flex h-1 gap-px">
        {data.turns.map((turn, index) => (
          <span
            key={index}
            className={cn(
              "h-full rounded-[1px] transition-opacity",
              hostTurn[turn.speaker],
              index === current ? "opacity-100" : "opacity-30",
            )}
            style={{ width: `${((turn.end - turn.start) / total) * 100}%` }}
          />
        ))}
      </div>
    </div>
  );
}

/** The loudness of the recording in `BARS` slices, 0 to 1, for the timeline. */
async function shapeOf(blob: Blob): Promise<number[] | null> {
  try {
    const decoded = await new OfflineAudioContext(1, 1, 44_100).decodeAudioData(
      await blob.arrayBuffer(),
    );
    const samples = decoded.getChannelData(0);
    const size = Math.floor(samples.length / BARS);
    const rms: number[] = [];
    for (let bar = 0; bar < BARS; bar++) {
      let sum = 0;
      for (let at = bar * size; at < (bar + 1) * size; at += 16) sum += samples[at] * samples[at];
      rms.push(Math.sqrt(sum / Math.max(1, size / 16)));
    }
    const peak = Math.max(...rms, 1e-6);
    return rms.map((value) => Math.max(0.08, value / peak));
  } catch {
    return null;
  }
}

function clock(seconds: number): string {
  const total = Math.max(0, Math.floor(seconds));
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, "0")}`;
}
