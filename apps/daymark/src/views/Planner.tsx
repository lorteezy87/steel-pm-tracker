import { useState } from "react";
import { Capacity } from "../components/TimeGrid";
import { allowDrop, Check, dragTask, droppedTask, TaskList } from "../components/common";
import { Icon } from "../components/Icon";
import { addDays, fmtDate, fmtDur, fmtTime, nowMin, today } from "../lib/dates";
import { busySpans, dayLoad, dayWindows, firstFit } from "../lib/planner";
import { getState, inArea, scheduleTask, useStore } from "../lib/store";
import { openEvent, openTask, setUi } from "../lib/ui";

/** Dropping on a day takes the first open slot there; a full day keeps the task without a time. */
function planOnDay(id: string, date: string) {
  const s = getState();
  const t = s.tasks.find((x) => x.id === id);
  if (!t) return;
  const at = firstFit(dayWindows(date, t.area, s.settings), busySpans(s, date, new Set([id])), t.durationMin, date === today() ? nowMin() : 0, s.settings.bufferMin);
  scheduleTask(id, date, at);
}

export function Planner() {
  const s = useStore();
  const [from, setFrom] = useState(today());
  const [over, setOver] = useState<string | null>(null);
  const days = Array.from({ length: 7 }, (_, i) => addDays(from, i));
  const open = s.tasks.filter((t) => t.status !== "done" && inArea(s, t));
  const backlog = open.filter((t) => !t.planDate).sort((a, b) => (a.due ?? "9").localeCompare(b.due ?? "9"));
  const drop = (date: string | null) => ({
    onDragOver: (e: React.DragEvent) => (allowDrop(e), setOver(date ?? "backlog")),
    onDragLeave: () => setOver(null),
    onDrop: (e: React.DragEvent) => {
      const id = droppedTask(e);
      setOver(null);
      if (id) date ? planOnDay(id, date) : scheduleTask(id, null, null);
    },
  });

  return (
    <div className="page">
      <header className="view-head">
        <div>
          <h1>Planner</h1>
          <p className="sub">{fmtDate(days[0], { month: "short", day: "numeric" })} to {fmtDate(days[6], { month: "short", day: "numeric" })}</p>
        </div>
        <div className="btn-row">
          <button className="icon-btn" onClick={() => setFrom(addDays(from, -7))} aria-label="Previous 7 days"><Icon name="left" /></button>
          <button className="btn btn-quiet" onClick={() => setFrom(today())}>Today</button>
          <button className="icon-btn" onClick={() => setFrom(addDays(from, 7))} aria-label="Next 7 days"><Icon name="right" /></button>
          <button className="btn btn-primary" onClick={() => setUi({ planOpen: true })}><Icon name="slots" size={16} />Auto-plan</button>
        </div>
      </header>
      <div className="planner">
        <section className={`backlog${over === "backlog" ? " is-over" : ""}`} {...drop(null)} aria-label="Unscheduled tasks">
          <h2 className="section-title">Unscheduled<span className="count">{backlog.length}</span></h2>
          <p className="hint">Drag a task onto a day, or open it and choose a day. Auto-plan places all of these at once.</p>
          <TaskList tasks={backlog} empty="Every open task has a day." />
        </section>
        <div className="days">
          {days.map((d) => {
            const { planned, capacity } = dayLoad(s, d, s.areaFilter);
            const tasks = open.filter((t) => t.planDate === d).sort((a, b) => (a.planStart ?? 1e4) - (b.planStart ?? 1e4));
            const events = s.events.filter((e) => e.date === d && inArea(s, e)).sort((a, b) => a.start - b.start);
            const dueOnly = open.filter((t) => t.due === d && t.planDate !== d);
            return (
              <section key={d} className={`daycol${d === today() ? " is-today" : ""}${over === d ? " is-over" : ""}`} {...drop(d)} aria-label={fmtDate(d)}>
                <header>
                  <h2>{fmtDate(d, { weekday: "short" })} <b>{fmtDate(d, { day: "numeric" })}</b></h2>
                  <Capacity planned={planned} capacity={capacity} />
                  <p className={planned > capacity ? "sub is-danger" : "sub"}>{fmtDur(planned)} of {fmtDur(capacity)}</p>
                </header>
                {events.map((e) => (
                  <button key={e.id} className={`chip area-fill-${e.area}`} onClick={() => openEvent({ id: e.id, date: d, start: e.start })}>
                    <span>{fmtTime(e.start)}</span>{e.title}
                  </button>
                ))}
                {tasks.map((t) => (
                  <div key={t.id} className={`chip chip-task area-edge-${t.area}`} {...dragTask(t.id)}>
                    <Check task={t} />
                    <button onClick={() => openTask(t.id)}><span>{t.planStart != null ? fmtTime(t.planStart) : "Any time"}, {fmtDur(t.durationMin)}</span>{t.title}</button>
                  </div>
                ))}
                {dueOnly.map((t) => (
                  <button key={t.id} className="chip chip-due" onClick={() => openTask(t.id)}><span>Due</span>{t.title}</button>
                ))}
                {!events.length && !tasks.length && !dueOnly.length && <p className="daycol-empty">Open</p>}
              </section>
            );
          })}
        </div>
      </div>
    </div>
  );
}
