import { createContext, useContext, useMemo, useState, type ReactNode } from "react";

interface LitSource {
  /** The source pointed at, in the text or under it. */
  lit: string | null;
  setLit: (sourceId: string | null) => void;
}

const LitSourceContext = createContext<LitSource>({ lit: null, setLit: () => {} });

/**
 * Joins an answer's citations and its source cards: pointing at one lights
 * the other. Only what reads the context redraws, not the whole answer.
 */
export function LitSourceProvider({ children }: { children: ReactNode }) {
  const [lit, setLit] = useState<string | null>(null);
  const value = useMemo(() => ({ lit, setLit }), [lit]);
  return <LitSourceContext value={value}>{children}</LitSourceContext>;
}

/** Whether a source is lit, and the handlers that light it while it is pointed at or focused. */
export function useLitSource(sourceId: string) {
  const { lit, setLit } = useContext(LitSourceContext);
  return {
    lit: lit === sourceId,
    props: {
      onPointerEnter: () => setLit(sourceId),
      onPointerLeave: () => setLit(null),
      onFocus: () => setLit(sourceId),
      onBlur: () => setLit(null),
    },
  };
}
