import Image from "next/image";
import type { BaseLayoutProps } from "fumadocs-ui/layouts/shared";
import { GithubStars } from "@/components/site/github-stars";
import { site, siteNavigation } from "@/lib/site/config";

export const baseOptions: BaseLayoutProps = {
  nav: {
    url: "/",
    title: (
      <span className="inline-flex items-center gap-2">
        <Image src="/art/nib-mark.png" alt="" width={26} height={26} className="dark:invert" />
        <span className="font-heading text-base font-semibold tracking-tight">{site.name}</span>
      </span>
    ),
  },
  links: [
    ...siteNavigation.map(({ href, label }) => ({
      type: "main" as const,
      text: label,
      url: href,
      active: href === "/docs" || href === "/plugins" ? ("nested-url" as const) : ("url" as const),
    })),
    { type: "main", text: <GithubStars />, url: site.repo, external: true },
    { type: "button", text: <span className="whitespace-nowrap">Get started</span>, url: "/download", secondary: true },
  ],
};
