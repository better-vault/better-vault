import { useCallback, useEffect, useRef, useState, type RefObject } from "react";

/**
 * The YouTube player of a video source, and where it is in the video.
 *
 * The player is YouTube's privacy-enhanced embed (no cookies until it plays).
 * It is driven through the embed's own message protocol (`enablejsapi=1`,
 * then `postMessage`), the one YouTube's iframe API script speaks, so no
 * script from YouTube runs in the page and the CSP stays as it is. Until the
 * player answers, pressing a time starts a new player at that time instead.
 */

const PLAYER_ORIGIN = "https://www.youtube-nocookie.com";
/** How often the page asks the player to start talking, until it does. */
const HELLO_MS = 250;
const HELLO_TRIES = 40;
/** How often the time is worked out between the player's own reports. */
const TICK_MS = 150;

interface PlayerInfo {
  currentTime?: number;
  playerState?: number;
  playbackRate?: number;
}

/** YouTube's player states: 1 playing, 3 buffering. */
const PLAYING = 1;

export interface YouTubeClock {
  /** Seconds into the video, or null before the player has said. */
  time: number | null;
  playing: boolean;
  /** Plays the video from `seconds`. */
  seek: (seconds: number) => void;
  /** The player's iframe, to pass as its `ref`. */
  ref: RefObject<HTMLIFrameElement | null>;
  /** Its address, `key` (a new player when it changes) and load handler. */
  src: string;
  frameKey: string;
  onLoad: () => void;
}

export function useYouTubeClock(id: string): YouTubeClock {
  const ref = useRef<HTMLIFrameElement>(null);
  // Where a new player starts, when the page must start one (before the player answers).
  const [restart, setRestart] = useState<number | null>(null);
  const [time, setTime] = useState<number | null>(null);
  const [playing, setPlaying] = useState(false);
  const ready = useRef(false);
  // The player's last report, to work out the time between reports.
  const last = useRef({ time: 0, at: 0, rate: 1, playing: false });

  const send = useCallback(
    (message: object) => {
      ref.current?.contentWindow?.postMessage(
        JSON.stringify({ ...message, id, channel: "widget" }),
        PLAYER_ORIGIN,
      );
    },
    [id],
  );

  const hello = useRef<ReturnType<typeof setInterval> | null>(null);
  const stopHello = () => {
    if (hello.current) clearInterval(hello.current);
    hello.current = null;
  };

  const onLoad = useCallback(() => {
    ready.current = false;
    stopHello();
    let tries = 0;
    const greet = () => {
      send({ event: "listening" });
      send({ event: "command", func: "addEventListener", args: ["onStateChange"] });
      if (++tries >= HELLO_TRIES) stopHello();
    };
    greet();
    hello.current = setInterval(greet, HELLO_MS);
  }, [send]);

  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      if (event.origin !== PLAYER_ORIGIN || event.source !== ref.current?.contentWindow) return;
      let data: { event?: string; info?: unknown };
      try {
        data = typeof event.data === "string" ? JSON.parse(event.data) : event.data;
      } catch {
        return;
      }
      if (!ready.current) {
        ready.current = true;
        stopHello();
      }
      const now = performance.now();
      const report = last.current;
      if (data.event === "onStateChange" && typeof data.info === "number") {
        report.time = report.playing
          ? report.time + ((now - report.at) / 1000) * report.rate
          : report.time;
        report.at = now;
        report.playing = data.info === PLAYING;
        setPlaying(report.playing);
        return;
      }
      if (data.event !== "infoDelivery" && data.event !== "initialDelivery") return;
      const info = (data.info ?? {}) as PlayerInfo;
      if (typeof info.playbackRate === "number") report.rate = info.playbackRate;
      if (typeof info.playerState === "number") {
        report.playing = info.playerState === PLAYING;
        setPlaying(report.playing);
      }
      if (typeof info.currentTime === "number") {
        report.time = info.currentTime;
        report.at = now;
        setTime(info.currentTime);
      }
    };
    window.addEventListener("message", onMessage);
    return () => {
      window.removeEventListener("message", onMessage);
      stopHello();
    };
  }, []);

  // Between the player's reports, move the time on at the playback rate.
  useEffect(() => {
    if (!playing) return;
    const timer = setInterval(() => {
      const report = last.current;
      if (report.playing)
        setTime(report.time + ((performance.now() - report.at) / 1000) * report.rate);
    }, TICK_MS);
    return () => clearInterval(timer);
  }, [playing]);

  const seek = useCallback(
    (seconds: number) => {
      if (!ready.current) {
        setRestart(seconds);
        return;
      }
      send({ event: "command", func: "seekTo", args: [seconds, true] });
      send({ event: "command", func: "playVideo", args: [] });
      last.current = { ...last.current, time: seconds, at: performance.now() };
      setTime(seconds);
    },
    [send],
  );

  const params = new URLSearchParams({ rel: "0", modestbranding: "1", enablejsapi: "1" });
  // The player answers this page only; the desktop app's app:// page is left to YouTube's default.
  if (/^https?:$/.test(window.location.protocol)) params.set("origin", window.location.origin);
  if (restart !== null) {
    params.set("start", String(Math.floor(restart)));
    params.set("autoplay", "1");
  }
  return {
    time,
    playing,
    seek,
    ref,
    frameKey: String(restart ?? "start"),
    src: `${PLAYER_ORIGIN}/embed/${id}?${params}`,
    onLoad,
  };
}
