import { useState } from "react";
import { Icon } from "./Icon";
import type { Card, ColumnId } from "../types";
import { CardView } from "./CardView";

interface Props {
  id: ColumnId;
  title: string;
  cards: Card[];
  total: number;
  today: string;
  draggingId: string | null;
  onAdd: (column: ColumnId) => void;
  onOpen: (card: Card) => void;
  onDragStart: (id: string) => void;
  onDragEnd: () => void;
  onDrop: (to: ColumnId, beforeId?: string) => void;
  onKeyMove: (id: string, key: "left" | "right" | "up" | "down") => void;
}

export function ColumnView(p: Props) {
  const [over, setOver] = useState(false);
  const filtered = p.cards.length !== p.total;

  return (
    <section
      className={`column${over ? " drop-target" : ""}`}
      aria-labelledby={`col-${p.id}`}
      onDragOver={(e) => {
        e.preventDefault();
        e.dataTransfer.dropEffect = "move";
        setOver(true);
      }}
      onDragLeave={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setOver(false);
      }}
      onDrop={(e) => {
        e.preventDefault();
        setOver(false);
        p.onDrop(p.id);
      }}
    >
      <header className="column-header">
        <h2 id={`col-${p.id}`}>
          {p.title}
          <span className="count" aria-label={`${p.cards.length} tasks`}>
            {filtered ? `${p.cards.length}/${p.total}` : p.total}
          </span>
        </h2>
        <button className="icon" onClick={() => p.onAdd(p.id)} aria-label={`Add task to ${p.title}`}>
          <Icon name="plus" size={16} />
        </button>
      </header>

      <div className="cards">
        {p.cards.map((card) => (
          <CardView
            key={card.id}
            card={card}
            column={p.id}
            today={p.today}
            dragging={p.draggingId === card.id}
            onOpen={p.onOpen}
            onDragStart={p.onDragStart}
            onDragEnd={p.onDragEnd}
            onDropBefore={(beforeId) => {
              setOver(false);
              p.onDrop(p.id, beforeId);
            }}
            onKeyMove={p.onKeyMove}
          />
        ))}
        {p.cards.length === 0 && <p className="empty">{filtered ? "No matching tasks" : "Drop tasks here"}</p>}
      </div>
    </section>
  );
}
