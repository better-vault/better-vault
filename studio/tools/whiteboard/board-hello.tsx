import { useEffect, useId, useRef, useSyncExternalStore } from "react";
import { useTranslation } from "react-i18next";
import { isRightToLeft } from "@/lib/text/direction";
import { brushMotion, ease } from "./brush-motion";
import { NibBrush } from "./nib-brush";

const phoneQuery = "(max-width: 639px)";
const isPhone = () => window.matchMedia(phoneQuery).matches;
function watchPhone(change: () => void) {
  const query = window.matchMedia(phoneQuery);
  query.addEventListener("change", change);
  return () => query.removeEventListener("change", change);
}

/** The same unicode ranges the browser uses to select the board's hand fonts. */
function handFontsFor(title: string) {
  const faces = Array.from(document.fonts).filter((face) =>
    /Excalifont|Aref Ruqaa/.test(face.family),
  );
  const ranges = faces.flatMap((face) =>
    face.unicodeRange.split(",").map((range) => {
      const [start, end = start] = range.trim().slice(2).split("-");
      return [parseInt(start.replaceAll("?", "0"), 16), parseInt(end.replaceAll("?", "F"), 16)];
    }),
  );
  return [...title].every((letter) => {
    const code = letter.codePointAt(0)!;
    return (
      /[\s\p{Cf}]/u.test(letter) || ranges.some(([start, end]) => code >= start && code <= end)
    );
  })
    ? [...new Set(faces.map((face) => face.family))]
    : [];
}

export function BoardHello() {
  const { t } = useTranslation("studio");
  const title = t("whiteboard.empty.title");
  const rtl = isRightToLeft(title);
  const phone = useSyncExternalStore(watchPhone, isPhone, () => false);
  const clip = useId();
  const text = useRef<SVGTextElement>(null);
  const reveal = useRef<SVGRectElement>(null);
  const underline = useRef<SVGPathElement>(null);
  const bird = useRef<SVGGElement>(null);
  const sprite = useRef<SVGSVGElement>(null);
  const blink = useRef<SVGImageElement>(null);
  const x = phone ? 305 : 650;
  const y = phone ? 243 : 227;
  const fontSize = Math.min(phone ? 51 : 58, (phone ? 900 : 1250) / Math.max(1, [...title].length));

  useEffect(() => {
    if (
      !text.current ||
      !reveal.current ||
      !underline.current ||
      !bird.current ||
      !sprite.current ||
      !blink.current
    )
      return;
    const words = text.current;
    const rect = reveal.current;
    const line = underline.current;
    const nib = bird.current;
    const spriteCell = sprite.current;
    const eye = blink.current;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0;
    let live = true;

    function prepare(animate: boolean) {
      const { x: left, width } = words.getBBox();
      const right = left + width;
      const from = rtl ? right : left;
      const to = rtl ? left : right;
      const direction = rtl ? -1 : 1;
      const lineY = y + 22;
      // On a phone the whole bird (about 190 wide) has to fit in the 610 of the drawing.
      const restX = !phone
        ? to + direction * 26
        : rtl
          ? Math.max(to + 28, 190)
          : Math.min(to - 28, 420);
      const restY = phone ? y - 71 : lineY + 15;
      const scale = phone ? 0.57 : 1.13;
      const writeX = (progress: number) => from + (to - from) * progress;
      line.setAttribute("d", `M${from} ${lineY} Q${x} ${lineY + 8} ${to} ${lineY - 2}`);
      const length = line.getTotalLength();
      line.style.strokeDasharray = String(length);

      const show = (letters: number, stroke: number, bx: number, by: number, tilt: number) => {
        rect.setAttribute("x", String(rtl ? writeX(letters) - 4 : left - 4));
        rect.setAttribute("width", String(letters === 0 ? 0 : width * letters + 8));
        line.style.strokeDashoffset = String(length * (1 - stroke));
        nib.setAttribute("transform", `translate(${bx} ${by}) rotate(${tilt}) scale(${scale})`);
      };

      if (!animate) {
        spriteCell.setAttribute("viewBox", "0 0 560 376");
        eye.setAttribute("opacity", "0");
        show(1, 1, restX, restY, 0);
        return;
      }

      const move = brushMotion(spriteCell, eye);
      let start = 0;
      const draw = (now: number) => {
        if (!start) start = now;
        const elapsed = (now - start) / 1000;
        const letters = Math.min(1, elapsed / 2.35);
        const lift = ease(Math.min(1, Math.max(0, (elapsed - 2.35) / 0.46)));
        const stroke = ease(Math.min(1, Math.max(0, (elapsed - 2.81) / 0.78)));
        const rest = ease(Math.min(1, Math.max(0, (elapsed - 3.59) / 0.65)));
        let bx = writeX(letters);
        let by = y - 5 + Math.sin(letters * title.length * 3) * 4 * Math.sin(Math.PI * letters);
        if (lift > 0) {
          const point = line.getPointAtLength(length * stroke);
          bx = to + (point.x - to) * lift + (restX - to) * rest;
          by =
            y -
            5 +
            (point.y - y + 5) * lift -
            Math.sin(Math.PI * lift) * 31 +
            (restY - point.y) * rest;
        }
        show(letters, stroke, bx, by, move(now, bx, by, (lift > 0 && lift < 1) || rest > 0));
        if (rest < 1) frame = requestAnimationFrame(draw);
        else prepare(false);
      };
      draw(performance.now());
    }

    const fonts = handFontsFor(title);
    let canWrite = false;
    const syncMotion = () => {
      cancelAnimationFrame(frame);
      prepare(canWrite && !motion.matches);
    };
    syncMotion();
    if (fonts.length) {
      void Promise.all(
        fonts.map((font) => document.fonts.load(`${fontSize}px ${font}`, title)),
      ).then(
        () => {
          if (!live) return;
          canWrite = true;
          syncMotion();
        },
        () => {},
      );
    }
    motion.addEventListener("change", syncMotion);
    return () => {
      live = false;
      cancelAnimationFrame(frame);
      motion.removeEventListener("change", syncMotion);
    };
  }, [title, phone, rtl, x, y, fontSize]);

  return (
    <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-2 p-4 pb-28 text-center select-none">
      <h2 className="sr-only">{title}</h2>
      <svg
        aria-hidden="true"
        className="w-full max-w-[78rem] overflow-visible"
        viewBox={`0 0 ${phone ? 610 : 1240} ${phone ? 281 : 274}`}
      >
        <defs>
          <clipPath id={clip}>
            <rect ref={reveal} x="0" y="0" width="1240" height="274" />
          </clipPath>
        </defs>
        <text
          ref={text}
          x={x}
          y={y}
          textAnchor="middle"
          direction={rtl ? "rtl" : "ltr"}
          fontSize={fontSize}
          clipPath={`url(#${clip})`}
          className="fill-foreground font-hand"
        >
          {title}
        </text>
        <path
          ref={underline}
          fill="none"
          strokeWidth="5"
          strokeLinecap="round"
          className="stroke-info"
        />
        <g ref={bird}>
          <NibBrush sprite={sprite} blink={blink} mirrored={!rtl} />
        </g>
      </svg>
      <p className="max-w-xl text-sm text-balance text-muted-foreground sm:text-base">
        {t("whiteboard.empty.body")}
      </p>
    </div>
  );
}
