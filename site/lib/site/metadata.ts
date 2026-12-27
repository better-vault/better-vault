import type { Metadata } from "next";
import { absoluteUrl, site } from "./config";

/** A page's title, description, address and social card, all saying the same thing. */
export function pageMetadata({
  title,
  description,
  path,
}: {
  /** The whole <title>, under 60 characters. */
  title: string;
  /** 120 to 160 characters. */
  description: string;
  path: string;
}): Metadata {
  const url = absoluteUrl(path);
  const image = {
    url: absoluteUrl(
      `/og?title=${encodeURIComponent(title)}&description=${encodeURIComponent(description)}&eyebrow=${encodeURIComponent(site.name)}`,
    ),
    width: 1200,
    height: 630,
    alt: title,
    type: "image/png",
  };
  return {
    title: { absolute: title },
    description,
    alternates: { canonical: url },
    openGraph: {
      type: "website",
      siteName: site.name,
      url,
      title,
      description,
      locale: "en_US",
      images: [image],
    },
    twitter: { card: "summary_large_image", title, description, images: [image] },
  };
}
