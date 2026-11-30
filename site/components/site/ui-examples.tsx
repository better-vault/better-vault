import Link from "next/link";
import {
  ArrowUpRight01Icon, Cards01Icon, CircleIcon, Cursor02Icon, File02Icon, HeadphonesIcon,
  HierarchySquare01Icon, Image01Icon, Mic01Icon, PauseIcon, Pdf01Icon, PencilEdit02Icon,
  Presentation01Icon, Quiz01Icon, SquareIcon, Table01Icon, TextFontIcon, ThreeDViewIcon,
} from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { tools } from "@/lib/site/tools";

function Citation({ number }: { number: number }) {
  return (
    <span className="demo-citation" data-active={number === 7}>
      <HugeiconsIcon icon={Pdf01Icon} size={15} aria-hidden="true" />{number}
    </span>
  );
}

export function UiAnswer() {
  return (
    <div className="demo-answer">
      <p className="demo-question">So what happens if there&apos;s no oxygen?</p>
      <p>
        The electron transport chain stops, because nothing takes the electrons at{" "}
        <span className="whitespace-nowrap">its end <Citation number={7} />.</span>{" "}
        Glycolysis carries on alone and yields only two{" "}
        <span className="whitespace-nowrap">ATP <Citation number={4} />.</span>
      </p>
      <div className="demo-popover demo-passage">
        <b><HugeiconsIcon icon={Pdf01Icon} size={19} aria-hidden="true" />7 &nbsp;Chapter 9, page 14</b>
        <p>At the end of the chain, <mark>oxygen accepts the electrons</mark> and joins with protons to form water.</p>
      </div>
    </div>
  );
}

export function UiLinks() {
  return (
    <div className="demo-links">
      <h4>Cellular respiration</h4>
      <p>Sugar is split in <em>Glycolysis</em>, then finished off in the [[<em>Kre</em>]]</p>
      <div className="demo-popover demo-link-results">
        <span><b>Kre</b>bs cycle<small>Biology</small></span>
        <span>Hans <b>Kre</b>bs<small>People</small></span>
        <span>The <b>Kre</b>bs paper, 1937<small>Source in How cells make energy</small></span>
      </div>
    </div>
  );
}

const studioTools = [
  { id: "flashcards", icon: Cards01Icon },
  { id: "audio-overview", icon: HeadphonesIcon, label: "Audio" },
  { id: "slide-deck", icon: Presentation01Icon, label: "Slides" },
  { id: "quiz", icon: Quiz01Icon },
  { id: "mind-map", icon: HierarchySquare01Icon },
  { id: "report", icon: File02Icon },
  { id: "data-table", icon: Table01Icon, label: "Table" },
  { id: "infographic", icon: Image01Icon },
  { id: "anatomy", icon: ThreeDViewIcon },
  { id: "whiteboard", icon: PencilEdit02Icon },
];

export function UiStudio() {
  return (
    <div className="demo-studio">
      <nav aria-label="Studio tools">
        {studioTools.map(({ id, icon, label }) => (
          <Link key={id} href={`/docs/studio/${id}`}>
            <HugeiconsIcon icon={icon} size={21} aria-hidden="true" />
            {label ?? tools.find((tool) => tool.id === id)?.name}
          </Link>
        ))}
      </nav>
      <div className="demo-flashcard">
        <p>How many ATP does glycolysis net from one glucose?</p>
        <span><b>Flip</b>3 of 12</span>
      </div>
    </div>
  );
}

const wave = [
  [8, 40, 14, 18, 12, 29, 14, 28, 30, 10, 40],
  [11, 31, 19, 24, 29, 40, 25, 40, 16, 9, 10],
  [19, 40, 22, 19, 13, 31, 8, 35, 22, 19, 40, 12, 31],
  [17, 25, 21, 40, 15, 40, 10, 11, 10, 25, 16, 14, 38, 18],
  [40, 13, 28, 22, 28, 33, 40, 29, 26, 23, 17, 16, 15, 18, 27, 40, 38, 40, 20, 21],
];

const waveOffsets = wave.map((_, index) => wave.slice(0, index).reduce((sum, bars) => sum + bars.length, 0));

export function UiAudio() {
  return (
    <div className="demo-audio">
      <b>Maya</b>
      <p>Right, glycolysis nets just two ATP. <span>The real payoff is in the mitochondria.</span></p>
      <div className="demo-player" aria-hidden="true">
        <span><HugeiconsIcon icon={PauseIcon} size={27} /></span>
        <svg viewBox="0 0 560 48" preserveAspectRatio="xMinYMid meet" fill="none" strokeWidth="4" strokeLinecap="round">
          {wave.map((bars, section) => (
            <g key={section} stroke={section % 2 ? "var(--color-host-violet)" : "var(--color-host-green)"} opacity={section < 2 ? 1 : .3}>
              {bars.map((height, index) => {
                const x = 4 + 8 * (waveOffsets[section] + index);
                return <path key={index} d={`M${x} ${24 - height / 2}v${height}`} />;
              })}
            </g>
          ))}
        </svg>
      </div>
    </div>
  );
}

const whiteboardIcons = [Cursor02Icon, SquareIcon, CircleIcon, ArrowUpRight01Icon, TextFontIcon, Mic01Icon];

export function UiWhiteboard() {
  return (
    <div className="demo-toolbar" aria-hidden="true">
      {whiteboardIcons.map((icon, index) => (
        <span key={index}><HugeiconsIcon icon={icon} size={14} /></span>
      ))}
    </div>
  );
}

export function UiAgents() {
  return (
    <div className="demo-agents">
      <p><span>claude</span> search_notes</p>
      <p><span>claude</span> read_note <em>&quot;Shipping on Fridays&quot;</em></p>
      <p><span>vault</span> &nbsp;1 note, 4 backlinks</p>
      <p><span>claude</span> write_note <em>&quot;Release checklist&quot;</em></p>
      <div className="demo-approval">
        <span>Change Release checklist?<small>Claude Code wants to add 3 lines</small></span>
        <b>Allow</b>
      </div>
    </div>
  );
}
