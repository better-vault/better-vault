import Link from "next/link";
import { Shield01Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { describeAdds, kindsOf, permissionLabels, rawUrl, type PluginEntry } from "@/lib/site/plugin-info";
import { SceneArt } from "../scene-art";
import { PluginIcon } from "./plugin-icon";

const covers = {
  "assets/notebook-stats/cover.png": "scene-plugin-stats",
  "assets/piano-coach/cover.png": "scene-plugin-piano",
  "assets/paper/cover.png": "scene-plugin-paper",
  "assets/terminal/cover.png": "scene-plugin-terminal",
} as const;

export function PluginCard({ plugin }: { plugin: PluginEntry }) {
  const cover = plugin.cover;
  const local = cover && covers[cover as keyof typeof covers];
  const kinds = kindsOf(plugin.adds);
  const title = kinds.includes("themes") && kinds.includes("mods")
    ? "Theme and mod"
    : kinds.includes("tools") ? "Studio tool" : describeAdds(plugin.adds).join(" · ");
  const access = plugin.permissions.map((permission) => {
    if (permission === "use:ai") return "Uses your AI model";
    if (permission === "read:sources") return "Reads this notebook’s sources";
    return permissionLabels[permission] ?? permission;
  });

  return (
    <article className="plugin-card">
      <Link href={`/plugins/${plugin.id}`}>
        <div className="plugin-cover">
          {local ? (
            <SceneArt name={local} alt={`${plugin.name} plugin preview`} />
          ) : cover ? (
            // eslint-disable-next-line @next/next/no-img-element -- live covers from the plugin registry
            <img src={rawUrl(cover)} alt={`${plugin.name} plugin preview`} width={1200} height={630} loading="lazy" />
          ) : <PluginIcon icon={plugin.icon} className="size-12" />}
        </div>
        <div className="plugin-card-title"><h2>{plugin.name}</h2><span>{title}</span></div>
      </Link>
      <p>{plugin.description}</p>
      <p className="plugin-permissions">
        <HugeiconsIcon icon={Shield01Icon} size={18} aria-hidden="true" />
        {access.length ? access.join(" · ") : "Needs no access"}
      </p>
    </article>
  );
}
