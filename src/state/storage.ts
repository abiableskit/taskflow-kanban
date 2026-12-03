import { COLUMN_IDS, PRIORITIES, type BoardState, type Card } from "../types";

// The v1 in the key means that if I change the data shape later, old saves won't be misread.
export const STORAGE_KEY = "taskflow:board:v1";

// TypeScript types disappear when the app runs, so data from storage or a file has to be checked by real code.
function isCard(value: unknown): value is Card {
  if (typeof value !== "object" || value === null) return false;
  const c = value as Record<string, unknown>;
  return (
    typeof c.id === "string" &&
    typeof c.title === "string" &&
    typeof c.description === "string" &&
    PRIORITIES.includes(c.priority as Card["priority"]) &&
    Array.isArray(c.labels) &&
    c.labels.every((l) => typeof l === "string") &&
    typeof c.due === "string" &&
    typeof c.createdAt === "string"
  );
}

/** Check untrusted data (localStorage or an imported file) before using it as a board. */
export function parseBoard(raw: unknown): BoardState | null {
  if (typeof raw !== "object" || raw === null) return null;
  const { cards, columns } = raw as Record<string, unknown>;
  if (typeof cards !== "object" || cards === null) return null;
  if (typeof columns !== "object" || columns === null) return null;

  const cardMap = cards as Record<string, unknown>;
  const colMap = columns as Record<string, unknown>;
  if (!Object.entries(cardMap).every(([id, c]) => isCard(c) && c.id === id)) return null;

  // Every id in a column must be a real card and appear only once; otherwise I reject the whole board.
  const seen = new Set<string>();
  for (const col of COLUMN_IDS) {
    const list = colMap[col];
    if (!Array.isArray(list)) return null;
    for (const id of list) {
      if (typeof id !== "string" || !(id in cardMap) || seen.has(id)) return null;
      seen.add(id);
    }
  }
  if (seen.size !== Object.keys(cardMap).length) return null; // every card must be on the board
  return raw as BoardState;
}

export function loadBoard(storage: Storage = localStorage): BoardState | null {
  try {
    const text = storage.getItem(STORAGE_KEY);
    return text ? parseBoard(JSON.parse(text)) : null;
  } catch {
    return null;
  }
}

export function saveBoard(board: BoardState, storage: Storage = localStorage): void {
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(board));
  } catch {
    // storage can be full or blocked (private mode); the app keeps working in memory
  }
}
