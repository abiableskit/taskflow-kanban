import { useCallback, useEffect, useReducer, useState } from "react";
import type { Card, ColumnId } from "../types";
import { boardReducer, findColumn, sampleBoard, type Action } from "./board";
import { loadBoard, saveBoard } from "./storage";

export interface Deleted {
  card: Card;
  column: ColumnId;
  index: number;
}

/** Board state persisted to localStorage, with one-step undo for deletes. */
export function useBoard() {
  // Start from the saved board if there is a valid one, otherwise from a sample board so the app isn't empty.
  const [board, dispatch] = useReducer(boardReducer, undefined, () => loadBoard() ?? sampleBoard());
  const [lastDeleted, setLastDeleted] = useState<Deleted | null>(null);

  // Save automatically after every change.
  useEffect(() => saveBoard(board), [board]);

  const remove = useCallback(
    (id: string) => {
      const column = findColumn(board, id);
      if (!column) return;
      // I remember the card and exactly where it was, so Undo can put it back in the same place.
      setLastDeleted({ card: board.cards[id], column, index: board.columns[column].indexOf(id) });
      dispatch({ type: "delete", id });
    },
    [board],
  );

  const undo = useCallback(() => {
    if (!lastDeleted) return;
    dispatch({ type: "restore", ...lastDeleted });
    setLastDeleted(null);
  }, [lastDeleted]);

  const act = useCallback((action: Action) => dispatch(action), []);
  const clearUndo = useCallback(() => setLastDeleted(null), []);

  return { board, dispatch: act, remove, undo, lastDeleted, clearUndo };
}
