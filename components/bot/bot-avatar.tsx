import { useEffect, useRef } from "react";
import { botLook } from "@/lib/bot/look";
import type { BotAvatar as BotLook } from "@/lib/db/types";
import { cn } from "@/lib/utils";
import { mountCharacter, type CharacterOptions, type MountedCharacter } from "./character/mount";
import type { Mood } from "./character/pose";

export type BotMood = Mood;

/**
 * A bot: better-vault's seated robot (./character), in the bot's colour and
 * wearing its items. Where it is small, only its face is shown. Its mood shows
 * what the bot is doing (thinking while it works, happy when it is done), so
 * no spinner is needed.
 */
export function BotAvatar({
  avatar,
  size,
  mood = "idle",
  followPointer = false,
  still = false,
  close,
  label = "",
  className,
}: {
  avatar: BotLook;
  size: number;
  mood?: BotMood;
  followPointer?: boolean;
  /** One drawing at rest, never animated: for rows of small previews. */
  still?: boolean;
  /** Only the part where this slot's item is worn. */
  close?: CharacterOptions["close"];
  /** Its accessible name; empty when a name is shown beside it. */
  label?: string;
  className?: string;
}) {
  const host = useRef<HTMLCanvasElement>(null);
  const mounted = useRef<MountedCharacter | null>(null);
  const options: CharacterOptions = {
    look: botLook(avatar),
    size,
    mood,
    followPointer,
    still,
    close,
  };

  useEffect(() => {
    if (!host.current) return;
    mounted.current = mountCharacter(host.current, options);
    return () => {
      mounted.current?.destroy();
      mounted.current = null;
    };
    // Mounted once; later changes go through `update` below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    mounted.current?.update(options);
  });

  return (
    <canvas
      ref={host}
      role={label ? "img" : undefined}
      aria-label={label || undefined}
      aria-hidden={label ? undefined : true}
      className={cn("shrink-0", className)}
      style={{ width: size, height: size }}
    />
  );
}
