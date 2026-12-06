import { ArrowUpRight01Icon, PlayIcon } from "@hugeicons/core-free-icons";
import {
  Fragment,
  memo,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
  type RefObject,
} from "react";
import { useTranslation } from "react-i18next";
import { Icon } from "@/components/icon";
import { Markdown } from "@/components/chat/markdown";
import { Dialog } from "@/components/panelui/dialog";
import { Button } from "@/components/panelui/button";
import { Sheet } from "@/components/panelui/sheet";
import { useYouTubeClock } from "@/components/sources/youtube-player";
import { loadBlob } from "@/lib/db/blobs";
import { useSourceWithChunks } from "@/lib/db/sources";
import type { Chunk, Source, SourceImage } from "@/lib/db/types";
import { countWords } from "@/lib/format";
import { sourceFormatOf } from "@/lib/sources/formats";
import {
  isSpoken,
  paragraphStarts,
  timeParagraphs,
  type TimedParagraph,
} from "@/lib/sources/follow-along";
import { youTubeId } from "@/lib/sources/youtube";
import { reflow } from "@/lib/sources/reflow";
import { cn } from "@/lib/utils";

interface SourceReaderProps {
  reading: { sourceId: string; passage?: string } | null;
  onClose: () => void;
}

/** Shows a source's text, scrolled to a cited passage when there is one. */
export function SourceReader({ reading, onClose }: SourceReaderProps) {
  const { t: tCommon } = useTranslation();
  return (
    <Sheet side="right" open={reading !== null} onOpenChange={(open) => (open ? null : onClose())}>
      <Sheet.Content
        closeLabel={tCommon("actions.close")}
        className="w-[min(36rem,calc(100vw-2*var(--sheet-gap)))]"
      >
        {reading ? <ReaderBody sourceId={reading.sourceId} passage={reading.passage} /> : null}
      </Sheet.Content>
    </Sheet>
  );
}

function ReaderBody({ sourceId, passage }: { sourceId: string; passage?: string }) {
  const { t, i18n } = useTranslation("sources");
  const read = useSourceWithChunks(sourceId);
  const source = read?.source;
  const chunks = read?.chunks;
  const highlighted = useRef<HTMLDivElement>(null);
  const placed = useMemo(
    () => (source && chunks ? imagesByChunk(source, chunks) : new Map<string, PlacedImage[]>()),
    [source, chunks],
  );

  useEffect(() => {
    if (chunks && passage)
      highlighted.current?.scrollIntoView({ block: "center", behavior: "smooth" });
  }, [chunks, passage]);

  if (!source) return null;
  const words = countWords(source.text);
  const video = source.kind === "youtube" && source.url ? youTubeId(source.url) : null;

  return (
    <>
      <Sheet.Header
        title={source.title}
        description={`${t(`formats.${sourceFormatOf(source)}`)} · ${t("words", { count: words, formattedCount: words.toLocaleString(i18n.language) })}`}
      >
        {source.url ? (
          <a
            href={source.url}
            target="_blank"
            rel="noreferrer"
            className="mt-1 inline-flex w-fit items-center gap-1 text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
          >
            {source.kind === "youtube" ? t("openVideo") : t("openPage")}
            <Icon icon={ArrowUpRight01Icon} size={14} className="rtl:-scale-x-100" />
          </a>
        ) : null}
      </Sheet.Header>
      <Sheet.Body>
        {video && chunks ? (
          <VideoTranscript
            id={video}
            source={source}
            chunks={chunks}
            passage={passage}
            highlighted={highlighted}
          />
        ) : (
          <div className="flex flex-col gap-3 pb-6 text-[0.9375rem] leading-7">
            {chunks?.map((chunk) => {
              const active = chunk.id === passage;
              return (
                <Fragment key={chunk.id}>
                  <div
                    ref={active ? highlighted : undefined}
                    className={cn(
                      "flex flex-col gap-3 rounded-xl transition-colors",
                      active && "-mx-3 bg-info/10 px-3 py-2 ring-1 ring-info/30",
                    )}
                  >
                    {source.kind === "markdown" ? (
                      <Markdown text={chunk.text} bare />
                    ) : (
                      <ChunkWithPictures
                        text={chunk.text}
                        images={placed.get(chunk.id) ?? []}
                        title={source.title}
                      />
                    )}
                  </div>
                  {source.kind === "markdown"
                    ? placed
                        .get(chunk.id)
                        ?.map(({ image }) => (
                          <SourcePicture key={image.blobId} image={image} title={source.title} />
                        ))
                    : null}
                </Fragment>
              );
            })}
          </div>
        )}
      </Sheet.Body>
    </>
  );
}

/** The spoken phrase: which passage it is in and when it starts. */
interface Spoken {
  chunk: number;
  start: number;
}

function spokenAt(timed: TimedParagraph[][], time: number | null): Spoken | null {
  if (time === null) return null;
  for (let chunk = 0; chunk < timed.length; chunk++)
    for (const paragraph of timed[chunk])
      for (const phrase of paragraph.phrases)
        if (isSpoken(phrase, time)) return { chunk, start: phrase.start };
  return null;
}

const reducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** The nearest ancestor that scrolls. */
function scrollParent(element: HTMLElement): HTMLElement | null {
  for (let at = element.parentElement; at; at = at.parentElement) {
    const { overflowY } = getComputedStyle(at);
    if ((overflowY === "auto" || overflowY === "scroll") && at.scrollHeight > at.clientHeight)
      return at;
  }
  return null;
}

/**
 * Scrolls the spoken phrase into the part of the sheet the sticky player
 * leaves visible, about a third of the way down, when it has left the middle
 * of that part; within it, the text stays still so it can be read.
 */
function keepInView(phrase: HTMLElement, player: HTMLElement) {
  const scroller = scrollParent(phrase);
  if (!scroller) return;
  const top = player.getBoundingClientRect().bottom;
  const bottom = scroller.getBoundingClientRect().bottom;
  const height = bottom - top;
  const at = phrase.getBoundingClientRect().top;
  if (at > top + height * 0.15 && at < top + height * 0.7) return;
  scroller.scrollBy({
    top: at - (top + height * 0.3),
    behavior: reducedMotion() ? "auto" : "smooth",
  });
}

/**
 * A YouTube source: the video, and its transcript following along as it
 * plays. The phrase being spoken is marked and kept in view; scrolling the
 * transcript yourself stops that until you press "Follow along" or a time.
 */
function VideoTranscript({
  id,
  source,
  chunks,
  passage,
  highlighted,
}: {
  id: string;
  source: Source;
  chunks: Chunk[];
  passage?: string;
  highlighted: RefObject<HTMLDivElement | null>;
}) {
  const { t } = useTranslation("sources");
  const { time, playing, seek: seekTo, ref: frameRef, src, frameKey, onLoad } = useYouTubeClock(id);
  const starts = useMemo(() => paragraphStarts(source.text), [source.text]);
  const timed = useMemo(
    () => chunks.map((chunk) => timeParagraphs(chunk.text, starts)),
    [chunks, starts],
  );
  const spoken = spokenAt(timed, time);
  const spokenRef = useRef<HTMLSpanElement>(null);
  const [following, setFollowing] = useState(true);

  const playerRef = useRef<HTMLDivElement>(null);
  const spokenKey = spoken ? `${spoken.chunk}:${spoken.start}` : null;
  useEffect(() => {
    if (following && playing && spokenKey && spokenRef.current && playerRef.current)
      keepInView(spokenRef.current, playerRef.current);
  }, [spokenKey, following, playing]);

  const seek = useCallback(
    (seconds: number) => {
      setFollowing(true);
      seekTo(seconds);
    },
    [seekTo],
  );
  const stopFollowing = () => {
    if (playing) setFollowing(false);
  };

  return (
    <>
      <div ref={playerRef} className="sticky top-0 z-10 -mx-1 mb-4 bg-popover px-1 pb-3">
        <iframe
          ref={frameRef}
          key={frameKey}
          src={src}
          onLoad={onLoad}
          title={source.title}
          allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
          allowFullScreen
          referrerPolicy="strict-origin-when-cross-origin"
          className="mx-auto block aspect-video w-full max-w-[25.5rem] overflow-hidden rounded-[1.25rem] bg-muted ring-1 ring-border"
        />
      </div>
      <div
        className="flex flex-col gap-3 pb-6 text-[0.9375rem] leading-7"
        onWheel={stopFollowing}
        onTouchMove={stopFollowing}
      >
        {chunks.map((chunk, index) => {
          const active = chunk.id === passage;
          return (
            <div
              key={chunk.id}
              ref={active ? highlighted : undefined}
              className={cn(
                "flex flex-col gap-3 rounded-xl transition-colors",
                active && "-mx-3 bg-info/10 px-3 py-2 ring-1 ring-info/30",
              )}
            >
              <TranscriptText
                paragraphs={timed[index]}
                spoken={spoken?.chunk === index ? spoken.start : null}
                spokenRef={spokenRef}
                onSeek={seek}
              />
            </div>
          );
        })}
        {playing && !following ? (
          <Button
            type="button"
            variant="default"
            size="sm"
            shape="pill"
            onClick={() => setFollowing(true)}
            className="sticky bottom-4 mx-auto shadow-md"
          >
            <Icon icon={PlayIcon} size={14} />
            {t("followAlong")}
          </Button>
        ) : null}
      </div>
    </>
  );
}

/**
 * A transcript passage: one paragraph per time mark, each mark a button that
 * plays the video from there, and the phrase being spoken marked.
 */
