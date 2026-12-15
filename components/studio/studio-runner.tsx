import { useContext, useEffect, useMemo, type ReactNode } from "react";
import type { ModelRef } from "@/lib/ai/catalog";
import { stableContext } from "@/lib/context";
import { useTranslation } from "react-i18next";
import type { StudioOutput } from "@/lib/db/database";
import { createReadyOutput, markInterruptedOutputs, restartOutput } from "@/lib/db/outputs";
import { generateOutput, runningOutputs, startOutput } from "@/lib/studio/generate";
import { toolDefinitions } from "@/studio/definitions";
import type { StudioToolId } from "@/studio/tools";
import type { SavedOptions } from "@/studio/types";

interface StudioRunner {
  /** Starts a new output with these options. */
  create: (toolId: StudioToolId, options: SavedOptions, model?: ModelRef | null) => Promise<void>;
  /** Runs a failed output again with its saved options. */
  retry: (output: StudioOutput) => Promise<void>;
  /** Saves an output made in the browser (a local tool) and returns its id. */
  createLocal: (
    toolId: StudioToolId,
    input: { title: string; data: unknown; sourceIds?: string[] },
  ) => Promise<string>;
}

const RunnerContext = stableContext<StudioRunner | null>("studio-runner", null);

export function StudioRunnerProvider({
  notebookId,
  children,
}: {
  notebookId: string;
  children: ReactNode;
}) {
  const { t } = useTranslation("studio");

  // Outputs left "generating" by a closed page will never finish.
  useEffect(() => {
    void markInterruptedOutputs(runningOutputs, t("status.interrupted"));
  }, [t]);

  const value = useMemo<StudioRunner>(() => {
    return {
      create: async (toolId, options, model) => {
        // The chosen model, or the prompt bar's when none was chosen or it is gone.
        const id = await startOutput(notebookId, toolId, options, t, model);
        void generateOutput(id, toolId, options, t, model);
      },
      createLocal: async (toolId, input) => {
        const definition = toolDefinitions[toolId];
        if (!definition) throw new Error(`Unknown tool: ${toolId}`);
        return createReadyOutput({
          notebookId,
          toolId,
          title: input.title,
          options: {
            common: { language: "auto", focus: "", sourceIds: input.sourceIds ?? [] },
            tool: definition.defaults,
          },
          sourceIds: input.sourceIds ?? [],
          data: definition.data.parse(input.data),
        });
      },
      retry: async (output) => {
        await restartOutput(output.id);
        void generateOutput(
          output.id,
          output.toolId as StudioToolId,
          output.options as SavedOptions,
          t,
          output.model,
        );
      },
    };
  }, [notebookId, t]);

  return <RunnerContext.Provider value={value}>{children}</RunnerContext.Provider>;
}

export function useStudioRunner(): StudioRunner {
  const context = useContext(RunnerContext);
  if (!context) throw new Error("useStudioRunner must be used inside <StudioRunnerProvider>.");
  return context;
}
