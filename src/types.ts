export const COLUMNS = [
  { id: "todo", title: "To do" },
  { id: "doing", title: "In progress" },
  { id: "review", title: "Review" },
  { id: "done", title: "Done" },
] as const;

export type ColumnId = (typeof COLUMNS)[number]["id"];
export const COLUMN_IDS: ColumnId[] = COLUMNS.map((c) => c.id);

export const PRIORITIES = ["low", "medium", "high"] as const;
export type Priority = (typeof PRIORITIES)[number];

export interface Card {
  id: string;
  title: string;
  description: string;
  priority: Priority;
  labels: string[];
  due: string; // YYYY-MM-DD or ""
  createdAt: string; // ISO timestamp
}

export type CardFields = Omit<Card, "id" | "createdAt">;

export interface BoardState {
  cards: Record<string, Card>;
  columns: Record<ColumnId, string[]>; // ordered card ids per column
}
