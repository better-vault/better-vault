import type { Ref } from "react";

/** One 560×376 cell from the 4×4 brush sprite. The brush tip is the origin. */
export function NibBrush({
  sprite,
  blink,
  mirrored = true,
}: {
  sprite: Ref<SVGSVGElement>;
  blink: Ref<SVGImageElement>;
  mirrored?: boolean;
}) {
  return (
    <g transform={mirrored ? "scale(-1 1)" : undefined}>
      <svg
        ref={sprite}
        x="-324.7"
        y="-198.6"
        width="330"
        height="221.6"
        viewBox="0 0 560 376"
        overflow="hidden"
      >
        <image href="/art/nib/draw-sprite.webp" width="2240" height="1504" />
      </svg>
      <image
        ref={blink}
        href="/art/nib/draw-blink.png"
        x="-80.3"
        y="-104.9"
        width="16.6"
        height="19.1"
        opacity="0"
      />
    </g>
  );
}
