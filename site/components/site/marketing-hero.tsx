import type { ReactNode } from "react";
import type { Artwork } from "@/lib/site/art";
import { SceneArt } from "./scene-art";

export function MarketingHero({ title, description, art, tone, children }: {
  title: string;
  description: string;
  art: { name: Artwork; alt: string };
  tone: "sky" | "pad";
  children: ReactNode;
}) {
  return (
    <header className="marketing-hero" data-tone={tone}>
      <div>
        <h1 className="site-display">{title}</h1>
        <p>{description}</p>
        {children}
      </div>
      <SceneArt name={art.name} alt={art.alt} preload />
    </header>
  );
}
