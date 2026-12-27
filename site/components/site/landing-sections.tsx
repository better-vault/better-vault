import Link from "next/link";
import { faq, landing } from "@/lib/site/copy";
import { Faq } from "./faq";
import { LogoMarquee } from "./logo-marquee";
import { SceneArt } from "./scene-art";

export function LandingPlugins() {
  const { title, description, kinds } = landing.plugins;

  return (
    <section className="landing-plugins" aria-labelledby="landing-plugins-title">
      <div className="landing-plugins-intro">
        <div>
          <h2 id="landing-plugins-title" className="site-display" data-scroll-motion="wipe">{title}</h2>
          <p>{description}</p>
          <Link href="/plugins" className="site-button site-button-large">Browse plugins</Link>
        </div>
        <SceneArt name="nib-plugin-blocks" alt="Nib fitting a block into a wall" />
      </div>
      <div className="landing-plugin-kinds">
        {kinds.map((kind) => (
          <article key={kind.title} data-scroll-motion="rise">
            <Link href={kind.href}>
              <SceneArt name={kind.art} alt={kind.alt} />
              <h3>{kind.title}</h3>
            </Link>
            <p>{kind.body}</p>
          </article>
        ))}
      </div>
    </section>
  );
}

export function LandingPrivacy() {
  const { title, description, rows } = landing.privacy;

  return (
    <section className="landing-privacy" aria-labelledby="landing-privacy-title">
      <div data-scroll-motion="grow">
        <div className="landing-privacy-copy">
          <h2 id="landing-privacy-title" className="site-display"><Link href="/privacy">{title}</Link></h2>
          <p>{description}</p>
          <dl>
            {rows.map(([term, value]) => (
              <div key={term}><dt>{term}</dt><dd>{value}</dd></div>
            ))}
          </dl>
        </div>
        <SceneArt name="nib-guarding-key" alt="Nib guarding a golden key" className="landing-privacy-art" />
      </div>
    </section>
  );
}

export function LandingClosing() {
  const { title, description, rows } = landing.comparison;
  return (
    <div className="landing-closing">
      <section aria-labelledby="models-title">
        <h2 id="models-title" className="site-display models-title" data-scroll-motion="wipe">{landing.models}</h2>
        <LogoMarquee />
      </section>
      <section id="compare" className="landing-split" aria-labelledby="compare-title">
        <div>
          <h2 id="compare-title" className="site-display">{title}</h2>
          <p>{description} <Link href="/notebooklm-alternative">See the whole comparison</Link></p>
        </div>
        <table aria-label="better-vault compared with NotebookLM">
          <thead><tr><th scope="col"><span className="sr-only">Feature</span></th><th scope="col">better-vault</th><th scope="col">NotebookLM</th></tr></thead>
          <tbody>
            {rows.map(([feature, vault, notebooklm]) => (
              <tr key={feature}><th scope="row">{feature}</th><td>{vault}</td><td>{notebooklm}</td></tr>
            ))}
          </tbody>
        </table>
      </section>
      <section id="faq" className="landing-split" aria-labelledby="faq-title">
        <h2 id="faq-title" className="site-display">Questions</h2>
        <Faq items={faq} />
      </section>
    </div>
  );
}
