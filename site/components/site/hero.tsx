import Link from "next/link";
import { StarIcon, UserIcon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { site } from "@/lib/site/config";
import { landing } from "@/lib/site/copy";
import { BrandLogo } from "./brand-logo";
import { StarCount } from "./github-stars";
import { HeroFlight } from "./hero-flight";
import { SceneArt } from "./scene-art";

const notes = ["Shipping on Fridays", "Release checklist", "What users asked for", "Pricing ideas", "Reading list"];
const activity = [
  { name: "Claude Code", detail: "read 3 notes, edited 1", icon: <BrandLogo name="claude-color" size={26} /> },
  { name: "Juniper", detail: "added 2 events", icon: <SceneArt name="bot-juniper" alt="" /> },
  { name: "Codex", detail: "saved a skill", icon: <BrandLogo name="openai" size={26} /> },
  { name: "You", detail: "added a PDF", icon: <HugeiconsIcon icon={UserIcon} size={26} /> },
];

function NotePreview() {
  return (
    <section className="note-stage" aria-label="A note written by Claude" data-scroll-motion="grow">
      <div className="note-window" data-scroll-motion="slide">
        <div className="note-sidebar">
          <b>Notes</b>
          {notes.map((note) => <span key={note}>{note}</span>)}
        </div>
        <div className="note-example">
          <span className="note-author"><BrandLogo name="claude-color" size={18} />By Claude</span>
          <h2>Shipping on Fridays</h2>
          <p>We stopped after the <em>November outage</em>. Small fixes are fine before noon; anything that touches <em>the database</em> waits for Monday.</p>
          <p>Nora wants a <em>Release checklist</em> every agent reads first. It is linked from each project now, so nobody has to ask again.</p>
          <p className="note-extra">Open question: do preview builds count?</p>
        </div>
        <div className="note-activity">
          <b>Today in this vault</b>
          {activity.map(({ name, detail, icon }) => (
            <div key={name}>
              <span aria-hidden="true">{icon}</span>
              <span>{name}<small>{detail}</small></span>
            </div>
          ))}
        </div>
      </div>
      <SceneArt name="nib-notes" alt="Nib, a blue crow" className="note-nib" />
      <SceneArt name="nib-peeking" alt="Nib looking over the note" className="note-peek" />
      <div className="note-bots" aria-hidden="true">
        <SceneArt name="bot-juniper" alt="" />
        <SceneArt name="bot-scholar" alt="" />
        <SceneArt name="bot-narrator" alt="" />
      </div>
    </section>
  );
}

export function Hero() {
  return (
    <>
      <section className="landing-hero" aria-labelledby="landing-title">
        <SceneArt name="scene-hero" alt="A blue pixel-art night sky over Nib and the vault" className="hero-sky" preload />
        <HeroFlight />
        <div className="hero-copy">
          {/* The tagline belongs to the heading, and is shown under the buttons. */}
          <h1 id="landing-title">
            <span className="hero-title site-display"><span>{landing.hero.title[0]}</span>{" "}<span>{landing.hero.title[1]}</span></span>{" "}
            <span className="hero-tagline">{landing.hero.tagline}</span>
          </h1>
          <p className="hero-description">{landing.hero.description}</p>
          <div className="hero-actions">
            <Link href="/download" className="site-button site-button-large site-button-white">Download for macOS</Link>
            <a href={site.repo} className="hero-github">
              <HugeiconsIcon icon={StarIcon} size={20} aria-hidden="true" />
              Star us on GitHub
              <StarCount className="hero-stars" />
            </a>
          </div>
        </div>
      </section>
      <NotePreview />
    </>
  );
}
