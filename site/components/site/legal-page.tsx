import { Children, isValidElement, type ReactNode } from "react";
import type { Artwork } from "@/lib/site/art";
import { SceneArt } from "./scene-art";

function sectionId(title: string) {
  return title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/-$/, "");
}

export function LegalPage({ title, updated, intro, summary, art, children }: {
  title: string;
  updated: string;
  intro: ReactNode;
  summary: readonly (readonly [string, string])[];
  art: { name: Artwork; alt: string; tone: "pad" | "sky" };
  children: ReactNode;
}) {
  const headings = Children.toArray(children).flatMap((child) =>
    isValidElement<{ title: string }>(child) && child.type === LegalSection ? [child.props.title] : [],
  );

  return (
    <main className="legal-page">
      <header className="legal-hero" data-tone={art.tone}>
        <div>
          <h1 className="site-display">{title}</h1>
          <div className="legal-intro">{intro}</div>
          <p className="legal-date">Last updated {updated}</p>
        </div>
        <SceneArt name={art.name} alt={art.alt} preload />
      </header>
      <section className="legal-summary" aria-labelledby="legal-summary-title">
        <h2 id="legal-summary-title" className="site-display">In short</h2>
        <dl>
          {summary.map(([term, text]) => <div key={term}><dt>{term}</dt><dd>{text}</dd></div>)}
        </dl>
      </section>
      <div className="legal-body">
        <nav className="legal-contents" aria-label="On this page">
          {headings.map((heading) => <a key={heading} href={`#${sectionId(heading)}`}>{heading}</a>)}
        </nav>
        <article className="legal-text">{children}</article>
      </div>
    </main>
  );
}

export function LegalSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section id={sectionId(title)}>
      <h2 className="site-display">{title}</h2>
      <div>{children}</div>
    </section>
  );
}
