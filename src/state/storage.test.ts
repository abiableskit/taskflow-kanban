import { sampleBoard } from "./board";
import { STORAGE_KEY, loadBoard, parseBoard, saveBoard } from "./storage";

const clone = <T,>(v: T): T => JSON.parse(JSON.stringify(v));

describe("parseBoard", () => {
  it("accepts a valid board", () => {
    const b = sampleBoard();
    expect(parseBoard(JSON.parse(JSON.stringify(b)))).toEqual(b);
  });

  it.each([
    ["null", null],
    ["a string", "board"],
    ["missing columns", { cards: {} }],
    ["missing a column", { cards: {}, columns: { todo: [], doing: [], review: [] } }],
    ["unknown card id", { cards: {}, columns: { todo: ["x"], doing: [], review: [], done: [] } }],
  ])("rejects %s", (_label, value) => {
    expect(parseBoard(value)).toBeNull();
  });

  it("rejects cards with a bad shape, duplicates or orphans", () => {
    const b = clone(sampleBoard());
    const id = b.columns.todo[0];

    const badPriority = clone(b);
    (badPriority.cards[id] as { priority: string }).priority = "urgent"; // deliberately invalid
    expect(parseBoard(badPriority)).toBeNull();

    const duplicate = clone(b);
    duplicate.columns.done.push(id);
    expect(parseBoard(duplicate)).toBeNull();

    const orphan = clone(b);
    orphan.columns.todo.shift();
    expect(parseBoard(orphan)).toBeNull();
  });
});

describe("load and save", () => {
  beforeEach(() => localStorage.clear());

  it("round-trips through localStorage", () => {
    const b = sampleBoard();
    saveBoard(b);
    expect(loadBoard()).toEqual(b);
  });

  it("returns null for missing or corrupted data", () => {
    expect(loadBoard()).toBeNull();
    localStorage.setItem(STORAGE_KEY, "{not json");
    expect(loadBoard()).toBeNull();
  });
});
