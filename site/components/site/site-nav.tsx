import Image from "next/image";
import Link from "next/link";
import { Menu01Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { site, siteNavigation } from "@/lib/site/config";
import { GithubStars } from "./github-stars";
import { SiteNavLinks } from "./site-nav-links";

export function SiteBrand({ footer = false }: { footer?: boolean }) {
  return (
    <Link href="/" className={footer ? "site-brand site-brand-footer" : "site-brand"}>
      <Image src="/art/nib-mark.png" alt="" width={footer ? 46 : 34} height={footer ? 46 : 34} />
      {site.name}
    </Link>
  );
}

export function SiteNav() {
  return (
    <header className="site-nav">
      <nav aria-label="Main navigation" className="site-nav-inner">
        <SiteBrand />
        <div className="site-nav-links">
          <SiteNavLinks links={siteNavigation} />
        </div>
        <a href={site.repo} className="site-nav-github">
          <GithubStars />
        </a>
        <Link href="/download" className="site-button site-nav-start">
          Get started
        </Link>
        <details className="site-nav-menu">
          <summary aria-label="Menu">
            <HugeiconsIcon icon={Menu01Icon} size={24} aria-hidden="true" />
          </summary>
          <div className="site-nav-popover">
            <SiteNavLinks links={siteNavigation} />
            <a href={site.repo}>GitHub</a>
          </div>
        </details>
      </nav>
    </header>
  );
}
