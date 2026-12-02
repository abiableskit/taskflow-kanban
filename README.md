# ✅ Taskflow: an accessible Kanban board in React and TypeScript

A polished, fully client-side Kanban board built with **React 18**, **strict TypeScript** and **Vite**. It has no backend and no UI libraries: drag and drop, the modal dialog, the theming and persistence are all written from scratch, with a test suite in **Vitest** and **React Testing Library**.

![React](https://img.shields.io/badge/React-18-61DAFB) ![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178C6) ![Vite](https://img.shields.io/badge/Vite-5-646CFF) ![Tests](https://img.shields.io/badge/tests-Vitest-6E9F18)

**Live demo:** https://abiableskit.github.io/taskflow-kanban/

## Features
- **Drag and drop** cards between columns and within a column (HTML5 drag-and-drop API)
- **Fully keyboard accessible**: <kbd>Alt</kbd>+<kbd>←/→</kbd> moves a card between columns, <kbd>Alt</kbd>+<kbd>↑/↓</kbd> reorders, <kbd>Enter</kbd> edits. Moves are announced to screen readers through an `aria-live` region
- **Accessible modal dialog**: focus trap, <kbd>Esc</kbd> to close, focus returns to the card afterwards, and labelled form errors
- **Search and filter** by text, label or priority, with "3/5" counts per column
- **Undo delete** from a toast notification
- **Saves automatically** to `localStorage`, with schema validation so corrupted data can never break the app
- **Export and import** the board as JSON (validated before it is loaded)
- **Light and dark themes**: follows the system setting, can be toggled, and the choice is remembered
- Priorities, labels, due dates with **overdue highlighting**, and a progress bar
- **Responsive**: columns become swipeable on phones; respects `prefers-reduced-motion`

## Architecture
```
src/
  types.ts                 domain types (Card, BoardState, ColumnId…)
  state/board.ts           pure reducer: add | update | delete | restore | move | shift | replace
  state/storage.ts         localStorage persistence and validation of untrusted data
  state/useBoard.ts        hook: useReducer + persistence + undo
  components/
    ColumnView.tsx         drop zone and card list
    CardView.tsx           draggable, focusable card with keyboard shortcuts
    CardDialog.tsx         create/edit modal with focus trap
    Toolbar.tsx            search, filter, import/export, theme
  App.tsx                  composition, filtering, drag state, announcements
```
**Design decisions**
- All board changes go through a **pure reducer**, which makes the logic easy to unit test and the UI predictable. Undo is simply a `restore` action.
- State is normalised: `cards` is a map by id and `columns` hold ordered id lists, so moving a card is O(n) and never copies card data.
- Anything loaded from outside (`localStorage`, imported files) is **validated at runtime**. TypeScript types alone can't protect against bad data.

## Getting started
```bash
npm install
npm run dev        # → http://localhost:5173
npm test           # Vitest + React Testing Library
npm run build      # strict type-check and production build in dist/
```

## Deploying
CI tests and builds every push. The live demo is hosted on my portfolio site: `npm run build`, then copy `dist/` into the `taskflow-kanban/` folder of [abiableskit.github.io](https://github.com/abiableskit/abiableskit.github.io). The build uses relative paths, so it runs from any folder.

To deploy from this repo instead, turn on **Settings → Pages → Source: GitHub Actions** and add the Actions variable `DEPLOY_PAGES` = `true`. The workflow's deploy job then runs on every push to `main`.

## Tests
- **Reducer**: every action, including edge cases (moving within a column, edges of a column, unknown ids, immutability)
- **Storage**: valid boards, corrupted JSON, wrong shapes, duplicate and orphaned cards
- **User flows** (React Testing Library): creating with validation, editing, closing with Escape, search and priority filters, keyboard moves with announcements, delete and undo, persistence across reloads, theme toggle

## Possible next steps
Multiple boards · touch drag on mobile with pointer events · sync to a backend · end-to-end tests with Playwright · animations with the FLIP technique
