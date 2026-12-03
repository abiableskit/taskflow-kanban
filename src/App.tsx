import { useCallback, useEffect, useMemo, useState } from "react";
import { CardDialog } from "./components/CardDialog";
import { Icon } from "./components/Icon";
import { ColumnView } from "./components/ColumnView";
import { Toolbar } from "./components/Toolbar";
import { adjacentColumn, findColumn, matches } from "./state/board";
import { parseBoard } from "./state/storage";
import { useBoard } from "./state/useBoard";
import { COLUMNS, type Card, type ColumnId } from "./types";

type Theme = "light" | "dark";
const THEME_KEY = "taskflow:theme";

function initialTheme(): Theme {
  try {
    const saved = localStorage.getItem(THEME_KEY);
    if (saved === "light" || saved === "dark") return saved;
  } catch {
    /* storage unavailable */
  }
  return window.matchMedia?.("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

function todayIso(): string {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

type DialogState = { mode: "new"; column: ColumnId } | { mode: "edit"; card: Card } | null;

export default function App() {
  const { board, dispatch, remove, undo, lastDeleted, clearUndo } = useBoard();
  const [query, setQuery] = useState("");
  const [priority, setPriority] = useState("");
  const [dialog, setDialog] = useState<DialogState>(null);
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [announcement, setAnnouncement] = useState("");
  const [notice, setNotice] = useState("");
  const [theme, setTheme] = useState<Theme>(initialTheme);
  const today = todayIso();

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    try {
      localStorage.setItem(THEME_KEY, theme);
    } catch {
      /* ignore */
    }
  }, [theme]);

  // Hide the undo / notice toast after a few seconds.
  useEffect(() => {
    if (!lastDeleted && !notice) return;
    const t = setTimeout(() => {
      clearUndo();
      setNotice("");
    }, 6000);
    return () => clearTimeout(t);
  }, [lastDeleted, notice, clearUndo]);

  // Search and the priority filter only change what's shown; they never change the saved board.
  const visible = useMemo(
    () =>
      Object.fromEntries(
        COLUMNS.map((c) => [
          c.id,
          board.columns[c.id].map((id) => board.cards[id]).filter((card) => matches(card, query, priority)),
        ]),
      ) as Record<ColumnId, Card[]>,
    [board, query, priority],
  );

  const columnTitle = (id: ColumnId) => COLUMNS.find((c) => c.id === id)!.title;

  // After every move I set an announcement; a hidden aria-live region reads it out to screen-reader users.
  const drop = (to: ColumnId, beforeId?: string) => {
    if (!draggingId) return;
    dispatch({ type: "move", id: draggingId, to, beforeId });
    setAnnouncement(`Moved "${board.cards[draggingId].title}" to ${columnTitle(to)}`);
    setDraggingId(null);
  };

  // Keyboard moves (Alt + arrows), so people who can't use a mouse can do everything drag-and-drop does.
  const keyMove = (id: string, key: "left" | "right" | "up" | "down") => {
    const column = findColumn(board, id);
    if (!column) return;
    const title = board.cards[id].title;
    if (key === "up" || key === "down") {
      dispatch({ type: "shift", id, delta: key === "up" ? -1 : 1 });
      setAnnouncement(`Moved "${title}" ${key}`);
    } else {
      const to = adjacentColumn(column, key === "left" ? -1 : 1);
      if (!to) return;
      dispatch({ type: "move", id, to });
      setAnnouncement(`Moved "${title}" to ${columnTitle(to)}`);
    }
    // keep keyboard focus on the moved card after React re-renders it
    requestAnimationFrame(() => document.querySelector<HTMLElement>(`[data-card-id="${id}"]`)?.focus());
  };

  const closeDialog = useCallback(() => setDialog(null), []);

  function exportBoard() {
    const blob = new Blob([JSON.stringify(board, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `taskflow-${today}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  async function importBoard(file: File) {
    try {
      const parsed = parseBoard(JSON.parse(await file.text()));
      if (!parsed) throw new Error("invalid");
      dispatch({ type: "replace", board: parsed });
      setNotice(`Imported ${Object.keys(parsed.cards).length} tasks`);
    } catch {
      setNotice("That file is not a valid Taskflow board");
    }
  }

  const total = Object.keys(board.cards).length;
  const done = board.columns.done.length;

  return (
    <div className="app">
      <header className="app-header">
        <div>
          <h1 className="brand">
            <span className="brand-mark"><Icon name="kanban" size={20} /></span>
            Taskflow
          </h1>
          <p className="muted">
            {done} of {total} tasks done
          </p>
          <div
            className="progress"
            role="progressbar"
            aria-label="Progress"
            aria-valuenow={total ? Math.round((done / total) * 100) : 0}
            aria-valuemin={0}
            aria-valuemax={100}
          >
            <span style={{ width: `${total ? (done / total) * 100 : 0}%` }} />
          </div>
        </div>
        <Toolbar
          query={query}
          priority={priority}
          theme={theme}
          onQuery={setQuery}
          onPriority={setPriority}
          onToggleTheme={() => setTheme((t) => (t === "dark" ? "light" : "dark"))}
          onNew={() => setDialog({ mode: "new", column: "todo" })}
          onExport={exportBoard}
          onImport={importBoard}
        />
      </header>

      <main className="board">
        {COLUMNS.map((c) => (
          <ColumnView
            key={c.id}
            id={c.id}
            title={c.title}
            cards={visible[c.id]}
            total={board.columns[c.id].length}
            today={today}
            draggingId={draggingId}
            onAdd={(column) => setDialog({ mode: "new", column })}
            onOpen={(card) => setDialog({ mode: "edit", card })}
            onDragStart={setDraggingId}
            onDragEnd={() => setDraggingId(null)}
            onDrop={drop}
            onKeyMove={keyMove}
          />
        ))}
      </main>

      <p id="move-help" className="help muted">
        Tip: focus a card and press <kbd>Alt</kbd> + <kbd>←</kbd>/<kbd>→</kbd> to move it between columns,{" "}
        <kbd>Alt</kbd> + <kbd>↑</kbd>/<kbd>↓</kbd> to reorder, or <kbd>Enter</kbd> to edit.
      </p>
      <div className="sr-only" aria-live="polite">
        {announcement}
      </div>

      {(lastDeleted || notice) && (
        <div className="toast" role="status">
          {lastDeleted ? (
            <>
              Deleted “{lastDeleted.card.title}”
              <button className="link" onClick={undo}>
                Undo
              </button>
            </>
          ) : (
            notice
          )}
        </div>
      )}

      {dialog && (
        <CardDialog
          card={dialog.mode === "edit" ? dialog.card : undefined}
          column={dialog.mode === "new" ? dialog.column : findColumn(board, dialog.card.id) ?? "todo"}
          onClose={closeDialog}
          onDelete={(id) => {
            remove(id);
            setDialog(null);
          }}
          onSave={(fields, column) => {
            if (dialog.mode === "edit") dispatch({ type: "update", id: dialog.card.id, changes: fields });
            else dispatch({ type: "add", fields, column });
            setDialog(null);
          }}
        />
      )}
    </div>
  );
}
