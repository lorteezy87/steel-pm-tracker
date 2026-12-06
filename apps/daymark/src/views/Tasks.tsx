import { useState } from "react";
import { QuickCapture, Section, TaskList } from "../components/common";
import { Icon } from "../components/Icon";
import { addDays, startOfWeek, today } from "../lib/dates";
import { inArea, useStore } from "../lib/store";
import type { Task } from "../lib/types";
import { setUi } from "../lib/ui";

const RANK = { high: 0, medium: 1, low: 2 };

export function Tasks() {
  const s = useStore();
  const [q, setQ] = useState("");
  const [showDone, setShowDone] = useState(false);
  const t0 = today();
  const weekEnd = addDays(startOfWeek(t0), 6);
  const match = (t: Task) => inArea(s, t) && (!q || (t.title + " " + t.notes).toLowerCase().includes(q.toLowerCase()));
  const open = s.tasks.filter((t) => t.status !== "done" && match(t)).sort((a, b) => (a.due ?? "9").localeCompare(b.due ?? "9") || RANK[a.priority] - RANK[b.priority]);
  const done = s.tasks.filter((t) => t.status === "done" && match(t)).sort((a, b) => (b.completedAt ?? 0) - (a.completedAt ?? 0));
  const groups: [string, Task[], "danger"?][] = [
    ["Overdue", open.filter((t) => t.due && t.due < t0), "danger"],
    ["Due today", open.filter((t) => t.due === t0)],
    ["Due this week", open.filter((t) => t.due && t.due > t0 && t.due <= weekEnd)],
    ["Due later", open.filter((t) => t.due && t.due > weekEnd)],
    ["No due date", open.filter((t) => !t.due)],
  ];

  return (
    <div className="page">
      <header className="view-head">
        <div>
          <h1>Tasks</h1>
          <p className="sub">{open.length} open{q ? ` matching "${q}"` : ""}</p>
        </div>
        <button className="btn" onClick={() => setUi({ planOpen: true })}><Icon name="slots" size={16} />Auto-plan</button>
      </header>
      <div className="page-scroll narrow">
        <QuickCapture />
        <div className="toolbar">
          <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search tasks" aria-label="Search tasks" />
          <label className="checkline"><input type="checkbox" checked={showDone} onChange={(e) => setShowDone(e.target.checked)} /><span>Show completed</span></label>
        </div>
        {open.length === 0 && <p className="empty">{q ? "No open tasks match that search." : "No open tasks. Add one above."}</p>}
        {groups.map(([title, tasks, tone]) => tasks.length > 0 && <Section key={title} title={title} count={tasks.length} tone={tone}><TaskList tasks={tasks} /></Section>)}
        {showDone && <Section title="Completed" count={done.length}><TaskList tasks={done} empty="Nothing completed yet." hidePlan /></Section>}
      </div>
    </div>
  );
}
