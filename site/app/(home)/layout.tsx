import { Gabarito } from "next/font/google";
import { SiteFooter } from "@/components/site/site-footer";
import { SiteNav } from "@/components/site/site-nav";
import { SiteShell } from "@/components/site/site-shell";

const display = Gabarito({ variable: "--font-gabarito", subsets: ["latin"] });

export default function Layout({ children }: LayoutProps<"/">) {
  return (
    <div className={`marketing ${display.variable}`}>
      <SiteShell>
        <SiteNav />
        {children}
      </SiteShell>
      <SiteFooter />
    </div>
  );
}
