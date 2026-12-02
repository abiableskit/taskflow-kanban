import type { BoardState, CardFields } from "../types";
import { adjacentColumn, boardReducer, emptyBoard, isOverdue, matches, sampleBoard } from "./board";

const fields = (title: string, extra: Partial<CardFields> = {}): CardFields => ({
  title,
  description: "",
  priority: "medium",
  labels: [],
  due: "",
  ...extra,
});

function boardWith(titles: Record<string, string[]>): { board: BoardState; ids: Record<string, string> } {
  let board = emptyBoard();
  for (const [column, list] of Object.entries(titles)) {
    for (const t of list) board = boardReducer(board, { type: "add", column: column as never, fields: fields(t) });
  }
  const ids = Object.fromEntries(Object.values(board.cards).map((c) => [c.title, c.id]));
  return { board, ids };
}

const titles = (b: BoardState, col: keyof BoardState["columns"]) => b.columns[col].map((id) => b.cards[id].title);

describe("boardReducer", () => {
  it("adds cards to the end of a column", () => {
    const { board } = boardWith({ todo: ["A", "B"] });
    expect(titles(board, "todo")).toEqual(["A", "B"]);
    expect(Object.values(board.cards)[0].createdAt).toMatch(/^\d{4}-/);
  });

  it("updates a card", () => {
    const { board, ids } = boardWith({ todo: ["A"] });
    const next = boardReducer(board, { type: "update", id: ids.A, changes: { priority: "high" } });
    expect(next.cards[ids.A].priority).toBe("high");
    expect(board.cards[ids.A].priority).toBe("medium"); // immutability
  });

  it("deletes and restores at the same position", () => {
    const { board, ids } = boardWith({ todo: ["A", "B", "C"] });
    const card = board.cards[ids.B];
    const deleted = boardReducer(board, { type: "delete", id: ids.B });
    expect(titles(deleted, "todo")).toEqual(["A", "C"]);
    expect(deleted.cards[ids.B]).toBeUndefined();
    const restored = boardReducer(deleted, { type: "restore", card, column: "todo", index: 1 });
    expect(titles(restored, "todo")).toEqual(["A", "B", "C"]);
  });

  it("moves a card to another column, before a given card", () => {
    const { board, ids } = boardWith({ todo: ["A", "B"], doing: ["X", "Y"] });
    const next = boardReducer(board, { type: "move", id: ids.A, to: "doing", beforeId: ids.Y });
    expect(titles(next, "todo")).toEqual(["B"]);
    expect(titles(next, "doing")).toEqual(["X", "A", "Y"]);
  });

  it("moves to the end when no target card is given", () => {
    const { board, ids } = boardWith({ todo: ["A"], done: ["X"] });
    expect(titles(boardReducer(board, { type: "move", id: ids.A, to: "done" }), "done")).toEqual(["X", "A"]);
  });

  it("reorders within a column", () => {
    const { board, ids } = boardWith({ todo: ["A", "B", "C"] });
    const down = boardReducer(board, { type: "move", id: ids.A, to: "todo", beforeId: ids.C });
    expect(titles(down, "todo")).toEqual(["B", "A", "C"]);
    const up = boardReducer(board, { type: "move", id: ids.C, to: "todo", beforeId: ids.A });
    expect(titles(up, "todo")).toEqual(["C", "A", "B"]);
    expect(boardReducer(board, { type: "move", id: ids.A, to: "todo", beforeId: ids.A })).toBe(board);
  });

  it("shifts up and down but not past the edges", () => {
    const { board, ids } = boardWith({ todo: ["A", "B"] });
    expect(titles(boardReducer(board, { type: "shift", id: ids.B, delta: -1 }), "todo")).toEqual(["B", "A"]);
    expect(boardReducer(board, { type: "shift", id: ids.A, delta: -1 })).toBe(board);
    expect(boardReducer(board, { type: "shift", id: ids.B, delta: 1 })).toBe(board);
  });

  it("ignores unknown ids", () => {
    const { board } = boardWith({ todo: ["A"] });
    expect(boardReducer(board, { type: "delete", id: "nope" })).toBe(board);
    expect(boardReducer(board, { type: "move", id: "nope", to: "done" })).toBe(board);
  });
});

describe("helpers", () => {
  const card = { ...fields("Fix login bug", { labels: ["auth"], priority: "high", due: "2026-01-10" }), id: "1", createdAt: "" };

  it("matches by title, label and priority", () => {
    expect(matches(card, "LOGIN", "")).toBe(true);
    expect(matches(card, "auth", "high")).toBe(true);
    expect(matches(card, "", "low")).toBe(false);
    expect(matches(card, "payments", "")).toBe(false);
  });

  it("flags overdue cards unless they are done", () => {
    expect(isOverdue(card, "2026-01-11", "doing")).toBe(true);
    expect(isOverdue(card, "2026-01-10", "doing")).toBe(false);
    expect(isOverdue(card, "2026-02-01", "done")).toBe(false);
  });

  it("finds adjacent columns", () => {
    expect(adjacentColumn("todo", 1)).toBe("doing");
    expect(adjacentColumn("todo", -1)).toBeUndefined();
    expect(adjacentColumn("done", 1)).toBeUndefined();
  });

  it("builds a consistent sample board", () => {
    const b = sampleBoard();
    const placed = Object.values(b.columns).flat();
    expect(placed.length).toBe(Object.keys(b.cards).length);
    expect(new Set(placed).size).toBe(placed.length);
  });
});
