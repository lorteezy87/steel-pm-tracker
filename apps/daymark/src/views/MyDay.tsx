import { useState } from "react";
import { Capacity, TimeGrid } from "../components/TimeGrid";
import { QuickCapture, Section, Segmented, TaskList } from "../components/common";
import { Icon } from "../components/Icon";
import { fmtDate, fmtDur, today } from "../lib/dates";
import { dayLoad } from "../lib/planner";
import { inArea, isOverdue, useStore } from "../lib/store";
import { openEvent, setUi } from "../lib/ui";

export function MyDay() {
  const s = useStore();
  const [pane, setPane] = useState<"tasks" | "schedule">("tasks");
  const t0 = today();
  const mine = s.tasks.filter((t) => inArea(s, t));
  const open = mine.filter((t) => t.status !== "done");
  const overdue = open.filter(isOverdue);
  const todays = open.filter((t) => !isOverdue(t) && (t.planDate === t0 || t.due === t0)).sort((a, b) => (a.planStart ?? 1e4) - (b.planStart ?? 1e4));
  const slipped = open.filter((t) => !isOverdue(t) && t.planDate != null && t.planDate < t0 && t.due !== t0);
  const done = mine.filter((t) => t.status === "done" && t.completedAt && new Date(t.completedAt).toDateString() === new Date().toDateString());
  const { planned, capacity } = dayLoad(s, t0, s.areaFilter);
  const free = capacity - planned;

  return (
    <div className="split" data-pane={pane}>
      <div className="pane pane-tasks">
        <header className="view-head">
          <div>
            <h1>My Day</h1>
            <p className="sub">{fmtDate(t0, { weekday: "long", month: "long", day: "numeric" })}</p>
          </div>
          <button className="btn" onClick={() => setUi({ planOpen: true })}><Icon name="slots" size={16} />Auto-plan</button>
        </header>
        <div className="pane-tabs">
          <Segmented label="Pane" value={pane} options={[["tasks", "Tasks"], ["schedule", "Schedule"]]} onChange={setPane} />
        </div>
        <div className="pane-scroll">
          <QuickCapture defaults={{ planDate: t0, plannedBy: "manual" }} placeholder="Add a task for today" />
          {overdue.length > 0 && <Section title="Overdue" count={overdue.length} tone="danger"><TaskList tasks={overdue} /></Section>}
          <Section title="Today" count={todays.length}>
            <TaskList tasks={todays} empty="Nothing planned for today. Add a task above, or run Auto-plan to fill open time from your task list." />
          </Section>
          {slipped.length > 0 && <Section title="Left from earlier days" count={slipped.length}><TaskList tasks={slipped} /></Section>}
          {done.length > 0 && <Section title="Done today" count={done.length}><TaskList tasks={done} hidePlan /></Section>}
        </div>
      </div>
      <aside className="pane pane-schedule" aria-label="Today's schedule">
        <header className="sched-head">
          <div className="sched-line">
            <h2>Schedule</h2>
            <button className="btn btn-quiet" onClick={() => openEvent({ date: t0, start: 9 * 60 })}><Icon name="plus" size={16} />Event</button>
          </div>
          <Capacity planned={planned} capacity={capacity} />
          <p className="sub">
            {fmtDur(planned)} planned of {fmtDur(capacity)}.{" "}
            {capacity === 0 ? "No planning hours today." : free >= 0 ? `${fmtDur(free)} open.` : <b className="is-danger">{fmtDur(-free)} over.</b>}
          </p>
        </header>
        <TimeGrid key={pane} dates={[t0]} />
      </aside>
    </div>
  );
}
