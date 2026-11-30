import Link from "next/link";
import type { Plan } from "@/lib/site/pricing";
import { SceneArt } from "./scene-art";

const scenes = {
  free: ["nib-plan-free", "Nib guarding a golden key"],
  pro: ["nib-plan-pro", "Nib pouring into a blue flask"],
  max: ["nib-plan-max", "Nib beside an open library"],
} as const;

export function PlanCard({ plan }: { plan: Plan }) {
  const [scene, alt] = scenes[plan.id];

  return (
    <article className="plan-card" data-plan={plan.id}>
      <SceneArt name={scene} alt={alt} className="plan-art" />
      <div className="plan-body">
        <h2>{plan.name}</h2>
        <p className="plan-price"><b>{plan.price}</b><span>{plan.per}</span></p>
        <p className="plan-tagline">{plan.tagline}</p>
        <Link
          href={plan.cta.href}
          className={`site-button site-button-large w-full${plan.id === "max" ? "" : " site-button-white"}`}
        >
          {plan.cta.label}
        </Link>
        <ul>
          {plan.features.map((feature) => <li key={feature}>{feature}</li>)}
        </ul>
      </div>
    </article>
  );
}
