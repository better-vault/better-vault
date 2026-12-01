import { useEffect, useRef, type RefObject } from "react";

/** Route the recording through an analyser on first play and drive the artwork directly. */
export function useAudioLevel(audio: HTMLAudioElement | null, art: RefObject<HTMLElement | null>) {
  const resume = useRef<(() => void) | null>(null);

  useEffect(() => {
    const scene = art.current;
    if (!audio || !scene) return;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let context: AudioContext | undefined;
    let analyser: AnalyserNode | undefined;
    let samples: Float32Array<ArrayBuffer> | undefined;
    let frame = 0;
    let level = 0;

    function read() {
      if (!analyser || !samples) return;
      analyser.getFloatTimeDomainData(samples);
      let energy = 0;
      for (const sample of samples) energy += sample * sample;
      const db = 10 * Math.log10(Math.max(1e-10, energy / samples.length));
      const target = Math.max(0, Math.min(1, (db + 48) / 32));
      level += (target - level) * (target > level ? 0.48 : 0.23);
      scene!.style.setProperty("--voice-level", level.toFixed(3));
      frame = requestAnimationFrame(read);
    }

    function stop() {
      cancelAnimationFrame(frame);
      frame = 0;
      level = 0;
      scene!.style.removeProperty("--voice-level");
    }

    const update = () => {
      if (audio.paused || audio.ended || audio.readyState < 3 || document.hidden || motion.matches)
        stop();
      else if (analyser && !frame) frame = requestAnimationFrame(read);
    };

    resume.current = () => {
      if (motion.matches || typeof AudioContext === "undefined") return;
      if (!context) {
        try {
          context = new AudioContext();
          const node = context.createAnalyser();
          node.fftSize = 1024;
          const media = context.createMediaElementSource(audio);
          media.connect(context.destination);
          media.connect(node);
          analyser = node;
          samples = new Float32Array(node.fftSize);
        } catch {
          void context?.close().catch(() => {});
          context = undefined;
          return;
        }
      }
      void context.resume().then(update, () => {});
    };

    const startEvents = ["playing", "seeked"];
    const stopEvents = ["pause", "waiting", "seeking", "ended", "error"];
    startEvents.forEach((event) => audio.addEventListener(event, update));
    stopEvents.forEach((event) => audio.addEventListener(event, stop));
    motion.addEventListener("change", update);
    document.addEventListener("visibilitychange", update);
    return () => {
      resume.current = null;
      startEvents.forEach((event) => audio.removeEventListener(event, update));
      stopEvents.forEach((event) => audio.removeEventListener(event, stop));
      motion.removeEventListener("change", update);
      document.removeEventListener("visibilitychange", update);
      stop();
      analyser = undefined;
      void context?.close().catch(() => {});
    };
  }, [audio, art]);

  return () => resume.current?.();
}
