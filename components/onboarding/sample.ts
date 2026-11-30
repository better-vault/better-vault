import { generateId } from "ai";
import type { ChatMessage, PassageRef } from "@/lib/chat/types";
import { saveChat } from "@/lib/db/messages";
import { createNotebook } from "@/lib/db/notebooks";
import { addSource, getChunks } from "@/lib/db/sources";

/**
 * The sample notebook: a short text of our own about how cells make energy,
 * and one question already answered from it, so the first answer, with its
 * citations, can be read before any model is set up.
 */
const text = `How cells make energy

Every living cell runs on a small molecule called ATP. Cells cannot store much of it, so they make it all the time, mostly from glucose. The work happens in three stages: glycolysis, the Krebs cycle and electron transport.

Glycolysis comes first and takes place in the cytoplasm, the fluid that fills the cell. Ten reactions split one glucose molecule into two molecules of pyruvate. The cell spends two ATP to begin and makes four, so the net gain is two ATP for each glucose. Glycolysis needs no oxygen, which is why it is thought to be one of the oldest ways of making energy.

When oxygen is present, pyruvate moves into the mitochondria, the parts of the cell that make most of its ATP. There each pyruvate loses a carbon as carbon dioxide and becomes acetyl-CoA, which enters the next stage.

The Krebs cycle runs in the matrix, the inner space of the mitochondrion. Each turn releases carbon dioxide and makes only one ATP. Its real yield is electrons: most of the energy leaves the cycle in two carriers, NADH and FADH2, which take the electrons to the last stage.

Electron transport takes place in the inner membrane of the mitochondrion, which is folded so that more of it fits. The carriers hand over their electrons to a chain of proteins. As the electrons pass along the chain, they pump protons out across the membrane, and the protons build up on the other side like water behind a dam.

The protons can flow back only through a protein called ATP synthase. They turn it like a small rotor, and each turn presses together the parts of new ATP. This stage makes about 28 ATP for each glucose, far more than the other two together.

At the end of the chain, oxygen accepts the electrons and joins with protons to form water. If there is no oxygen, nothing takes the electrons, so the chain stops and the Krebs cycle stops with it. Glycolysis carries on alone and yields only two ATP. To keep it going, muscle cells turn pyruvate into lactate, and yeast turns it into ethanol. This is called fermentation.`;

export const sampleQuestion = "So what happens if there's no oxygen?";

export interface SampleAnswer {
  text: string;
  passages: PassageRef[];
}

/** Makes the sample notebook and its answered question. */
export async function createSample(): Promise<{ notebookId: string; answer: SampleAnswer }> {
  const title = "How cells make energy";
  const notebookId = await createNotebook(title);
  const source = await addSource({ notebookId, title, kind: "text", text });
  const chunks = await getChunks([source.id]);
  const cite = (phrase: string, n: number): PassageRef => {
    const chunk = chunks.find((each) => each.text.includes(phrase)) ?? chunks[0];
    const at = Math.max(0, chunk.text.indexOf(phrase));
    return {
      n,
      chunkId: chunk.id,
      sourceId: source.id,
      title: source.title,
      kind: source.kind,
      snippet: chunk.text.slice(at, at + 220).trim(),
    };
  };
  const answer: SampleAnswer = {
    text: "The electron transport chain stops, because nothing takes the electrons at its end [1]. Glycolysis carries on alone and yields only two ATP for each glucose [2].",
    passages: [
      cite("At the end of the chain, oxygen accepts", 1),
      cite("Glycolysis comes first", 2),
    ],
  };
  const now = Date.now();
  const messages: ChatMessage[] = [
    {
      id: generateId(),
      role: "user",
      parts: [{ type: "text", text: sampleQuestion }],
      metadata: { createdAt: now, mode: "sources" },
    },
    {
      id: generateId(),
      role: "assistant",
      parts: [{ type: "text", text: answer.text }],
      metadata: { createdAt: now, mode: "sources", passages: answer.passages },
    },
  ];
  await saveChat({ id: generateId(), notebookId }, messages);
  return { notebookId, answer };
}
