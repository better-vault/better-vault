import Image from "next/image";
import Link from "next/link";
import { Download04Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { DownloadButton } from "@/components/site/download-button";
import { MarketingHero } from "@/components/site/marketing-hero";
import { SceneArt } from "@/components/site/scene-art";
import { JsonLd, breadcrumbs } from "@/components/site/json-ld";
import { absoluteUrl, site } from "@/lib/site/config";
import { pageMetadata } from "@/lib/site/metadata";
import { formatSize, type Platform } from "@/lib/site/installers";
import { latestRelease, releasesUrl } from "@/lib/site/releases";

export const metadata = pageMetadata({
  title: "Download better-vault for Mac, Windows and Linux",
  description:
    "A free, open-source NotebookLM alternative for your desktop. Notebooks stay in a file on your computer, and the app updates itself. Mac, Windows and Linux.",
  path: "/download",
});

const platforms: { id: Platform; name: string; logo: string; requires: string }[] = [
  { id: "mac", name: "macOS", logo: "apple-light", requires: "macOS 12 Monterey or later" },
  { id: "windows", name: "Windows", logo: "windows", requires: "Windows 10 or 11, 64-bit" },
  { id: "linux", name: "Linux", logo: "linux", requires: "64-bit, Ubuntu 22.04, Debian 12 or newer" },
];

const perks = [
  ["Same app as the web", "Every tool, chat mode and provider, with the same interface."],
  ["Notebooks on your computer", "Kept in one file in the app’s data folder, on your computer."],
  ["Updates itself", "It tells you when a new version is out. Download it when you like; it installs on restart."],
];

export default async function DownloadPage() {
  const release = await latestRelease();
  const installers = release?.installers ?? [];
  const released = release
    ? new Date(release.publishedAt).toLocaleDateString("en", { dateStyle: "long", timeZone: "UTC" })
    : null;

  return (
    <main className="download-page">
      <JsonLd
        graph={[
          {
            "@type": "SoftwareApplication",
            "@id": absoluteUrl("/#app"),
            name: site.name,
            description: site.definition,
            url: site.url,
            downloadUrl: absoluteUrl("/download"),
            applicationCategory: "EducationalApplication",
            operatingSystem: "macOS 12 or later, Windows 10 or later, Linux",
            ...(release
              ? { softwareVersion: release.version, datePublished: release.publishedAt }
              : {}),
            releaseNotes: `${site.repo}/blob/main/CHANGELOG.md`,
            license: "https://opensource.org/licenses/MIT",
            isAccessibleForFree: true,
            offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
          },
          breadcrumbs([["Download", "/download"]]),
        ]}
      />
      <MarketingHero
        title="Download better-vault"
        description="The same app as on the web. It keeps your notebooks on your computer and updates itself."
        art={{ name: "nib-download", alt: "Nib placing the vault into a laptop" }}
        tone="pad"
      >
        <DownloadButton installers={installers} version={release?.version ?? ""} />
      </MarketingHero>
      <section className="downloads" id="all-downloads" aria-labelledby="downloads-title">
        <header>
          <h2 id="downloads-title" className="site-display">All downloads</h2>
          <p>{release ? `Version ${release.version}, released ${released}` : "Release information is currently unavailable."}</p>
        </header>
        <ul>
          {platforms.map(({ id, name, logo, requires }) => {
            const files = installers.filter((file) => file.platform === id);
            return (
              <li key={id} className="download-row">
                <div className="download-system">
                  <Image src={`/platforms/${logo}.svg`} width={48} height={48} alt="" unoptimized />
                  <div><h3>{name}</h3><p>{requires}</p></div>
                </div>
                {files.length ? (
                  <ul className="download-files">
                    {files.map((installer) => (
                      <li key={installer.name}>
                        <a href={installer.url} data-preferred={id === "mac" && installer.arch === "arm64"}>
                          <span>
                            <b>{id === "linux" ? installer.arch : installer.label}</b>
                            <small>{installer.kind}, {formatSize(installer.bytes)}</small>
                          </span>
                          <HugeiconsIcon icon={Download04Icon} size={19} aria-hidden="true" />
                        </a>
                      </li>
                    ))}
                  </ul>
                ) : <p className="text-site-muted">Installers are currently unavailable.</p>}
              </li>
            );
          })}
        </ul>
        <nav aria-label="More download options" className="download-resources">
          {release && <a href={release.notesUrl}>Release notes</a>}
          <a href={releasesUrl}>All releases on GitHub</a>
          <Link href="/docs/desktop">Installing and updating</Link>
          <Link href="/docs/quickstart">Run from source instead</Link>
        </nav>
      </section>
      <section className="download-perks" aria-label="Desktop app features">
        <div>
          {perks.map(([title, description]) => (
            <article key={title}><h2 className="site-display">{title}</h2><p>{description}</p></article>
          ))}
        </div>
        <SceneArt name="scene-desktop-vault" alt="The desktop vault showing notebooks and recent files" />
      </section>
    </main>
  );
}
