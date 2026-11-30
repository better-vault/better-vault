import type { ReactNode } from "react";

type Tone = "sky" | "lilac" | "ice" | "peach" | "indigo";

export function BentoCard({ title, description, tone, children, art, bare, className }: {
  title: string;
  description: string;
  tone: Tone;
  children: ReactNode;
  art?: ReactNode;
  bare?: boolean;
  className?: string;
}) {
  return (
    <article className={`bento-card ${className ?? ""}`} data-tone={tone} data-scroll-motion="rise">
      <div className="bento-copy">
        <h3 className="site-display">{title}</h3>
        <p>{description}</p>
      </div>
      {art}
      <div className={bare ? "bento-ui bento-ui-bare" : "bento-ui"}>{children}</div>
    </article>
  );
}
