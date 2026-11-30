import { Gabarito } from "next/font/google";
import { SiteFooter } from "@/components/site/site-footer";
import { SiteNav } from "@/components/site/site-nav";

const display = Gabarito({ variable: "--font-gabarito", subsets: ["latin"] });

export default function Layout({ children }: LayoutProps<"/">) {
  return (
    <div className={`marketing ${display.variable}`}>
      <div className="site-page">
        <SiteNav />
        {children}
      </div>
      <SiteFooter />
    </div>
  );
}
