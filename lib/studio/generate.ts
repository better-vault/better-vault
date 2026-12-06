import type { TFunction } from "i18next";
import type { ModelRef } from "@/lib/ai/catalog";
import { createOutput, failOutput, finishOutput } from "@/lib/db/outputs";
import { activeModel, availableModels, getSettings } from "@/lib/db/settings";
import { store } from "@/lib/db/store";
import {
  imageCredentialsFor,
  modelRequestFor,
  NoImageModelError,
  NoModelError,
  NoSourcesError,
  NoSpeechModelError,
  speechCredentialsFor,
} from "@/lib/studio/request";
import { toolDefinitions } from "@/studio/definitions";
import type { StudioToolId } from "@/studio/tools";
import type { SavedOptions } from "@/studio/types";

/**
 * Making a Studio output, outside any component: the Studio sheet's runner
 * and automations both start outputs through here.
 */

/** Outputs being generated in this page, whichever notebook they belong to. */
export const runningOutputs = new Set<string>();

/** What went wrong, in words for the person. */
export function studioErrorMessage(error: unknown, t: TFunction<"studio">): string {
  if (error instanceof NoModelError) return t("errors.noModel");
  if (error instanceof NoSourcesError) return t("errors.noSources");
  if (error instanceof NoImageModelError) return t("errors.noImageModel");
  if (error instanceof NoSpeechModelError) return t("errors.noSpeechModel");
  return error instanceof Error ? error.message : String(error);
}

/**
 * Generates an output that is already saved as "generating", and saves the
 * result or the error on it. Resolves with whether it finished.
 */
export async function generateOutput(
  outputId: string,
  toolId: StudioToolId,
  saved: SavedOptions,
  t: TFunction<"studio">,
  /** The chat model to write it with; the tool's own choice or the prompt bar's when absent. */
  model?: ModelRef | null,
): Promise<boolean> {
  runningOutputs.add(outputId);
  try {
    const request = await modelRequestFor(
      saved.common.sourceIds,
      saved.common.focus,
      undefined,
      toolDefinitions[toolId]?.textModel?.(saved.tool) ?? model,
    );
    const imageRef = toolDefinitions[toolId]?.imageModel?.(saved.tool) ?? null;
    const imageCredentials = imageRef ? await imageCredentialsFor(imageRef) : undefined;
    const speechRef = toolDefinitions[toolId]?.speechModel?.(saved.tool) ?? null;
    const speechCredentials = speechRef ? await speechCredentialsFor(speechRef) : undefined;

    const response = await fetch("/api/studio", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        tool: toolId,
        options: saved.tool,
        language: saved.common.language,
        focus: saved.common.focus,
        passages: request.passages,
        model: request.model,
        credentials: request.credentials,
        effort: request.effort,
        imageCredentials,
        speechCredentials,
      }),
    });
    const body = (await response.json().catch(() => ({}))) as {
      title?: string;
      data?: unknown;
      files?: { id: string; mime: string; base64: string }[];
      error?: string;
    };
    if (!response.ok || body.title === undefined)
      throw new Error(body.error ?? response.statusText);
    // Files made with the output (an audio overview's sound) are kept as bytes beside it.
    const notebook = (await store().getOutput(outputId))?.notebookId;
    for (const file of body.files ?? [])
      if (notebook)
        await store().putBlob({
          id: file.id,
          notebookId: notebook,
          outputId,
          mime: file.mime,
          data: Uint8Array.from(atob(file.base64), (char) => char.charCodeAt(0)),
          createdAt: Date.now(),
        });
    await finishOutput(outputId, { title: body.title, data: body.data });
    return true;
  } catch (error) {
    await failOutput(outputId, studioErrorMessage(error, t));
    return false;
  } finally {
    runningOutputs.delete(outputId);
  }
}

/**
 * Saves a new output as "generating" in a notebook and returns its id; the
 * caller starts `generateOutput` on it. Throws when no model can be used.
 */
export async function startOutput(
  notebookId: string,
  toolId: StudioToolId,
  options: SavedOptions,
  t: TFunction<"studio">,
  preferred?: ModelRef | null,
): Promise<string> {
  const settings = await getSettings();
  const usable = preferred
    ? availableModels(settings).find(
        (each) => each.provider === preferred.provider && each.modelId === preferred.modelId,
      )
    : undefined;
  const model = usable ?? activeModel(settings);
  if (!model) throw new NoModelError(t("errors.noModel"));
  return createOutput({
    notebookId,
    toolId,
    title: t(`tools.${toolId}.name`),
    options,
    sourceIds: options.common.sourceIds,
    model,
  });
}
