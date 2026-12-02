import type { DragEvent, KeyboardEvent } from "react";
import type { Card, ColumnId } from "../types";
import { isOverdue } from "../state/board";

interface Props {
  card: Card;
  column: ColumnId;
  today: string;
  dragging: boolean;
  onOpen: (card: Card) => void;
  onDragStart: (id: string) => void;
  onDragEnd: () => void;
  onDropBefore: (beforeId: string) => void;
  onKeyMove: (id: string, key: "left" | "right" | "up" | "down") => void;
}

const KEYS = { ArrowLeft: "left", ArrowRight: "right", ArrowUp: "up", ArrowDown: "down" } as const;

export function CardView(p: Props) {
  const { card } = p;
  const overdue = isOverdue(card, p.today, p.column);

  function onKeyDown(e: KeyboardEvent) {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      p.onOpen(card);
    } else if (e.altKey && e.key in KEYS) {
      e.preventDefault();
      p.onKeyMove(card.id, KEYS[e.key as keyof typeof KEYS]);
    }
  }

  return (
    <article
      className={`card priority-${card.priority}${p.dragging ? " dragging" : ""}`}
      tabIndex={0}
      draggable
      data-card-id={card.id}
      aria-label={`${card.title}, ${card.priority} priority`}
      aria-describedby="move-help"
      onClick={() => p.onOpen(card)}
      onKeyDown={onKeyDown}
      onDragStart={(e: DragEvent) => {
        e.dataTransfer.effectAllowed = "move";
        e.dataTransfer.setData("text/plain", card.id);
        p.onDragStart(card.id);
      }}
      onDragEnd={p.onDragEnd}
      onDragOver={(e) => e.preventDefault()}
      onDrop={(e) => {
        e.preventDefault();
        e.stopPropagation();
        p.onDropBefore(card.id);
      }}
    >
      <div className="card-top">
        <span className={`badge badge-${card.priority}`}>{card.priority}</span>
        {card.due && (
          <time className={overdue ? "due overdue" : "due"} dateTime={card.due}>
            {overdue ? "Overdue · " : ""}
            {formatDue(card.due)}
          </time>
        )}
      </div>
      <h3>{card.title}</h3>
      {card.description && <p>{card.description}</p>}
      {card.labels.length > 0 && (
        <ul className="labels" aria-label="Labels">
          {card.labels.map((l) => (
            <li key={l}>{l}</li>
          ))}
        </ul>
      )}
    </article>
  );
}

function formatDue(iso: string): string {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString("en-US", { month: "short", day: "numeric" });
}
