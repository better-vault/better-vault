import type { Metadata } from "next";
import { faqSchema } from "@/components/site/faq";
import { Hero } from "@/components/site/hero";
import { LandingBento, LandingMemory } from "@/components/site/landing-features";
import { LandingClosing, LandingPlugins, LandingPrivacy } from "@/components/site/landing-sections";
import { absoluteUrl, site } from "@/lib/site/config";
import { faq } from "@/lib/site/copy";
import { lastModifiedByFile } from "@/lib/site/last-modified";

export const metadata: Metadata = {
  // The layout's template would add the brand a second time.
  title: { absolute: `${site.name}: ${site.titleTagline}` },
  alternates: { canonical: absoluteUrl("/") },
};

/** Structured data for search engines and AI assistants. No ratings: we have none. */
function jsonLd() {
  const modified = lastModifiedByFile(["app/(home)/page.tsx", "lib/site/copy.ts"]);
  const dateModified = [...modified.values()].sort((a, b) => b.getTime() - a.getTime())[0];
  const organization = {
    "@type": "Organization",
    "@id": absoluteUrl("/#organization"),
    name: site.name,
    url: site.url,
    logo: absoluteUrl("/icon.png"),
    sameAs: [site.repo],
  };
  return {
    "@context": "https://schema.org",
    "@graph": [
      organization,
      {
        "@type": "WebPage",
        "@id": absoluteUrl("/#webpage"),
        url: absoluteUrl("/"),
        name: `${site.name}: ${site.titleTagline}`,
        description: site.description,
        isPartOf: { "@id": absoluteUrl("/#website") },
        about: { "@id": absoluteUrl("/#app") },
        primaryImageOfPage: absoluteUrl("/screenshots/studio-light.webp"),
        ...(dateModified ? { dateModified: dateModified.toISOString() } : {}),
        inLanguage: "en",
      },
      {
        "@type": "WebSite",
        "@id": absoluteUrl("/#website"),
        name: site.name,
        url: site.url,
        description: site.description,
        publisher: { "@id": organization["@id"] },
        inLanguage: "en",
      },
      {
        "@type": "SoftwareApplication",
        "@id": absoluteUrl("/#app"),
        name: site.name,
        description: site.definition,
        url: site.url,
        downloadUrl: absoluteUrl("/download"),
        installUrl: absoluteUrl("/download"),
        applicationCategory: "EducationalApplication",
        applicationSubCategory: "AI research notebook",
        operatingSystem: "macOS, Windows, Linux",
        softwareRequirements:
          "macOS 12, Windows 10 or a 64-bit Linux for the desktop app; or Node.js 22.12 and a web browser",
        screenshot: {
          "@type": "ImageObject",
          url: absoluteUrl("/screenshots/studio-light.webp"),
          caption:
            "A notebook with the Studio open, listing its tools and the outputs made from its sources",
          width: 2880,
          height: 1800,
        },
        isAccessibleForFree: true,
        license: "https://opensource.org/licenses/MIT",
        offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
        featureList: [
          "Chat with your sources with numbered citations",
          "Web mode using the provider's built-in search",
          "Reports, flashcards, quizzes, data tables and mind maps",
          "Slide decks, infographics, Anatomy figures and a whiteboard",
          "Audio Overviews with two hosts, spoken with ElevenLabs voices",
          "Obsidian-style notes with links, backlinks and a graph",
          "Bots that read your notebooks, notes and calendar",
          "Sandboxed plugins: Studio tools, mods and themes",
          "An MCP server for agents such as Claude Code in the desktop app",
          "Bring your own OpenAI, Anthropic, Google, Mistral, xAI, OpenRouter, Vercel AI Gateway, Kimi or DeepSeek API key",
          "Local models through Ollama and LM Studio",
          "Local-first storage in the browser or a SQLite file, no account",
        ],
        publisher: { "@id": organization["@id"] },
        sameAs: [site.repo],
      },
      {
        "@type": "SoftwareSourceCode",
        name: site.name,
        codeRepository: site.repo,
        programmingLanguage: "TypeScript",
        runtimePlatform: "Node.js",
        license: "https://opensource.org/licenses/MIT",
        targetProduct: { "@id": absoluteUrl("/#app") },
      },
      faqSchema(faq),
    ],
  };
}

export default function HomePage() {
  return (
    <main>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd()).replace(/</g, "\\u003c") }} />
      <Hero />
      <LandingMemory />
      <LandingBento />
      <LandingPlugins />
      <LandingPrivacy />
      <LandingClosing />
    </main>
  );
}
