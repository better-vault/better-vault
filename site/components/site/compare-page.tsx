import Link from "next/link";
import { absoluteUrl, site } from "@/lib/site/config";
import type { ComparePageCopy } from "@/lib/site/compare";
import { faqSchema } from "./faq";
import { JsonLd, breadcrumbs } from "./json-ld";
import { SceneArt } from "./scene-art";

/** One of the pages in lib/site/compare.ts. */
export function ComparePage({ page }: { page: ComparePageCopy }) {
  const { table, choose, steps } = page;
  return (
    <main className="compare-page">
      <JsonLd
        graph={[
          {
            "@type": "WebPage",
            url: absoluteUrl(page.path),
            name: page.metaTitle,
            description: page.metaDescription,
            about: { "@id": absoluteUrl("/#app") },
            isPartOf: { "@id": absoluteUrl("/#website") },
            inLanguage: "en",
          },
          breadcrumbs([[page.title, page.path]]),
          faqSchema(page.faq),
        ]}
      />
      <header className="compare-hero">
        <div>
          <h1 className="site-display">{page.title}</h1>
          <p>{page.description}</p>
          <div className="compare-actions">
            <Link href="/download" className="site-button site-button-large">Download the app</Link>
            <a href={site.repo}>Read the code on GitHub</a>
          </div>
        </div>
        <SceneArt name={page.art.name} alt={page.art.alt} preload />
      </header>

      <section className="compare-answer" aria-labelledby="answer-title">
        <h2 id="answer-title" className="site-display">The short answer</h2>
        <div>{page.answer.map((text) => <p key={text}>{text}</p>)}</div>
      </section>

      <section className="compare-table" aria-labelledby="table-title">
        <h2 id="table-title" className="site-display">{table.title}</h2>
        <table aria-labelledby="table-title">
          <thead>
            <tr>
              <th scope="col"><span className="sr-only">Feature</span></th>
              {table.columns.map((column) => <th key={column} scope="col">{column}</th>)}
            </tr>
          </thead>
          <tbody>
            {table.rows.map(([feature, ours, theirs]) => (
              <tr key={feature}><th scope="row">{feature}</th><td>{ours}</td><td>{theirs}</td></tr>
            ))}
          </tbody>
        </table>
        <p>{table.note} <a href={table.link.href}>{table.link.label}</a></p>
      </section>

      <div className="compare-choose">
        {choose.map(({ title, items }) => (
          <section key={title}>
            <h2 className="site-display">{title}</h2>
            <ul>{items.map((item) => <li key={item}>{item}</li>)}</ul>
          </section>
        ))}
      </div>

      <section className="compare-steps" aria-labelledby="steps-title">
        <h2 id="steps-title" className="site-display">{steps.title}</h2>
        <ol>
          {steps.items.map(([title, text]) => (
            <li key={title}><h3>{title}</h3><p>{text}</p></li>
          ))}
        </ol>
      </section>

      <section className="compare-faq" aria-labelledby="questions-title">
        <h2 id="questions-title" className="site-display">Questions people ask</h2>
        <div>
          {page.faq.map(({ question, answer }) => (
            <div key={question}><h3>{question}</h3><p>{answer}</p></div>
          ))}
        </div>
      </section>
    </main>
  );
}
