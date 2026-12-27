import Link from "next/link";
import { Tick02Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { BentoCard } from "@/components/site/bento-card";
import { Faq, faqSchema } from "@/components/site/faq";
import { JsonLd, breadcrumbs } from "@/components/site/json-ld";
import { PlanCard } from "@/components/site/plan-card";
import { pageMetadata } from "@/lib/site/metadata";
import { comparisonGroups, plans, pricingFaq, pricingUsage, type Cell } from "@/lib/site/pricing";

export const metadata = pageMetadata({
  title: "better-vault pricing: free with your own API key",
  description:
    "Every feature is free with your own API key or a local model. Plans from $4.99 a month add AI without a key, monthly credits and cloud storage for your files.",
  path: "/pricing",
});

function PlanFeature({ value }: { value: Cell }) {
  if (typeof value === "string" && value !== "—") return value;
  return (
    <>
      {value === true ? (
        <HugeiconsIcon icon={Tick02Icon} className="plan-check" aria-hidden="true" />
      ) : <span className="plan-dash" aria-hidden="true" />}
      <span className="sr-only">{value === true ? "Included" : "Not included"}</span>
    </>
  );
}

const privateData = [
  ["Notebooks and notes", "On your device"],
  ["API keys", "On your device"],
  ["Questions to Better Vault AI", "Sent to answer"],
  ["Cloud files you choose", "Stored"],
  ["Skills and plugins", "If sync is on"],
];

export default function PricingPage() {
  return (
    <main className="pricing">
      <JsonLd graph={[breadcrumbs([["Pricing", "/pricing"]]), faqSchema(pricingFaq)]} />
      <header className="pricing-intro">
        <h1 className="site-display">
          <span>Free with your keys.</span>{" "}
          <span>A plan when you&apos;d rather not.</span>
        </h1>
        <p>better-vault is open source and works fully with your own API keys. Pro and Max add Better Vault AI, so you can ask without one.</p>
      </header>
      <section className="plan-grid" aria-label="Plans">
        {plans.map((plan) => <PlanCard key={plan.id} plan={plan} />)}
      </section>
      <p className="pricing-note">
        US dollars, billed monthly through Dodo Payments. Subscribe in the app, under{" "}
        <Link href="/docs/subscription">Settings, Subscription</Link>.
      </p>
      <section className="pricing-bento" aria-label="Usage and privacy">
        <BentoCard tone="sky" title="You always see what is left" description="Credits renew every month. Past them, you set the limit.">
          <div className="plan-usage">
            <b>{pricingUsage.proCredits}</b>
            <p>Pro credits at the start of each month</p>
            <div className="plan-usage-meter" aria-hidden="true" />
            <div className="plan-usage-extra">
              <span>Extra usage<small>{pricingUsage.extraPrice} per {pricingUsage.extraCredits} credits, up to your limit</small></span>
              <span className="plan-toggle" aria-hidden="true" />
            </div>
          </div>
        </BentoCard>
        <BentoCard tone="indigo" title="What stays with you" description="A plan never moves your notebooks or keys.">
          <dl className="plan-data">
            {privateData.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
          </dl>
        </BentoCard>
      </section>
      <section className="pricing-comparison" aria-labelledby="compare-title">
        <h2 id="compare-title" className="site-display">Compare plans</h2>
        <table>
          <thead>
            <tr>
              <th scope="col"><span className="sr-only">Feature</span></th>
              {plans.map(({ id, name, price }) => (
                <th key={id} scope="col">{name}<small>{price}</small></th>
              ))}
            </tr>
          </thead>
          {comparisonGroups.map(({ title, rows }) => (
            <tbody key={title}>
              <tr className="pricing-group"><th scope="rowgroup" colSpan={4}>{title}</th></tr>
              {rows.map((row) => (
                <tr key={row.label}>
                  <th scope="row">
                    {row.label === "Google Drive, OneDrive, S3 and R2"
                      ? <Link className="hover:underline" href="/docs/storage">{row.label}</Link>
                      : row.label}
                  </th>
                  {plans.map(({ id }) => <td key={id}><PlanFeature value={row[id]} /></td>)}
                </tr>
              ))}
            </tbody>
          ))}
        </table>
      </section>
      <section className="pricing-faq" aria-labelledby="pricing-faq-title">
        <h2 id="pricing-faq-title" className="site-display">Questions about plans</h2>
        <Faq items={pricingFaq} />
      </section>
    </main>
  );
}
