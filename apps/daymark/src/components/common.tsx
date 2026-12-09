import { useEffect, useRef, useState, type ReactNode } from "react";
import { parseCapture } from "../lib/capture";
import { fmtDur, fmtTime, relDay, today, weekday } from "../lib/dates";
import { addTask, isOverdue, toggleDone } from "../lib/store";
import type { AreaFilter, Task } from "../lib/types";
import { openTask, toast } from "../lib/ui";
import { Icon } from "./Icon";

/** Native dialog: focus trap, Escape and backdrop come from the browser. */
export function Modal({ title, onClose, children, drawer }: { title: string; onClose: () => void; children: ReactNode; drawer?: boolean }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current!;
    if (!d.open) d.showModal();
  }, []);
  return (
    <dialog ref={ref} className={drawer ? "modal drawer" : "modal"} aria-label={title} onClose={onClose} onClick={(e) => e.target === ref.current && ref.current?.close()}>
      <header className="modal-head">
        <h2>{title}</h2>
        <button className="icon-btn" onClick={() => ref.current?.close()} aria-label="Close">
          <Icon name="x" />
        </button>
      </header>
      {children}
    </dialog>
  );
}

export function Segmented<T extends string>({ value, options, onChange, label }: { value: T; options: [T, string][]; onChange: (v: T) => void; label: string }) {
  return (
    <div className="segmented" role="group" aria-label={label}>
      {options.map(([v, text]) => (
        <button key={v} aria-pressed={v === value} onClick={() => onChange(v)}>
          {text}
        </button>
      ))}
    </div>
  );
}

export const AREA_OPTIONS: [AreaFilter, string][] = [["all", "All"], ["work", "Work"], ["personal", "Personal"]];

export function Check({ task }: { task: Task }) {
  const done = task.status === "done";
  return (
    <button className="check" role="checkbox" aria-checked={done} aria-label={done ? `Mark "${task.title}" not done` : `Complete "${task.title}"`} onClick={(e) => (e.stopPropagation(), toggleDone(task))}>
      <span>{done && <Icon name="check" size={14} />}</span>
    </button>
  );
}

export const dragTask = (id: string) => ({
  draggable: true,
  onDragStart: (e: React.DragEvent) => {
    e.dataTransfer.setData("text/daymark-task", id);
    e.dataTransfer.effectAllowed = "move";
  },
});
export const droppedTask = (e: React.DragEvent) => e.dataTransfer.getData("text/daymark-task") || null;
export const allowDrop = (e: React.DragEvent) => {
  if (e.dataTransfer.types.includes("text/daymark-task")) e.preventDefault();
};

/** "Today", "Tomorrow" and "Yesterday" read as lower case mid-phrase; dates keep their capitals. */
const lower = (s: string, lead = false) => (/^(Today|Tomorrow|Yesterday)$/.test(s) && !lead ? s.toLowerCase() : s);

export function TaskMeta({ task, hidePlan }: { task: Task; hidePlan?: boolean }) {
  const overdue = isOverdue(task);
  return (
    <span className="meta">
      {task.priority === "high" && <span className="tag tag-high"><Icon name="flag" size={12} />High</span>}
      {task.due && <span className={overdue ? "tag tag-danger" : "tag"}>{overdue ? "Overdue, " : "Due "}{lower(relDay(task.due))}</span>}
      {!hidePlan && task.planDate && task.status !== "done" && (
        <span className="tag tag-plan"><Icon name="clock" size={12} />{task.planDate === today() ? "" : lower(relDay(task.planDate), true) + " "}{task.planStart != null ? fmtTime(task.planStart) : task.planDate === today() ? "Today" : ""}</span>
      )}
      <span className="tag">{fmtDur(task.durationMin)}</span>
      <span className={`area area-${task.area}`}>{task.area === "work" ? "Work" : "Personal"}</span>
    </span>
  );
}

export function TaskRow({ task, hidePlan }: { task: Task; hidePlan?: boolean }) {
  return (
    <li className={`row${task.status === "done" ? " is-done" : ""}`} {...dragTask(task.id)}>
      <Check task={task} />
      <button className="row-main" onClick={() => openTask(task.id)}>
        <span className="row-title">{task.title}</span>
        <TaskMeta task={task} hidePlan={hidePlan} />
      </button>
    </li>
  );
}

export function TaskList({ tasks, empty, hidePlan }: { tasks: Task[]; empty?: string; hidePlan?: boolean }) {
  if (!tasks.length) return empty ? <p className="empty">{empty}</p> : null;
  return (
    <ul className="rows">
      {tasks.map((t) => (
        <TaskRow key={t.id} task={t} hidePlan={hidePlan} />
      ))}
    </ul>
  );
}

export function Section({ title, count, tone, children }: { title: string; count?: number; tone?: "danger"; children: ReactNode }) {
  return (
    <section className="section">
      <h2 className={tone ? `section-title is-${tone}` : "section-title"}>
        {title}
        {count != null && <span className="count">{count}</span>}
      </h2>
      {children}
    </section>
  );
}

/** One-line capture. `defaults` lets a view pre-fill fields, such as planning for today. */
export function QuickCapture({ defaults, placeholder = "Add a task" }: { defaults?: Partial<Task>; placeholder?: string }) {
  const [text, setText] = useState("");
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const c = parseCapture(text, today(), weekday(today()));
    if (!c.title) return;
    addTask({ ...defaults, ...c, due: c.due ?? defaults?.due ?? null });
    setText("");
    toast("Task added");
  };
  return (
    <form className="capture" onSubmit={submit}>
      <Icon name="plus" />
      <input value={text} onChange={(e) => setText(e.target.value)} placeholder={placeholder} aria-label="Add a task" aria-describedby="capture-hint" enterKeyHint="done" />
      <button className="btn btn-primary" disabled={!text.trim()}>Add task</button>
      <p id="capture-hint" className="capture-hint">
        Shorthand: <code>tomorrow</code> or <code>fri</code> sets the due date, <code>45m</code> the length, <code>!high</code> the priority, <code>#personal</code> the area.
      </p>
    </form>
  );
}
