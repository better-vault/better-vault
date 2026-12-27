import { useNavigate } from "react-router";
import { NoteReader } from "@/components/notes/note-reader";
import { useNotesWorld } from "@/components/notes/use-notes-world";
import { resolveLink } from "@/lib/notes/resolve";
import { routes } from "@/lib/routes";

/** A note a bot wrote, as it will read: Obsidian's links, tags and tasks drawn. */
export default function NotePreview({ body, vaultId }: { body: string; vaultId: string }) {
  const world = useNotesWorld();
  const navigate = useNavigate();
  if (!world) return null;
  return (
    <NoteReader
      className="note-reading"
      body={body}
      world={world}
      vaultId={vaultId}
      onOpenLink={(link) => {
        const target = resolveLink(link, world, vaultId);
        if (target?.kind === "note")
          navigate(`${routes.home}?view=notes&note=${encodeURIComponent(target.note.id)}`);
        else if (target?.kind === "notebook") navigate(routes.notebook(target.notebook.id));
        else if (target?.kind === "source")
          navigate(
            `${routes.notebook(target.source.notebookId)}?source=${encodeURIComponent(target.source.id)}`,
          );
      }}
    />
  );
}
