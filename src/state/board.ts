import { COLUMN_IDS, type BoardState, type Card, type CardFields, type ColumnId } from "../types";

// Every change the app can make, listed in one place.
export type Action =
  | { type: "add"; fields: CardFields; column: ColumnId }
  | { type: "update"; id: string; changes: Partial<CardFields> }
  | { type: "delete"; id: string }
  | { type: "restore"; card: Card; column: ColumnId; index: number }
  /** Move a card to a column, placed before `beforeId` (or at the end when omitted). */
  | { type: "move"; id: string; to: ColumnId; beforeId?: string }
  /** Move a card up (-1) or down (+1) inside its column. */
  | { type: "shift"; id: string; delta: -1 | 1 }
  | { type: "replace"; board: BoardState };

export function newId(): string {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

export function emptyBoard(): BoardState {
  return {
    cards: {},
    columns: Object.fromEntries(COLUMN_IDS.map((c) => [c, []])) as unknown as BoardState["columns"],
  };
}

export function findColumn(state: BoardState, id: string): ColumnId | undefined {
  return COLUMN_IDS.find((c) => state.columns[c].includes(id));
}

// Every change to the board goes through this one function. It never edits the old board; it returns a new one.
// That makes it easy to test and lets React see exactly what changed.
export function boardReducer(state: BoardState, action: Action): BoardState {
  switch (action.type) {
    case "add": {
      const card: Card = { ...action.fields, id: newId(), createdAt: new Date().toISOString() };
      return {
        cards: { ...state.cards, [card.id]: card },
        columns: { ...state.columns, [action.column]: [...state.columns[action.column], card.id] },
      };
    }

    case "update": {
      const card = state.cards[action.id];
      if (!card) return state;
      return { ...state, cards: { ...state.cards, [card.id]: { ...card, ...action.changes } } };
    }

    case "delete": {
      const column = findColumn(state, action.id);
      if (!column) return state;
      const { [action.id]: _removed, ...cards } = state.cards;
      void _removed;
      return {
        cards,
        columns: { ...state.columns, [column]: state.columns[column].filter((x) => x !== action.id) },
      };
    }

    case "restore": {
      // Put the card back at its old position (or at the end if the column has since got shorter).
      const list = [...state.columns[action.column]];
      list.splice(Math.min(action.index, list.length), 0, action.card.id);
      return {
        cards: { ...state.cards, [action.card.id]: action.card },
        columns: { ...state.columns, [action.column]: list },
      };
    }

    case "move": {
      const from = findColumn(state, action.id);
      if (!from || action.beforeId === action.id) return state;
      const columns = { ...state.columns, [from]: state.columns[from].filter((x) => x !== action.id) };
      const target = [...columns[action.to]];
      // Cards are stored once by id; columns only hold ids. So moving a card just moves its id between lists.
      const at = action.beforeId ? target.indexOf(action.beforeId) : -1;
      target.splice(at === -1 ? target.length : at, 0, action.id);
      columns[action.to] = target;
      return { ...state, columns };
    }

    case "shift": {
      const column = findColumn(state, action.id);
      if (!column) return state;
      const list = [...state.columns[column]];
      const i = list.indexOf(action.id);
      const j = i + action.delta;
      if (j < 0 || j >= list.length) return state;
      [list[i], list[j]] = [list[j], list[i]];
      return { ...state, columns: { ...state.columns, [column]: list } };
    }

    case "replace":
      return action.board;
  }
}

/** Neighbouring column, or undefined at the edges. */
export function adjacentColumn(column: ColumnId, delta: -1 | 1): ColumnId | undefined {
  return COLUMN_IDS[COLUMN_IDS.indexOf(column) + delta];
}

export function matches(card: Card, query: string, priority: string): boolean {
  if (priority && card.priority !== priority) return false;
  const q = query.trim().toLowerCase();
  if (!q) return true;
  return [card.title, card.description, ...card.labels].some((t) => t.toLowerCase().includes(q));
}

export function isOverdue(card: Card, today: string, column: ColumnId): boolean {
  return column !== "done" && card.due !== "" && card.due < today;
}

export function sampleBoard(): BoardState {
  let board = emptyBoard();
  const add = (column: ColumnId, fields: Partial<CardFields> & { title: string }) => {
    board = boardReducer(board, {
      type: "add",
      column,
      fields: { description: "", priority: "medium", labels: [], due: "", ...fields },
    });
  };
  add("todo", { title: "Write project README", labels: ["docs"], priority: "high" });
  add("todo", { title: "Add keyboard shortcuts help", labels: ["a11y", "ux"], priority: "low" });
  add("todo", { title: "Set up error monitoring", description: "Pick a tool and add it to the build.", labels: ["infra"] });
  add("doing", { title: "Design mobile layout", description: "Columns should scroll horizontally on small screens.", labels: ["ux"], priority: "high" });
  add("doing", { title: "Write reducer tests", labels: ["testing"] });
  add("review", { title: "Dark mode", labels: ["ux"], priority: "low" });
  add("done", { title: "Create Vite + React + TypeScript project", labels: ["infra"] });
  add("done", { title: "Persist the board in localStorage", labels: ["feature"] });
  return board;
}
