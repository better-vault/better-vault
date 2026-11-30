import { Github01Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { cacheLife } from "next/cache";
import { fetchRepositoryInfo } from "fumadocs-ui/components/github-info";

/**
 * The repository's star count, looked up at most once an hour. It is a
 * cached function (`"use cache"`), so a slow or failed request never makes a
 * page dynamic: with cacheComponents, a plain `fetch` during prerendering does.
 */
async function starCount(): Promise<number | null> {
  "use cache";
  cacheLife("hours");
  try {
    const info = await fetchRepositoryInfo({
      owner: "better-vault",
      repo: "better-vault",
      token: process.env.GITHUB_TOKEN,
    });
    return info.stars;
  } catch {
    return null;
  }
}

export async function StarCount({ className }: { className?: string }) {
  const stars = await starCount();
  if (stars === null) return null;

  return (
    <span className={className} aria-label={`${stars} stars`}>
      {stars < 1000 ? stars : new Intl.NumberFormat("en", { notation: "compact" }).format(stars)}
    </span>
  );
}

/** The GitHub mark with the repository's live star count. */
export function GithubStars() {
  return (
    <span className="inline-flex items-center gap-1.5">
      <HugeiconsIcon icon={Github01Icon} className="size-4" aria-hidden="true" />
      <span className="sr-only">GitHub repository</span>
      <StarCount className="tabular-nums" />
    </span>
  );
}
