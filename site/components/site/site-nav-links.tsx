"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export function SiteNavLinks({ links }: { links: readonly { href: string; label: string }[] }) {
  const pathname = usePathname();

  return links.map(({ href, label }) => (
    <Link
      key={href}
      href={href}
      onClick={(event) => event.currentTarget.closest("details")?.removeAttribute("open")}
      aria-current={pathname === href || pathname.startsWith(`${href}/`) ? "page" : undefined}
    >
      {label}
    </Link>
  ));
}
