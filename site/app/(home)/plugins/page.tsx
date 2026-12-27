import Link from "next/link";
import { Shield01Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { JsonLd, breadcrumbs } from "@/components/site/json-ld";
import { MarketingHero } from "@/components/site/marketing-hero";
import { PluginCard } from "@/components/site/plugins/plugin-card";
import { PluginSearch } from "@/components/site/plugins/plugin-search";
import { absoluteUrl } from "@/lib/site/config";
import { pageMetadata } from "@/lib/site/metadata";
import { listPlugins, pluginsRepo } from "@/lib/site/plugins";

export const metadata = pageMetadata({
  title: "better-vault plugins: Studio tools, mods and themes",
  description:
    "Browse better-vault plugins: Studio tools, mods and themes from their creators' repositories, each reviewed before it is listed. Install them from the app.",
  path: "/plugins",
});

const access = [
  ["Its own panel", "Runs in a sandbox that loads nothing from the web."],
  ["Your data", "Only the parts you allowed, through one checked bridge."],
  ["Themes", "Only colour tokens."],
  ["Your keys", "Never."],
];

// Break popularity ties using the gallery's featured order, then by name.
const featured = ["piano-coach", "paper", "notebook-stats", "terminal"];

export default async function PluginsPage() {
  const plugins = await listPlugins();
  const ordered = plugins.toSorted((a, b) =>
    (featured.indexOf(a.id) + 1 || Infinity) - (featured.indexOf(b.id) + 1 || Infinity) ||
    a.name.localeCompare(b.name),
  );

  return (
    <main className="plugins-page">
      <JsonLd
        graph={[
          {
            "@type": "CollectionPage",
            name: "better-vault plugins",
            url: absoluteUrl("/plugins"),
            isPartOf: { "@id": absoluteUrl("/#website") },
            mainEntity: {
              "@type": "ItemList",
              itemListElement: ordered.map((plugin, index) => ({
                "@type": "ListItem",
                position: index + 1,
                name: plugin.name,
                url: absoluteUrl(`/plugins/${plugin.id}`),
              })),
            },
          },
          breadcrumbs([["Plugins", "/plugins"]]),
        ]}
      />
      <MarketingHero
        title="Make it yours"
        description="Tools, mods and themes. Each one is reviewed before it is listed, runs in a sandbox and uses only what you allow."
        art={{ name: "nib-workbench", alt: "Nib at a workbench building a plugin" }}
        tone="sky"
      >
        <div className="flex flex-wrap gap-3">
          <Link href="/docs/plugins/publish" className="site-button site-button-large">Share yours</Link>
          <a href={`${pluginsRepo}/issues/new/choose`} className="site-button site-button-large site-button-white">Request a plugin</a>
        </div>
      </MarketingHero>
      <section className="plugin-gallery" aria-label="Plugin gallery">
        {plugins.length ? (
          <PluginSearch entries={ordered.map((plugin) => ({ plugin, card: <PluginCard plugin={plugin} /> }))} />
        ) : (
          <p>The plugin directory is also available on <a href={pluginsRepo} className="underline">GitHub</a>.</p>
        )}
      </section>
      <section className="plugin-agent">
        <div>
          <h2 className="site-display">Ask your agent to build one</h2>
          <p>In Creator mode, Claude Code, Codex or Cursor writes the plugin and installs it in your vault. It arrives turned off, so you see what it asks for first.</p>
          <Link href="/docs/creator-mode" className="site-button site-button-large site-button-white">Read the guide</Link>
        </div>
        <div className="plugin-agent-demo">
          <p>A panel that shows my notes as a timeline.</p>
          <code>describe_app</code>
          <code>install_plugin <span>notes-timeline</span></code>
          <div className="plugin-agent-permission">
            <HugeiconsIcon icon={Shield01Icon} size={22} aria-hidden="true" />
            <span>Notes timeline wants to read your notes</span>
            <i aria-hidden="true" />
          </div>
        </div>
      </section>
      <section className="plugin-access">
        <h2 className="site-display">What a plugin can reach</h2>
        <dl>
          {access.map(([name, description]) => (
            <div key={name}><dt>{name}</dt><dd>{description}</dd></div>
          ))}
        </dl>
        <nav aria-label="Plugin documentation">
          <Link href="/docs/plugins">How plugins work</Link>
          <Link href="/docs/plugins/bridge-api">Plugin bridge API</Link>
          <Link href="/docs/contributing/studio-tool">Contribute a built-in Studio tool</Link>
        </nav>
      </section>
    </main>
  );
}
