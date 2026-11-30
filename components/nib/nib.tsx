import { cn } from "@/lib/utils";

/** Nib's poses (public/art/nib). The moving ones have a still for reduced motion. */
const poses = {
  build: { alive: true },
  bottle: { alive: false },
  cheer: { alive: false },
  fetch: { alive: false },
  ink: { alive: true },
  key: { alive: true },
  make: { alive: true },
  parcel: { alive: false },
  peek: { alive: true },
  puzzled: { alive: false },
  read: { alive: false },
  shelf: { alive: false },
  shy: { alive: false },
  sleep: { alive: false },
  teach: { alive: true },
  team: { alive: true },
  think: { alive: false },
  thread: { alive: false },
  tidy: { alive: false },
  yes: { alive: false },
} as const;

export type NibPose = keyof typeof poses;

/**
 * The better-vault character, doing what the place is about. It is there for
 * company, so it is hidden from screen readers; the words beside it say
 * everything.
 */
export function Nib({ pose, className }: { pose: NibPose; className?: string }) {
  return (
    <picture className="contents" aria-hidden>
      {poses[pose].alive ? (
        <source media="(prefers-reduced-motion: reduce)" srcSet={`/art/nib/${pose}-still.webp`} />
      ) : null}
      <img
        src={`/art/nib/${pose}.webp`}
        alt=""
        draggable={false}
        className={cn("pointer-events-none select-none", className)}
      />
    </picture>
  );
}
