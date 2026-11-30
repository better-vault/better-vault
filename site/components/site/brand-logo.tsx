import Image from "next/image";

export function BrandLogo({ name, size = 36, className }: {
  name: string;
  size?: number;
  className?: string;
}) {
  return (
    <Image
      src={`/providers/marketing/${name}.svg`}
      width={size}
      height={size}
      alt=""
      className={className}
      unoptimized
    />
  );
}
