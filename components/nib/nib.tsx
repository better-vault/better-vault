import { useEffect, useRef } from "react";
import { cn } from "@/lib/utils";
import { bringToLife } from "./live";
import { rigs } from "./rigs";

/** Nib's poses (public/art/nib). Those with a rig move. */
export type NibPose =
  | "bottle"
  | "build"
  | "cheer"
  | "fetch"
  | "ink"
  | "key"
  | "make"
  | "parcel"
  | "peek"
  | "puzzled"
  | "read"
  | "shelf"
  | "shy"
  | "sleep"
  | "teach"
  | "team"
  | "think"
  | "thread"
  | "tidy"
  | "yes";

/**
 * The better-vault character, doing what the place is about. It is there for
 * company, so it is hidden from screen readers; the words beside it say
 * everything. Under reduced motion it stays still.
 */
export function Nib({ pose, className }: { pose: NibPose; className?: string }) {
  const image = useRef<HTMLImageElement>(null);

  useEffect(() => {
    const element = image.current;
    const rig = pose in rigs ? rigs[pose as keyof typeof rigs] : undefined;
    const motion = window.matchMedia("(prefers-reduced-motion: no-preference)");
    if (!element || !rig) return;
    let stop = () => {};
    let live = true;
    const start = () => {
      stop();
      stop = () => {};
      if (motion.matches)
        void bringToLife(element, rig, `/art/nib/${pose}-blink.webp`)
          .then((end) => {
            if (live) stop = end;
            else end();
          })
          .catch(() => {
            // The still is enough.
          });
    };
    start();
    motion.addEventListener("change", start);
    return () => {
      live = false;
      motion.removeEventListener("change", start);
      stop();
    };
  }, [pose]);

  return (
    <img
      ref={image}
      src={`/art/nib/${pose}.webp`}
      alt=""
      draggable={false}
      className={cn("pointer-events-none select-none", className)}
    />
  );
}
