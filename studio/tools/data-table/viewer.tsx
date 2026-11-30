import {
  ArrowDown01Icon,
  ArrowDown02Icon,
  ArrowUp01Icon,
  BubbleChatIcon,
  Cancel01Icon,
  ChartHistogramIcon,
  CheckmarkSquare02Icon,
  Copy01Icon,
  GridTableIcon,
  GridViewIcon,
  HashtagIcon,
  Search01Icon,
  Tag01Icon,
  TextIcon,
  Tick02Icon,
} from "@hugeicons/core-free-icons";
import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { useChatSession } from "@/components/chat/chat-provider";
import { Segmented } from "@/components/common/segmented";
import { Icon } from "@/components/icon";
import { Button } from "@/components/panelui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useWorkspace } from "@/components/workspace/workspace-context";
import { cellNumber, columnKinds, compareCells, isYes, type ColumnKind } from "@/lib/tables";
import { cn } from "@/lib/utils";
import type { ToolViewerProps } from "@/studio/shared/form";
import type { DataTableData } from "./definition";

const cell = (text: string) => text.replace(/\|/g, "\\|").replace(/\n/g, " ");

function toMarkdown(data: DataTableData): string {
  return [
    `| ${data.columns.map(cell).join(" | ")} |`,
    `| ${data.columns.map(() => "---").join(" | ")} |`,
    ...data.rows.map((row) => `| ${row.map(cell).join(" | ")} |`),
  ].join("\n");
}

type View = "table" | "cards" | "chart";

const kindIcons = {
  number: HashtagIcon,
  check: CheckmarkSquare02Icon,
  tag: Tag01Icon,
  text: TextIcon,
} as const;

/** Tags keep one tint each, in the order their values first appear. */
const tints = ["bg-pad", "bg-sky", "bg-peach", "bg-ice"];

/**
 * A table to work in: sort by a column, find rows, read it as cards or a
 * chart, and open a row on its own to ask about it in the chat.
 */
