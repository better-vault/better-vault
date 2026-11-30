import { art, type Artwork } from "@/lib/site/art";

interface SceneArtProps {
  name: Artwork;
  alt: string;
  className?: string;
  preload?: boolean;
}

export function SceneArt({ name, alt, className, preload = false }: SceneArtProps) {
  const asset = art[name];
  const src = `/art/${asset.file}`;
  const still = "still" in asset ? `/art/${asset.still}` : undefined;

  return (
    <>
      {preload && still && (
        <link rel="preload" as="image" href={still} media="(prefers-reduced-motion: reduce)" />
      )}
      {preload && (
        <link
          rel="preload"
          as="image"
          href={src}
          media={still ? "(prefers-reduced-motion: no-preference)" : undefined}
        />
      )}
      <picture className={className}>
        {still && <source media="(prefers-reduced-motion: reduce)" srcSet={still} />}
        {/* Preserve the original pixels and animation of the supplied art. */}
        <img
          src={src}
          alt={alt}
          width={asset.width}
          height={asset.height}
          loading={preload ? "eager" : "lazy"}
          decoding="async"
        />
      </picture>
    </>
  );
}
