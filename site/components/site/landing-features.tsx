import Link from "next/link";
import { Link01Icon, MagicWand01Icon, Note01Icon, Pdf01Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { landing } from "@/lib/site/copy";
import { BentoCard } from "./bento-card";
import { BrandLogo } from "./brand-logo";
import { SceneArt } from "./scene-art";
import { UiAgents, UiAnswer, UiAudio, UiLinks, UiStudio, UiWhiteboard } from "./ui-examples";
import { UiGraph } from "./ui-graph";

const inputIcons = [Pdf01Icon, Link01Icon, Note01Icon, MagicWand01Icon];
const agentLogos = [
  <BrandLogo key="claude" name="claude-color" size={20} />,
  <BrandLogo key="cursor" name="cursor" size={20} />,
  <BrandLogo key="codex" name="openai" size={20} />,
  <SceneArt key="juniper" name="bot-juniper" alt="" />,
];

export function LandingMemory() {
  const { title, description, inputs, agents } = landing.memory;

  return (
    <section className="landing-memory" aria-labelledby="memory-title">
      <h2 id="memory-title" className="site-display" data-scroll-motion="wipe">{title}</h2>
      <p>{description}</p>
      <div className="memory-grid">
        <div>
          <h3>You put in</h3>
          <ul>
            {inputs.map((text, index) => (
              <li key={text}><HugeiconsIcon icon={inputIcons[index]} size={20} aria-hidden="true" />{text}</li>
            ))}
          </ul>
        </div>
        <SceneArt name="nib-sheltering-bots" alt="Nib sheltering four bots under both wings" className="memory-art" />
        <div>
          <h3>Agents use</h3>
          <ul>
            {agents.map(([name, action], index) => (
              <li key={name}>
                {agentLogos[index]}
                {name === "Your own bots" ? <Link href="/docs/bots">{name}</Link> : name}
                <code>{action}</code>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}

export function LandingBento() {
  const { answer, links, graph, audio, studio, whiteboard, agents } = landing.features;

  return (
    <section className="landing-bento" aria-label="Features">
      <BentoCard tone="sky" title={answer[0]} description={answer[1]} className="bento-wide"><UiAnswer /></BentoCard>
      <BentoCard tone="lilac" title={links[0]} description={links[1]}><UiLinks /></BentoCard>
      <BentoCard tone="indigo" title={graph[0]} description={graph[1]} className="bento-tall"><UiGraph /></BentoCard>
      <BentoCard
        tone="peach" title={audio[0]} description={audio[1]} className="bento-wide bento-tall"
        art={<SceneArt name="nib-podcast" alt="Two bots recording a podcast with Nib" className="bento-podcast" />}
      >
        <UiAudio />
      </BentoCard>
      <BentoCard tone="lilac" title={studio[0]} description={studio[1]} className="bento-wide"><UiStudio /></BentoCard>
      <BentoCard tone="ice" title={whiteboard[0]} description={whiteboard[1]} bare>
        <SceneArt name="nib-whiteboard" alt="Nib painting a diagram on a whiteboard" className="bento-whiteboard" />
        <UiWhiteboard />
      </BentoCard>
      <article className="bento-agents" data-scroll-motion="rise">
        <div className="bento-agents-copy">
          <h3 className="site-display"><Link href="/docs/mcp">{agents[0]}</Link></h3>
          <p>{agents[1]}</p>
        </div>
        <div className="bento-agents-ui">
          <div className="bento-agents-bots" aria-hidden="true">
            <SceneArt name="bot-juniper" alt="" />
            <SceneArt name="bot-scholar" alt="" />
          </div>
          <UiAgents />
        </div>
      </article>
    </section>
  );
}
