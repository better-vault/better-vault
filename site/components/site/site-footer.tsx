import Link from "next/link";
import { StarIcon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { site } from "@/lib/site/config";
import { formatSize, type Platform } from "@/lib/site/installers";
import { latestRelease, type LatestRelease } from "@/lib/site/releases";
import { FooterScene } from "./footer-scene";
import { StarCount } from "./github-stars";
import { SiteBrand } from "./site-nav";

const systems = [
  { id: "mac", label: "macOS" },
  { id: "windows", label: "Windows" },
  { id: "linux", label: "Linux" },
  { id: "source", label: "From source" },
] as const satisfies readonly { id: Platform | "source"; label: string }[];

const footerLinks = [
  {
    title: "Product",
    links: [
      ["Download", "/download"],
      ["Pricing", "/pricing"],
      ["Plugins", "/plugins"],
      ["Roadmap", "/docs/roadmap"],
      ["Changelog", `${site.repo}/blob/main/CHANGELOG.md`],
    ],
  },
  {
    title: "Guides",
    links: [
      ["Quickstart", "/docs/quickstart"],
      ["Sources", "/docs/sources"],
      ["Chat", "/docs/chat"],
      ["Studio", "/docs/studio"],
      ["Notes", "/docs/notes"],
    ],
  },
  {
    title: "Setup",
    links: [
      ["AI providers", "/docs/providers"],
      ["Desktop app", "/docs/desktop"],
      ["MCP for agents", "/docs/mcp"],
      ["Self-hosting", "/docs/self-hosting"],
    ],
  },
  {
    title: "About",
    links: [
      ["NotebookLM alternative", "/notebooklm-alternative"],
      ["Run it locally", "/local-notebooklm"],
      ["vs Open Notebook", "/vs/open-notebook"],
      ["FAQ", "/docs/faq"],
      ["Privacy", "/privacy"],
      ["Terms", "/terms"],
      ["llms.txt", "/llms.txt"],
      ["Translating the app", "/docs/contributing/translations"],
    ],
  },
];

function FooterDownloads({ release }: { release: LatestRelease | null }) {
  return (
    <fieldset className="footer-downloads">
      <legend className="sr-only">Choose an installation method</legend>
      {systems.map((system) => (
        <input
          key={system.id}
          id={`footer-${system.id}`}
          type="radio"
          name="footer-system"
          defaultChecked={system.id === "mac"}
          className="sr-only"
        />
      ))}
      <div className="footer-tabs">
        {systems.map(({ id, label }) => <label key={id} htmlFor={`footer-${id}`}>{label}</label>)}
      </div>
      {systems.map(({ id, label }) => {
        const files = release?.installers.filter((file) => file.platform === id) ?? [];
        const installer = id === "linux"
          ? files.find(({ kind, arch }) => kind === "AppImage" && arch === "x64") ?? files[0]
          : files[0];
        const source = id === "source";
        return (
          <div key={id} className="footer-download-option" data-system={id}>
            <div className="footer-file">
              <span title={installer?.name}>
                {source ? "npm run setup" : installer?.name ?? `${label} installers`}
              </span>
              {installer && <span>{formatSize(installer.bytes)}</span>}
            </div>
            <div className="footer-actions">
              <a
                className="footer-download-link"
                href={source ? "/docs/quickstart" : installer?.url ?? "/download#all-downloads"}
              >
                {source ? "Read the quickstart" : "Download"}
              </a>
              <a href={site.repo} className="footer-star-link">
                <HugeiconsIcon icon={StarIcon} size={18} aria-hidden="true" />
                Star us on GitHub
                <StarCount />
              </a>
            </div>
          </div>
        );
      })}
    </fieldset>
  );
}

export async function SiteFooter() {
  const release = await latestRelease();

  return (
    <footer className="site-footer">
      <section className="footer-hero" aria-labelledby="footer-title">
        <div className="footer-scene-wrap"><FooterScene /></div>
        <div className="footer-intro">
          <h2 id="footer-title" className="site-display">Open your vault</h2>
          <p>Running in a minute, on your own computer.</p>
        </div>
        <FooterDownloads release={release} />
      </section>
      <nav className="footer-links" aria-label="Footer">
        <SiteBrand footer />
        {footerLinks.map(({ title, links }) => (
          <div key={title}>
            <p>{title}</p>
            <ul>
              {links.map(([label, href]) => (
                <li key={href}><a href={href}>{label}</a></li>
              ))}
            </ul>
          </div>
        ))}
      </nav>
      <div className="footer-status">
        <Link href="/">{site.name}</Link>
        {release && <span>{release.version}</span>}
        <a href={`${site.repo}/blob/main/LICENSE`}>{site.license}</a>
        <span className="footer-copyright">© 2026 the {site.name} contributors</span>
      </div>
    </footer>
  );
}
