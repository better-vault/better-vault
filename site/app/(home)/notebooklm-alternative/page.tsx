import { ComparePage } from "@/components/site/compare-page";
import { notebooklmAlternative as page } from "@/lib/site/compare";
import { pageMetadata } from "@/lib/site/metadata";

export const metadata = pageMetadata({
  title: page.metaTitle,
  description: page.metaDescription,
  path: page.path,
});

export default function Page() {
  return <ComparePage page={page} />;
}
