import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Icon } from "@/components/icon";
import type { RecentWork } from "@/lib/db/recent";
import { itemColor } from "@/lib/notebooks/colors";
import { notebookIcon } from "@/lib/notebooks/icons";
import { cn } from "@/lib/utils";
import { audioOverviewData } from "@/studio/tools/audio-overview/definition";
import { dataTableData } from "@/studio/tools/data-table/definition";
import { flashcardsData } from "@/studio/tools/flashcards/definition";
import { mindMapData } from "@/studio/tools/mind-map/definition";
import { quizData } from "@/studio/tools/quiz/definition";
import { reportData } from "@/studio/tools/report/definition";
import { slideDeckData } from "@/studio/tools/slide-deck/definition";
import { studioTools, type StudioToolId } from "@/studio/tools";

/**
 * A small picture of the page a piece of work is on, drawn from the work
 * itself. Everything is sized in `em`, and an `em` is a part of the picture's
 * width, so it scales like a screenshot. Decorative: the card names the work.
 */
export function WorkPreview({ work }: { work: RecentWork }) {
  return (
    <div
      aria-hidden
      className="pointer-events-none h-40 overflow-hidden bg-muted px-4.5 pt-4.5 select-none xl:h-[11.625rem] dark:bg-muted/60"
    >
      <div className="@container h-full">
        <div className="h-full overflow-hidden rounded-t-xl bg-background text-[1.72cqw] leading-[1.5] text-foreground shadow-[0_10px_30px_-16px] ring-1 shadow-foreground/30 ring-foreground/5">
          <Page work={work} />
        </div>
      </div>
    </div>
  );
}

function Page({ work }: { work: RecentWork }) {
  if (work.kind === "note") return <NotePage work={work} />;
  return (
    <div className="flex h-full flex-col">
      <NotebookBar
        title={work.notebook.title}
        tab={work.kind === "output" ? "studio" : work.kind === "chat" ? "chat" : "sources"}
      />
      {work.kind === "chat" ? (
        <ChatPage work={work} />
      ) : work.kind === "output" ? (
        <OutputPage toolId={work.output.toolId} title={work.title} data={work.output.data} />
      ) : (
        <div
          className={cn(
            "m-[1em] mb-0 grid min-h-0 flex-1 place-items-center rounded-t-[1.6em]",
            itemColor(work.notebook.color).tile,
          )}
        >
          <Icon icon={notebookIcon(work.notebook.icon)} size="7em" />
        </div>
      )}
    </div>
  );
}

function NotebookBar({ title, tab }: { title: string; tab: "chat" | "sources" | "studio" }) {
  const { t } = useTranslation("workspace");
  const { t: tSettings } = useTranslation("settings");
  return (
    <div className="grid shrink-0 grid-cols-[1fr_auto_1fr] items-center gap-[1em] px-[1.4em] py-[1em] text-[0.85em]">
      <span className="flex w-fit gap-[1em] rounded-[0.8em] bg-muted px-[1em] py-[0.35em] text-muted-foreground">
        <span>{tSettings("title")}</span>
        <span>{t("create")}</span>
      </span>
      <span className="max-w-[18em] truncate font-semibold">{title}</span>
      <span className="ms-auto flex rounded-[0.8em] bg-muted p-[0.2em] text-muted-foreground">
        {(["chat", "sources", "studio"] as const).map((id) => (
          <span
            key={id}
            className={cn(
              "rounded-[0.65em] px-[0.8em] py-[0.15em]",
              id === tab && "bg-background text-foreground shadow-xs",
            )}
          >
            {t(`tabs.${id}`)}
          </span>
        ))}
      </span>
    </div>
  );
}