export function DataTableViewer({ data }: ToolViewerProps<DataTableData>) {
  const { t } = useTranslation("studio");
  const kinds = useMemo(() => columnKinds(data.columns, data.rows), [data]);
  const [view, setView] = useState<View>("table");
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<{ column: number; up: boolean } | null>(null);
  const [open, setOpen] = useState<number | null>(null);
  const charted = kinds.indexOf("number");

  const rows = useMemo(() => {
    const wanted = query.trim().toLowerCase();
    const found = data.rows
      .map((cells, id) => ({ id, cells }))
      .filter((row) => !wanted || row.cells.join("\n").toLowerCase().includes(wanted));
    if (!sort) return found;
    const { column, up } = sort;
    return found.sort((a, b) => {
      const order = compareCells(a.cells[column] ?? "", b.cells[column] ?? "", kinds[column]);
      return up ? order : -order;
    });
  }, [data.rows, kinds, query, sort]);

  // Numbers start from the largest, words from A; a second press turns it round.
  const sortBy = (column: number) =>
    setSort((now) => ({
      column,
      up: now?.column === column ? !now.up : kinds[column] !== "number",
    }));

  const table = { data, kinds };
  const at = rows.findIndex((row) => row.id === open);

  return (
    <div className="relative flex min-h-0 flex-1 flex-col overflow-hidden rounded-3xl ring-1 ring-border ring-inset">
      <div className="flex flex-wrap items-center gap-2 p-3">
        <Segmented<View>
          aria-label={t("data-table.viewer.view")}
          value={view}
          onValueChange={setView}
          options={[
            {
              value: "table",
              label: t("data-table.viewer.views.table"),
              icon: <Icon icon={GridTableIcon} size={16} />,
            },
            {
              value: "cards",
              label: t("data-table.viewer.views.cards"),
              icon: <Icon icon={GridViewIcon} size={16} />,
            },
            {
              value: "chart",
              label: t("data-table.viewer.views.chart"),
              icon: <Icon icon={ChartHistogramIcon} size={16} />,
              disabled: charted < 0,
              title: charted < 0 ? t("data-table.viewer.noNumbers") : undefined,
            },
          ]}
        />
        <label className="flex h-10 w-full min-w-0 items-center gap-2.5 rounded-xl bg-muted px-3.5 focus-within:ring-2 focus-within:ring-ring sm:w-64">
          <Icon icon={Search01Icon} size={16} className="text-muted-foreground" />
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={t("data-table.viewer.find", { count: data.rows.length })}
            aria-label={t("data-table.viewer.findLabel")}
            className="min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground"
          />
        </label>
        <Button
          variant="ghost"
          className="ms-auto"
          onClick={() => {
            void navigator.clipboard?.writeText(toMarkdown(data));
            toast.success(t("viewer.copied"));
          }}
        >
          <Icon icon={Copy01Icon} size={16} />
          {t("data-table.viewer.copyMarkdown")}
        </Button>
      </div>

      {rows.length === 0 ? (
        <p className="border-t p-10 text-center text-muted-foreground" role="status">
          {t("data-table.viewer.noRows")}
        </p>
      ) : view === "table" ? (
        <ScrollArea horizontal className="min-h-0 flex-1 border-t">
          <table className="w-full min-w-max border-separate border-spacing-0">
            <thead>
              <tr>
                <th className="sticky top-0 z-10 w-16 border-b bg-background" aria-hidden />
                {data.columns.map((column, index) => {
                  const sorted = sort?.column === index;
                  return (
                    <th
                      key={index}
                      scope="col"
                      aria-sort={sorted ? (sort.up ? "ascending" : "descending") : undefined}
                      className={cn(
                        "sticky top-0 z-10 border-b bg-background p-0 text-start font-medium",
                        kinds[index] === "number" && "w-72",
                      )}
                    >
                      <button
                        type="button"
                        onClick={() => sortBy(index)}
                        className={cn(
                          "flex h-13 w-full cursor-pointer items-center gap-2.5 px-5 text-[0.9375rem] whitespace-nowrap outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset",
                          sorted ? "text-foreground" : "text-muted-foreground",
                        )}
                      >
                        <Icon icon={kindIcons[kinds[index]]} size={16} />
                        {column}
                        {sorted ? (
                          <Icon
                            icon={ArrowDown02Icon}
                            size={16}
                            className={cn("ms-auto", sort.up && "rotate-180")}
                          />
                        ) : null}
                      </button>
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody>
              {rows.map((row, index) => (
                <tr
                  key={row.id}
                  onClick={() => setOpen(open === row.id ? null : row.id)}
                  className={cn(
                    "cursor-pointer transition-colors",
                    open === row.id ? "bg-info/10" : "hover:bg-muted/60",
                  )}
                >
                  <td className="border-b ps-6 font-mono text-sm text-muted-foreground">
                    <button
                      type="button"
                      aria-label={t("data-table.viewer.openRow", { name: row.cells[0] })}
                      className="cursor-pointer rounded-md outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      {index + 1}
                    </button>
                  </td>
                  {data.columns.map((_, column) => (
                    <td
                      key={column}
                      className={cn(
                        "h-17 max-w-96 border-b px-5 py-3 text-base leading-6",
                        column === 0 && "font-semibold",
                      )}
                    >
                      <Cell {...table} column={column} value={row.cells[column] ?? ""} />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr>
                <td className="sticky bottom-0 border-t bg-muted" />
                {data.columns.map((_, column) => (
                  <td
                    key={column}
                    className="sticky bottom-0 h-13 border-t bg-muted px-5 text-[0.9375rem] text-muted-foreground"
                  >
                    <Total {...table} column={column} />
                  </td>
                ))}
              </tr>
            </tfoot>
          </table>
        </ScrollArea>
      ) : view === "cards" ? (
        <ScrollArea className="min-h-0 flex-1 border-t">
          <div className="grid gap-3.5 p-4 sm:grid-cols-2 xl:grid-cols-3">
            {rows.map((row) => (
              <button
                key={row.id}
                type="button"
                onClick={() => setOpen(row.id)}
                className="cursor-pointer rounded-3xl bg-muted p-6 text-start outline-none hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring"
              >
                <span className="block text-xl font-semibold tracking-tight">{row.cells[0]}</span>
                <span className="mt-3 flex flex-col">
                  {data.columns.slice(1).map((column, index) => (
                    <span
                      key={index}
                      className="flex min-h-10 items-center justify-between gap-4 py-1"
                    >
                      <span className="text-muted-foreground">{column}</span>
                      <span className="text-end">
                        <Cell
                          {...table}
                          column={index + 1}
                          value={row.cells[index + 1] ?? ""}
                          plain
                        />
                      </span>
                    </span>
                  ))}
                </span>
              </button>
            ))}
          </div>
        </ScrollArea>
      ) : (
        <Chart {...table} column={charted} rows={rows} />
      )}

      {open !== null && at >= 0 && view !== "chart" ? (
        <RowPanel
          {...table}
          row={data.rows[open]}
          at={at}
          total={rows.length}
          onStep={(by) => setOpen(rows[(at + by + rows.length) % rows.length].id)}
          onClose={() => setOpen(null)}
        />
      ) : null}
    </div>
  );
}

interface TableProps {
  data: DataTableData;
  kinds: ColumnKind[];
  column: number;
}

function Cell({
  data,
  kinds,
  column,
  value,
  plain,
}: TableProps & { value: string; plain?: boolean }) {
  const kind = kinds[column];
  if (kind === "number" && !plain) {
    const largest = Math.max(
      1,
      ...data.rows.map((row) => Math.abs(cellNumber(row[column] ?? "") ?? 0)),
    );
    const share = Math.abs(cellNumber(value) ?? 0) / largest;
    return (
      <span className="flex items-center gap-3.5 font-mono tabular-nums">
        <span className="min-w-[3ch] text-end">{value}</span>
        <span aria-hidden className="h-2.5 flex-1 overflow-hidden rounded-full bg-muted">
          <span
            className="block h-full rounded-full bg-bird dark:bg-bird-cyan"
            style={{ width: `${share * 100}%` }}
          />
        </span>
      </span>
    );
  }
  if (kind === "check" && value.trim()) {
    const yes = isYes(value);
    return (
      <span className="inline-flex items-center gap-2.5">
        <span
          aria-hidden
          className={cn(
            "flex size-5.5 items-center justify-center rounded-lg",
            yes ? "bg-success text-white" : "ring-2 ring-border ring-inset",
          )}
        >
          {yes ? <Icon icon={Tick02Icon} size={14} strokeWidth={2.5} /> : null}
        </span>
        {value}
      </span>
    );
  }
  if (kind === "tag" && value.trim()) {
    const values = [...new Set(data.rows.map((row) => row[column]))];
    return (
      <span
        className={cn(
          "inline-block rounded-xl px-3 py-1 text-[0.9375rem] font-medium whitespace-nowrap text-on-pad",
          tints[values.indexOf(value) % tints.length],
        )}
      >
        {value}
      </span>
    );
  }
  return <span className={kind === "number" ? "font-mono tabular-nums" : undefined}>{value}</span>;
}

/** What the foot of a column says about it. */
function Total({ data, kinds, column }: TableProps) {
  const { t, i18n } = useTranslation("studio");
  const values = data.rows.map((row) => row[column] ?? "");
  if (column === 0) return <>{t("data-table.viewer.rows", { count: values.length })}</>;
  if (kinds[column] === "number") {
    const sum = values.reduce((total, value) => total + (cellNumber(value) ?? 0), 0);
    return (
      <span className="tabular-nums">
        {t("data-table.viewer.sum", {
          value: new Intl.NumberFormat(i18n.language, { maximumFractionDigits: 2 }).format(sum),
        })}
      </span>
    );
  }
  if (kinds[column] === "check")
    return (
      <>
        {t("data-table.viewer.yes", { count: values.filter(isYes).length, total: values.length })}
      </>
    );
  if (kinds[column] === "tag")
    return <>{t("data-table.viewer.kinds", { count: new Set(values.filter(Boolean)).size })}</>;
  return null;
}

function Chart({ data, column, rows }: TableProps & { rows: { id: number; cells: string[] }[] }) {
  const { t } = useTranslation("studio");
  const largest = Math.max(
    1,
    ...data.rows.map((row) => Math.abs(cellNumber(row[column] ?? "") ?? 0)),
  );
  return (
    <ScrollArea className="min-h-0 flex-1 border-t">
      <figure className="flex flex-col gap-3 p-6 sm:p-8">
        <figcaption className="mb-2 text-lg font-semibold">
          {t("data-table.viewer.chartOf", { column: data.columns[column], name: data.columns[0] })}
        </figcaption>
        {rows.map((row) => (
          <div
            key={row.id}
            className="grid grid-cols-[minmax(6rem,14rem)_1fr_4rem] items-center gap-4 text-base sm:text-lg"
          >
            <span className="truncate">{row.cells[0]}</span>
            <span aria-hidden className="h-11 overflow-hidden rounded-2xl bg-muted">
              <span
                className="block h-full rounded-2xl bg-bird transition-[width] duration-500 motion-reduce:transition-none dark:bg-bird-cyan"
                style={{
                  width: `${(Math.abs(cellNumber(row.cells[column] ?? "") ?? 0) / largest) * 100}%`,
                }}
              />
            </span>
            <span className="font-mono font-semibold tabular-nums">{row.cells[column]}</span>
          </div>
        ))}
      </figure>
    </ScrollArea>
  );
}

/** One row on its own, beside the table. */
function RowPanel({
  data,
  kinds,
  row,
  at,
  total,
  onStep,
  onClose,
}: {
  data: DataTableData;
  kinds: ColumnKind[];
  row: string[];
  at: number;
  total: number;
  onStep: (by: 1 | -1) => void;
  onClose: () => void;
}) {
  const { t } = useTranslation("studio");
  const { t: tCommon } = useTranslation();
  const { setTab } = useWorkspace();
  const chat = useChatSession();
  const control =
    "flex size-10 cursor-pointer items-center justify-center rounded-xl outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring";

  const ask = () => {
    const facts = data.columns
      .slice(1)
      .map((column, index) => `${column}: ${row[index + 1] ?? ""}`)
      .join("; ");
    setTab("chat");
    chat
      .send(t("data-table.viewer.question", { name: row[0], facts }))
      .catch((error: unknown) =>
        toast.error(error instanceof Error ? error.message : String(error)),
      );
  };

  return (
    <aside
      aria-label={row[0]}
      onKeyDown={(event) => event.key === "Escape" && onClose()}
      className="absolute end-3 top-[4.5rem] bottom-3 z-20 flex w-[min(25rem,calc(100%-1.5rem))] animate-in flex-col rounded-3xl bg-card p-3 shadow-2xl ring-1 ring-border duration-300 fade-in slide-in-from-right-8 motion-reduce:animate-none rtl:slide-in-from-left-8"
    >
      <header className="flex items-center">
        <span className="flex-1 ps-3 font-mono text-sm text-muted-foreground" aria-live="polite">
          {t("data-table.viewer.rowOf", { row: at + 1, total })}
        </span>
        <button
          type="button"
          className={control}
          aria-label={t("data-table.viewer.previousRow")}
          onClick={() => onStep(-1)}
        >
          <Icon icon={ArrowUp01Icon} size={18} />
        </button>
        <button
          type="button"
          className={control}
          aria-label={t("data-table.viewer.nextRow")}
          onClick={() => onStep(1)}
        >
          <Icon icon={ArrowDown01Icon} size={18} />
        </button>
        <button
          type="button"
          autoFocus
          className={control}
          aria-label={tCommon("actions.close")}
          onClick={onClose}
        >
          <Icon icon={Cancel01Icon} size={18} />
        </button>
      </header>
      <h3 className="px-3 pt-3 pb-4 text-3xl leading-tight font-semibold tracking-tight">
        {row[0]}
      </h3>
      <ScrollArea className="min-h-0 flex-1">
        <dl className="px-3">
          {data.columns.slice(1).map((column, index) => (
            <div key={index} className="border-t py-3.5">
              <dt className="mb-1 text-sm text-muted-foreground">{column}</dt>
              <dd className="text-lg">
                <Cell data={data} kinds={kinds} column={index + 1} value={row[index + 1] ?? ""} />
              </dd>
            </div>
          ))}
        </dl>
      </ScrollArea>
      <Button size="lg" className="mt-3 h-13 rounded-2xl" onClick={ask}>
        <Icon icon={BubbleChatIcon} size={18} />
        {t("data-table.viewer.ask")}
      </Button>
    </aside>
  );
}