const TranscriptText = memo(function TranscriptText({
  paragraphs,
  spoken,
  spokenRef,
  onSeek,
}: {
  paragraphs: TimedParagraph[];
  /** The start of the phrase being spoken, when it is in this passage. */
  spoken: number | null;
  spokenRef: RefObject<HTMLSpanElement | null>;
  onSeek: (seconds: number) => void;
}) {
  const { t } = useTranslation("sources");
  return paragraphs.map((paragraph, index) => (
    <p key={index}>
      {paragraph.mark && paragraph.start !== null ? (
        <button
          type="button"
          onClick={() => onSeek(paragraph.start ?? 0)}
          aria-label={t("playFrom", { time: paragraph.mark })}
          className="me-2 inline-flex h-6 cursor-pointer items-center rounded-md bg-muted px-1.5 align-[0.1em] font-mono text-xs text-muted-foreground tabular-nums outline-none hover:bg-info hover:text-info-foreground focus-visible:ring-2 focus-visible:ring-ring"
        >
          {paragraph.mark}
        </button>
      ) : null}
      {paragraph.phrases.length === 0
        ? paragraph.text
        : paragraph.phrases.map((phrase, at) => {
            const on = phrase.start === spoken;
            return (
              <span
                key={at}
                ref={on ? spokenRef : undefined}
                aria-current={on ? "true" : undefined}
                className={cn(
                  "rounded-[0.3em] box-decoration-clone transition-colors duration-200 motion-reduce:transition-none",
                  on && "bg-info/20 text-foreground ring-2 ring-info/20",
                )}
              >
                {phrase.text}
              </span>
            );
          })}
    </p>
  ));
});

/** A passage as paragraphs, with the lines a PDF broke joined again. */
function ChunkText({ text }: { text: string }) {
  const blocks = useMemo(() => reflow(text), [text]);
  return blocks.map((block, index) =>
    block.kind === "item" ? (
      <p
        key={index}
        className="relative ps-5 before:absolute before:start-1.5 before:content-['•']"
      >
        {block.text}
      </p>
    ) : (
      <p key={index} className={cn(block.kind === "heading" && "font-medium text-foreground")}>
        {block.text}
      </p>
    ),
  );
}

interface PlacedImage {
  image: SourceImage;
  /** Where in the passage it goes, in characters. */
  offset: number;
}

/** A passage with its pictures where their pages end, and the text between them reflowed. */
function ChunkWithPictures({
  text,
  images,
  title,
}: {
  text: string;
  images: PlacedImage[];
  title: string;
}) {
  if (images.length === 0) return <ChunkText text={text} />;
  const parts: ReactNode[] = [];
  let from = 0;
  images.forEach(({ image, offset }, index) => {
    const piece = text.slice(from, offset);
    if (piece.trim()) parts.push(<ChunkText key={`text-${index}`} text={piece} />);
    parts.push(<SourcePicture key={image.blobId} image={image} title={title} />);
    from = offset;
  });
  const rest = text.slice(from);
  if (rest.trim()) parts.push(<ChunkText key="text-end" text={rest} />);
  return parts;
}

/** Each picture in the passage its page's text ends in. */
function imagesByChunk(source: Source, chunks: Chunk[]): Map<string, PlacedImage[]> {
  const out = new Map<string, PlacedImage[]>();
  if (!source.images?.length || chunks.length === 0) return out;
  const starts: number[] = [];
  const ends: number[] = [];
  let from = 0;
  for (const chunk of chunks) {
    const at = source.text.indexOf(chunk.text, from);
    const start = at >= 0 ? at : from;
    starts.push(start);
    ends.push(start + chunk.text.length);
    from = start + chunk.text.length;
  }
  for (const image of [...source.images].sort((a, b) => a.at - b.at)) {
    let index = ends.findIndex((end) => image.at <= end);
    if (index < 0) index = chunks.length - 1;
    const id = chunks[index].id;
    const offset = Math.min(Math.max(0, image.at - starts[index]), chunks[index].text.length);
    out.set(id, [...(out.get(id) ?? []), { image, offset }]);
  }
  return out;
}

/** A picture from the PDF, loaded from its stored file; pressing it shows it larger. */
function SourcePicture({ image, title }: { image: SourceImage; title: string }) {
  const { t } = useTranslation("sources");
  const { t: tCommon } = useTranslation();
  const [url, setUrl] = useState<string | null>(null);
  const [zoomed, setZoomed] = useState(false);

  useEffect(() => {
    let live = true;
    let made: string | null = null;
    void loadBlob(image.blobId).then((blob) => {
      if (!blob || !live) return;
      made = URL.createObjectURL(blob);
      setUrl(made);
    });
    return () => {
      live = false;
      if (made) URL.revokeObjectURL(made);
    };
  }, [image.blobId]);

  const label = t("picture", { title });
  return (
    <>
      <button
        type="button"
        onClick={() => setZoomed(true)}
        aria-label={label}
        className="block w-full cursor-zoom-in overflow-hidden rounded-xl bg-muted ring-1 ring-border outline-none focus-visible:ring-[3px] focus-visible:ring-ring/40"
        style={{ aspectRatio: `${image.width} / ${image.height}` }}
      >
        {url ? <img src={url} alt="" loading="lazy" className="size-full object-contain" /> : null}
      </button>
      <Dialog open={zoomed} onOpenChange={setZoomed}>
        <Dialog.Content size="lg" closeLabel={tCommon("actions.close")}>
          <Dialog.Header title={label} />
          {url ? (
            <img src={url} alt="" className="max-h-[75vh] w-full rounded-xl object-contain" />
          ) : null}
        </Dialog.Content>
      </Dialog>
    </>
  );
}
