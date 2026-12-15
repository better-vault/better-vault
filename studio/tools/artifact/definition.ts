import { z } from "zod";
import { passageRefSchema } from "@/lib/grounding/passage-schema";
import { defineTool, textBlob } from "@/studio/types";

export const artifactKinds = ["explainer", "simulator", "practice", "custom"] as const;

export const artifactOptions = z.object({
  kind: z.enum(artifactKinds),
  /** What to build, in the user's words: required for "custom", a refinement otherwise. */
  instructions: z.string().max(4000),
});

export const artifactData = z.object({
  /** One self-contained HTML document: inline styles and scripts, nothing loaded. */
  html: z.string(),
  /** The passages the page may cite as [n]. */
  passages: z.array(passageRefSchema),
});

export type ArtifactOptions = z.infer<typeof artifactOptions>;
export type ArtifactData = z.infer<typeof artifactData>;

export const artifactTool = defineTool({
  id: "artifact",
  options: artifactOptions,
  defaults: { kind: "explainer", instructions: "" } satisfies ArtifactOptions,
  data: artifactData,
  exports: [{ format: "html", build: async (_title, data) => textBlob(data.html, "text/html") }],
});
