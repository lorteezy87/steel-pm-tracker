import { useState } from "react";
import { allowDrop, dragTask, droppedTask, QuickCapture, TaskMeta } from "../components/common";
import { inArea, updateTask, useStore } from "../lib/store";
import type { Status } from "../lib/types";
import { openTask } from "../lib/ui";

const COLUMNS: [Status, string][] = [["todo", "To do"], ["doing", "In progress"], ["done", "Done"]];

export function Board() {
  const s = useStore();
  const [over, setOver] = useState<Status | null>(null);
  const tasks = s.tasks.filter((t) => inArea(s, t));
  return (
    <div className="page">
      <header className="view-head">
        <div>
          <h1>Board</h1>
          <p className="sub">Drag a card between columns, or change its status on the card.</p>
        </div>
      </header>
      <div className="page-scroll">
        <div className="narrow"><QuickCapture /></div>
        <div className="board">
          {COLUMNS.map(([status, label]) => {
            const col = tasks.filter((t) => t.status === status).sort((a, b) => (status === "done" ? (b.completedAt ?? 0) - (a.completedAt ?? 0) : (a.due ?? "9").localeCompare(b.due ?? "9")));
            return (
              <section
                key={status}
                className={`column${over === status ? " is-over" : ""}`}
                aria-label={label}
                onDragOver={(e) => (allowDrop(e), setOver(status))}
                onDragLeave={() => setOver(null)}
                onDrop={(e) => {
                  const id = droppedTask(e);
                  setOver(null);
                  if (id) updateTask(id, { status });
                }}
              >
                <h2 className="section-title">{label}<span className="count">{col.length}</span></h2>
                {col.length === 0 && <p className="daycol-empty">{status === "done" ? "Nothing finished yet" : "Drop a task here"}</p>}
                {col.slice(0, status === "done" ? 20 : undefined).map((t) => (
                  <article key={t.id} className={`card${status === "done" ? " is-done" : ""}`} {...dragTask(t.id)}>
                    <button className="card-title" onClick={() => openTask(t.id)}>{t.title}</button>
                    <TaskMeta task={t} />
                    <select value={t.status} onChange={(e) => updateTask(t.id, { status: e.target.value as Status })} aria-label={`Status of "${t.title}"`}>
                      {COLUMNS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                    </select>
                  </article>
                ))}
              </section>
            );
          })}
        </div>
      </div>
    </div>
  );
}
