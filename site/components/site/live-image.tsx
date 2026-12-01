"use client";

import { useEffect, useRef, type ComponentProps } from "react";
import { rigs } from "@/lib/site/rigs";
import { bringToLife } from "./live-art";

/** A picture of Nib that moves. The still is what search engines, readers and reduced motion get. */
export function LiveImage({ rig, alt, ...props }: ComponentProps<"img"> & { rig: string }) {
  const image = useRef<HTMLImageElement>(null);

  useEffect(() => {
    const element = image.current;
    const motion = matchMedia("(prefers-reduced-motion: no-preference)");
    if (!element || !rigs[rig]) return;
    let stop = () => {};
    let live = true;
    const start = () => {
      stop();
      stop = () => {};
      if (motion.matches)
        void bringToLife(element, rigs[rig]).then((end) => {
          if (live) stop = end;
          else end();
        });
    };
    start();
    motion.addEventListener("change", start);
    return () => {
      live = false;
      motion.removeEventListener("change", start);
      stop();
    };
  }, [rig]);

  // eslint-disable-next-line @next/next/no-img-element
  return <img ref={image} alt={alt} {...props} />;
}