function ChatPage({ work }: { work: Extract<RecentWork, { kind: "chat" }> }) {
  return (
    <div className="mx-auto flex w-[44em] max-w-[84%] flex-col gap-[1.4em] pt-[1.6em]">
      {work.question ? (
        <p className="ms-auto line-clamp-2 max-w-[78%] rounded-[1.1em] bg-muted px-[1.1em] py-[0.5em]">
          {work.question}
        </p>
      ) : null}
      <p className="line-clamp-7">{work.answer}</p>
    </div>
  );
}

function NotePage({ work }: { work: Extract<RecentWork, { kind: "note" }> }) {
  const { t } = useTranslation("home");
  const around = work.linked.slice(0, 7);
  return (
    <div className="flex h-full">
      <div className="w-[11em] shrink-0 space-y-[0.6em] bg-muted/60 px-[1.2em] pt-[1.6em] text-[0.8em] text-muted-foreground">
        <p className="pb-[0.6em] font-semibold text-foreground">{t("vaults.appTitle")}</p>
        <p>{t("vaults.recent")}</p>
        <p>{t("vaults.all")}</p>
        <p className="font-medium text-foreground">{t("work.notes")}</p>
        <p>{t("calendar.title")}</p>
      </div>
      <div className="w-[12em] shrink-0 space-y-[0.7em] border-e px-[1.2em] pt-[1.6em] text-[0.8em]">
        <p className="truncate rounded-[0.5em] bg-muted px-[0.6em] py-[0.2em] font-medium">
          {work.title}
        </p>
        {around.map((title) => (
          <p key={title} className="truncate px-[0.6em] text-muted-foreground">
            {title}
          </p>
        ))}
      </div>
      <div className="min-w-0 flex-1">
        {around.length > 0 ? (
          <NoteGraph title={work.title} around={around} />
        ) : (
          <div className="px-[2.4em] pt-[1.8em]">
            <p className="truncate text-[2em] font-bold tracking-tight">{work.title}</p>
            <p className="mt-[0.6em] line-clamp-6 text-muted-foreground">
              {work.note.body.replace(/^---[\s\S]*?\n---\n/, "").replace(/[#*_`>[\]]+/g, "")}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

/** The note in the middle of those it is linked with, as the graph draws them. */
function NoteGraph({ title, around }: { title: string; around: string[] }) {
  const [cx, cy] = [150, 92];
  const places = around.map((name, at) => {
    const turn = (at / around.length) * Math.PI * 2 - Math.PI / 2 + 0.35;
    return { name, x: cx + Math.cos(turn) * 104, y: cy + Math.sin(turn) * 62 };
  });
  const short = (text: string) => (text.length > 20 ? `${text.slice(0, 19)}…` : text);
  return (
    <svg viewBox="0 0 300 190" className="size-full" preserveAspectRatio="xMidYMin meet">
      {places.map(({ name, x, y }) => (
        <line key={name} x1={cx} y1={cy} x2={x} y2={y} className="stroke-night-line/70" />
      ))}
      {places.map(({ name, x, y }) => (
        <g key={name}>
          <circle cx={x} cy={y} r={5} className="fill-chart-2" />
          <text x={x} y={y + 13} textAnchor="middle" fontSize={7} className="fill-foreground">
            {short(name)}
          </text>
        </g>
      ))}
      <circle cx={cx} cy={cy} r={12} className="fill-pad" />
      <circle cx={cx} cy={cy} r={9} className="fill-on-pad" />
      <text
        x={cx}
        y={cy + 22}
        textAnchor="middle"
        fontSize={8}
        fontWeight={600}
        className="fill-foreground"
      >
        {short(title)}
      </text>
    </svg>
  );
}

/** The tab's page, on the ground its tool has. */
function Ground({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <div
      className={cn(
        "mx-[1em] flex min-h-0 flex-1 flex-col overflow-hidden rounded-t-[1.6em]",
        className,
      )}
    >
      {children}
    </div>
  );
}

function OutputPage({ toolId, title, data }: { toolId: string; title: string; data: unknown }) {
  const heading = <p className="truncate px-[1.4em] pt-[0.8em] font-semibold">{title}</p>;
  switch (toolId) {
    case "audio-overview": {
      const audio = audioOverviewData.safeParse(data);
      if (!audio.success) break;
      const { hosts, turns } = audio.data;
      return (
        <div className="mx-[1em] flex min-h-0 flex-1 gap-[0.8em]">
          <div className="flex w-[42%] flex-col overflow-hidden rounded-t-[1.6em] bg-pad text-on-pad dark:bg-night-edge dark:text-ice">
            {heading}
            <img
              src={hosts.length === 1 ? "/art/hosts/one.webp" : "/art/hosts/two.webp"}
              alt=""
              className="m-auto w-[88%]"
            />
          </div>
          <div className="min-w-0 flex-1 space-y-[0.9em] pt-[0.6em]">
            {turns.slice(0, 6).map((turn, at) => (
              <div
                key={at}
                className={cn(
                  "px-[1em]",
                  at === 1 &&
                    "rounded-[1em] bg-ice py-[0.5em] text-on-pad dark:bg-info/20 dark:text-foreground",
                )}
              >
                <p
                  className={cn(
                    "text-[0.75em] font-medium",
                    turn.speaker === 0 ? "text-chart-3" : "text-chart-5",
                  )}
                >
                  {hosts[turn.speaker]?.name ?? hosts[0].name}
                </p>
                <p className="line-clamp-2">{turn.text}</p>
              </div>
            ))}
          </div>
        </div>
      );
    }
    case "flashcards": {
      const cards = flashcardsData.safeParse(data);
      if (!cards.success || !cards.data.cards[0]) break;
      return (
        <Ground className="theme-light bg-sky text-on-pad">
          {heading}
          <div className="m-auto grid h-[62%] w-[64%] place-items-center rounded-[1.6em] bg-card p-[2em] text-center">
            <p className="line-clamp-3 text-[1.7em] leading-tight font-semibold">
              {cards.data.cards[0].front}
            </p>
          </div>
        </Ground>
      );
    }
    case "quiz": {
      const quiz = quizData.safeParse(data);
      const first = quiz.success ? quiz.data.questions[0] : undefined;
      if (!first) break;
      return (
        <Ground className="theme-light bg-pad text-on-pad">
          {heading}
          <div className="px-[3em] pt-[1.6em]">
            <p className="line-clamp-2 text-[1.7em] leading-tight font-semibold">
              {first.question}
            </p>
            <div className="mt-[1.2em] grid grid-cols-2 gap-[0.8em]">
              {first.options.slice(0, 4).map((option, at) => (
                <p key={at} className="truncate rounded-[1em] bg-card px-[1em] py-[0.9em]">
                  {option}
                </p>
              ))}
            </div>
          </div>
        </Ground>
      );
    }
    case "report": {
      const report = reportData.safeParse(data);
      if (!report.success) break;
      const lines = report.data.markdown
        .split("\n")
        .filter((line) => line.trim() && !line.startsWith("|"))
        .slice(0, 9);
      return (
        <Ground className="border border-b-0 bg-card">
          <div className="mx-auto w-[38em] max-w-[80%] space-y-[0.6em] pt-[1.8em]">
            {lines.map((line, at) => (
              <p
                key={at}
                className={cn(
                  "line-clamp-2",
                  line.startsWith("#") && "pt-[0.4em] text-[1.4em] font-semibold",
                )}
              >
                {line.replace(/\s*\[\d+\]/g, "").replace(/^[#>*\-\s]+|[*_`]+/g, "")}
              </p>
            ))}
          </div>
        </Ground>
      );
    }
    case "data-table": {
      const table = dataTableData.safeParse(data);
      if (!table.success) break;
      const columns = table.data.columns.slice(0, 5);
      return (
        <Ground className="border border-b-0 bg-card">
          {heading}
          <div
            className="mt-[0.8em] grid border-t"
            style={{ gridTemplateColumns: `repeat(${columns.length}, minmax(0, 1fr))` }}
          >
            {[columns, ...table.data.rows.slice(0, 7)].flatMap((row, at) =>
              columns.map((_, column) => (
                <span
                  key={`${at}:${column}`}
                  className={cn(
                    "truncate border-b px-[1em] py-[0.55em]",
                    at === 0 ? "text-muted-foreground" : column === 0 && "font-medium",
                  )}
                >
                  {row[column]}
                </span>
              )),
            )}
          </div>
        </Ground>
      );
    }
    case "mind-map": {
      const map = mindMapData.safeParse(data);
      if (!map.success || map.data.diagram !== "mindmap") break;
      return (
        <Ground>
          <MindMap mermaid={map.data.mermaid} title={title} />
        </Ground>
      );
    }
    case "slide-deck": {
      const deck = slideDeckData.safeParse(data);
      if (!deck.success) break;
      return (
        <div className="mx-[2em] flex min-h-0 flex-1 gap-[1.2em]">
          <div className="w-[9em] shrink-0 space-y-[0.7em]">
            {deck.data.slides.slice(0, 4).map((slide, at) => (
              <div
                key={at}
                className={cn(
                  "h-[5em] overflow-hidden rounded-[0.7em] border p-[0.7em]",
                  at === 0 && "bg-foreground text-background",
                )}
              >
                <p className="line-clamp-2 text-[0.6em] font-medium">{slide.title}</p>
              </div>
            ))}
          </div>
          <div className="flex min-w-0 flex-1 flex-col justify-center rounded-t-[1em] bg-foreground px-[3em] text-background">
            <p className="line-clamp-2 text-[2.2em] leading-tight font-semibold">
              {deck.data.slides[0].title}
            </p>
            <p className="mt-[0.6em] line-clamp-2 opacity-70">{deck.data.subtitle}</p>
          </div>
        </div>
      );
    }
  }
  // The other tools' pages are pictures of their own; their icon stands for them.
  const tool = studioTools[toolId as StudioToolId];
  return (
    <Ground className="bg-muted/60">
      {heading}
      <div className="m-auto flex flex-col items-center">
        {tool ? <Icon icon={tool.icon} size="7em" className={tool.tint} /> : null}
      </div>
    </Ground>
  );
}

const branchTints = [
  "bg-chart-2/15 border-chart-2/40",
  "bg-chart-4/15 border-chart-4/40",
  "bg-chart-3/15 border-chart-3/40",
  "bg-chart-5/15 border-chart-5/40",
];

/** The map's root and its main branches, from the indentation of its text. */
function MindMap({ mermaid, title }: { mermaid: string; title: string }) {
  const lines = mermaid
    .split("\n")
    .slice(1)
    .filter((line) => line.trim())
    .map((line) => ({
      depth: line.length - line.trimStart().length,
      text: line.trim().replace(/^[\w-]*(\(\(|\[|\(|\{\{|\)\))|(\)\)|\]|\)|\}\}|\(\()$/g, ""),
    }));
  const root = lines[0];
  const step = lines.find((line) => line.depth > (root?.depth ?? 0))?.depth;
  const branches = lines.filter((line) => line.depth === step).slice(0, 4);
  return (
    <div className="flex h-full items-center justify-center gap-[2.4em] pb-[1em]">
      <p className="max-w-[12em] truncate rounded-[0.9em] bg-foreground px-[1em] py-[0.5em] font-semibold text-background">
        {root?.text ?? title}
      </p>
      <div className="space-y-[1em] border-s ps-[2.4em]">
        {branches.map((branch, at) => (
          <p
            key={at}
            className={cn(
              "w-fit max-w-[16em] truncate rounded-[0.9em] border px-[1em] py-[0.4em]",
              branchTints[at % branchTints.length],
            )}
          >
            {branch.text}
          </p>
        ))}
      </div>
    </div>
  );
}
