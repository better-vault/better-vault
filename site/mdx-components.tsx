import defaultMdxComponents from "fumadocs-ui/mdx";
import { Callout } from "fumadocs-ui/components/callout";
import { Step, Steps } from "fumadocs-ui/components/steps";
import { Tab, Tabs } from "fumadocs-ui/components/tabs";
import type { MDXComponents } from "mdx/types";
import { DocsH2, DocsH3, DocsH4 } from "@/components/site/docs-heading";
import { Screenshot } from "@/components/site/screenshot";

/** Components every docs page can use without importing them. */
export function getMDXComponents(components?: MDXComponents): MDXComponents {
  return {
    ...defaultMdxComponents,
    h2: DocsH2,
    h3: DocsH3,
    h4: DocsH4,
    Callout,
    Screenshot,
    Step,
    Steps,
    Tab,
    Tabs,
    ...components,
  };
}
