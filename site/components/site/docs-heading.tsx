"use client";

import type { ComponentProps } from "react";
import { CopyCheckIcon, Link01Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { useCopyButton } from "fumadocs-ui/utils/use-copy-button";

type Level = "h2" | "h3" | "h4";

/**
 * A docs heading with its copy-link button. Fumadocs' own puts "Copy Anchor
 * Link" inside the heading as hidden text, where search engines read it as part
 * of the title; here it is the button's label, so the heading holds only its own words.
 */
function Heading({ as: As, id, children, className, ...props }: ComponentProps<Level> & { as: Level }) {
  const [copied, copy] = useCopyButton(() => {
    const url = new URL(window.location.href);
    url.hash = id ?? "";
    return navigator.clipboard.writeText(url.href);
  });
  if (!id) return <As className={className} {...props}>{children}</As>;
  return (
    <As id={id} className={`group/heading scroll-m-28 ${className ?? ""}`} {...props}>
      <a data-card="" href={`#${id}`}>{children}</a>
      <button
        type="button"
        onClick={copy}
        aria-label={copied ? "Link copied" : "Copy link to this section"}
        className="not-prose ms-1 inline-flex size-6 items-center justify-center rounded-md align-middle text-fd-muted-foreground opacity-0 transition-opacity group-hover/heading:opacity-100 hover:bg-fd-accent focus-visible:opacity-100"
      >
        <HugeiconsIcon icon={copied ? CopyCheckIcon : Link01Icon} className="size-3.5" aria-hidden="true" />
      </button>
    </As>
  );
}

export function DocsH2(props: ComponentProps<"h2">) {
  return <Heading as="h2" {...props} />;
}

export function DocsH3(props: ComponentProps<"h3">) {
  return <Heading as="h3" {...props} />;
}

export function DocsH4(props: ComponentProps<"h4">) {
  return <Heading as="h4" {...props} />;
}
