import { cn } from "@/lib/utils";

/** The pixel scenes in public/art/scenes: a loop, and the still shown under reduced motion. */
export type PixelSceneName =
  | "evening"
  | "door"
  | "lights"
  | "library"
  | "dawn"
  | "update-sky"
  | "update-ready"
  | "update-open"
  | "update-parcel";

interface PixelSceneProps {
  name: PixelSceneName;
  /** What the scene shows; empty when the text beside it already says so. */
  alt?: string;
  className?: string;
}

export function PixelScene({ name, alt = "", className }: PixelSceneProps) {
  return (
    <picture className="contents">
      <source media="(prefers-reduced-motion: reduce)" srcSet={`/art/scenes/${name}-still.webp`} />
      <img
        src={`/art/scenes/${name}.webp`}
        alt={alt}
        draggable={false}
        className={cn("select-none [image-rendering:pixelated]", className)}
      />
    </picture>
  );
}
