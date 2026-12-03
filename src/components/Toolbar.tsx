import { type ChangeEvent, useRef } from "react";
import { PRIORITIES } from "../types";
import { Icon } from "./Icon";

interface Props {
  query: string;
  priority: string;
  theme: "light" | "dark";
  onQuery: (q: string) => void;
  onPriority: (p: string) => void;
  onToggleTheme: () => void;
  onNew: () => void;
  onExport: () => void;
  onImport: (file: File) => void;
}

export function Toolbar(p: Props) {
  const fileRef = useRef<HTMLInputElement>(null);

  return (
    <div className="toolbar">
      <input
        type="search"
        placeholder="Search tasks or labels…"
        aria-label="Search tasks"
        value={p.query}
        onChange={(e) => p.onQuery(e.target.value)}
      />
      <select aria-label="Filter by priority" value={p.priority} onChange={(e) => p.onPriority(e.target.value)}>
        <option value="">All priorities</option>
        {PRIORITIES.map((x) => (
          <option key={x} value={x}>
            {x[0].toUpperCase() + x.slice(1)}
          </option>
        ))}
      </select>
      <button className="secondary with-icon" onClick={p.onExport}>
        <Icon name="download" size={16} /> Export
      </button>
      <button className="secondary with-icon" onClick={() => fileRef.current?.click()}>
        <Icon name="upload" size={16} /> Import
      </button>
      <input
        ref={fileRef}
        type="file"
        accept="application/json"
        hidden
        data-testid="import-input"
        onChange={(e: ChangeEvent<HTMLInputElement>) => {
          const file = e.target.files?.[0];
          if (file) p.onImport(file);
          e.target.value = "";
        }}
      />
      <button
        className="secondary icon"
        onClick={p.onToggleTheme}
        aria-label={`Switch to ${p.theme === "dark" ? "light" : "dark"} mode`}
      >
        <Icon name={p.theme === "dark" ? "sun" : "moon"} size={18} />
      </button>
      <button className="with-icon" onClick={p.onNew}>
        <Icon name="plus" size={16} /> New task
      </button>
    </div>
  );
}
