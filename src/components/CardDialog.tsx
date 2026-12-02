import { type FormEvent, useEffect, useRef, useState } from "react";
import { COLUMNS, PRIORITIES, type Card, type CardFields, type ColumnId, type Priority } from "../types";

interface Props {
  card?: Card; // undefined = creating a new card
  column: ColumnId;
  onSave: (fields: CardFields, column: ColumnId) => void;
  onDelete?: (id: string) => void;
  onClose: () => void;
}

export function parseLabels(text: string): string[] {
  const labels = text
    .split(",")
    .map((l) => l.trim().toLowerCase())
    .filter(Boolean);
  return [...new Set(labels)];
}

export function CardDialog({ card, column, onSave, onDelete, onClose }: Props) {
  const [title, setTitle] = useState(card?.title ?? "");
  const [description, setDescription] = useState(card?.description ?? "");
  const [priority, setPriority] = useState<Priority>(card?.priority ?? "medium");
  const [labels, setLabels] = useState(card?.labels.join(", ") ?? "");
  const [due, setDue] = useState(card?.due ?? "");
  const [targetColumn, setTargetColumn] = useState<ColumnId>(column);
  const [error, setError] = useState("");
  const dialogRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;

  // Close on Escape and keep keyboard focus inside the dialog.
  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") closeRef.current();
      if (e.key !== "Tab" || !dialogRef.current) return;
      const focusable = dialogRef.current.querySelectorAll<HTMLElement>("input, textarea, select, button");
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    }
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      previous?.focus();
    };
  }, []); // runs once per open; closeRef always holds the latest onClose

  function submit(e: FormEvent) {
    e.preventDefault();
    if (!title.trim()) {
      setError("Give the task a title");
      return;
    }
    onSave(
      { title: title.trim(), description: description.trim(), priority, labels: parseLabels(labels), due },
      targetColumn,
    );
  }

  return (
    <div className="backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div
        ref={dialogRef}
        className="dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="dialog-title"
      >
        <form onSubmit={submit} noValidate>
          <h2 id="dialog-title">{card ? "Edit task" : "New task"}</h2>

          <label>
            Title
            <input
              autoFocus
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                setError("");
              }}
              aria-invalid={!!error}
              aria-describedby={error ? "title-error" : undefined}
              maxLength={120}
            />
          </label>
          {error && (
            <span id="title-error" className="error" role="alert">
              {error}
            </span>
          )}

          <label>
            Description
            <textarea rows={3} value={description} onChange={(e) => setDescription(e.target.value)} />
          </label>

          <div className="grid-2">
            <label>
              Priority
              <select value={priority} onChange={(e) => setPriority(e.target.value as Priority)}>
                {PRIORITIES.map((p) => (
                  <option key={p} value={p}>
                    {p[0].toUpperCase() + p.slice(1)}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Due date
              <input type="date" value={due} onChange={(e) => setDue(e.target.value)} />
            </label>
          </div>

          <label>
            Labels <span className="hint">(comma separated)</span>
            <input value={labels} onChange={(e) => setLabels(e.target.value)} placeholder="ux, bug" />
          </label>

          {!card && (
            <label>
              Column
              <select value={targetColumn} onChange={(e) => setTargetColumn(e.target.value as ColumnId)}>
                {COLUMNS.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.title}
                  </option>
                ))}
              </select>
            </label>
          )}

          <div className="dialog-actions">
            {card && onDelete && (
              <button type="button" className="danger" onClick={() => onDelete(card.id)}>
                Delete
              </button>
            )}
            <span className="spacer" />
            <button type="button" className="secondary" onClick={onClose}>
              Cancel
            </button>
            <button type="submit">{card ? "Save" : "Create task"}</button>
          </div>
        </form>
      </div>
    </div>
  );
}
