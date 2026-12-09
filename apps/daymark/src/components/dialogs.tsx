import { useMemo, useState } from "react";
import { addDays, fmtDate, fmtDur, fmtTime, fromHm, nowMin, relDay, toHm, today } from "../lib/dates";
import { autoPlan, busySpans, dayWindows, firstFit, planCandidates } from "../lib/planner";
import { applyPlan, deleteEvent, deleteTask, saveEvent, scheduleTask, startTimer, updateTask, useStore } from "../lib/store";
import type { Area, Priority, Status } from "../lib/types";
import { openEvent, openTask, setUi, toast, useUi } from "../lib/ui";
import { AREA_OPTIONS, Modal, Segmented } from "./common";
import { Icon } from "./Icon";

const DURATIONS = [15, 30, 45, 60, 90, 120, 180, 240];
const AREAS = AREA_OPTIONS.slice(1) as [Area, string][];

export function TaskDetail() {
  const s = useStore();
  const { taskId } = useUi();
  const t = s.tasks.find((x) => x.id === taskId);
  if (!t) return null;
  const set = (patch: Parameters<typeof updateTask>[1]) => updateTask(t.id, patch);

  const findSlot = () => {
    for (let i = 0; i < 14; i++) {
      const date = addDays(today(), i);
      const at = firstFit(dayWindows(date, t.area, s.settings), busySpans(s, date, new Set([t.id])), t.durationMin, i ? 0 : nowMin(), s.settings.bufferMin);
      if (at != null) {
        scheduleTask(t.id, date, at);
        return toast(`Planned for ${relDay(date).toLowerCase()} at ${fmtTime(at)}`);
      }
    }
    toast("No open slot in the next 14 days");
  };

  return (
    <Modal drawer title="Task" onClose={() => openTask(null)}>
      <div className="form">
        <label className="field">
          <span>Title</span>
          <textarea className="title-input" rows={2} value={t.title} onChange={(e) => set({ title: e.target.value })} />
        </label>
        <div className="field-row">
          <label className="field">
            <span>Status</span>
            <select value={t.status} onChange={(e) => set({ status: e.target.value as Status })}>
              <option value="todo">To do</option>
              <option value="doing">In progress</option>
              <option value="done">Done</option>
            </select>
          </label>
          <label className="field">
            <span>Priority</span>
            <select value={t.priority} onChange={(e) => set({ priority: e.target.value as Priority })}>
              <option value="high">High</option>
              <option value="medium">Medium</option>
              <option value="low">Low</option>
            </select>
          </label>
        </div>
        <div className="field-row">
          <label className="field">
            <span>Due date</span>
            <input type="date" value={t.due ?? ""} onChange={(e) => set({ due: e.target.value || null })} />
          </label>
          <label className="field">
            <span>Length</span>
            <select value={t.durationMin} onChange={(e) => set({ durationMin: +e.target.value })}>
              {[...new Set([...DURATIONS, t.durationMin])].sort((a, b) => a - b).map((d) => (
                <option key={d} value={d}>{fmtDur(d)}</option>
              ))}
            </select>
          </label>
        </div>
        <div className="field">
          <span>Area</span>
          <Segmented label="Area" value={t.area} options={AREAS} onChange={(area) => set({ area })} />
        </div>

        <fieldset className="group">
          <legend>Schedule</legend>
          <div className="field-row">
            <label className="field">
              <span>Day</span>
              <input type="date" value={t.planDate ?? ""} onChange={(e) => scheduleTask(t.id, e.target.value || null, e.target.value ? t.planStart : null)} />
            </label>
            <label className="field">
              <span>Start time</span>
              <input type="time" step={900} disabled={!t.planDate} value={t.planStart != null ? toHm(t.planStart) : ""} onChange={(e) => scheduleTask(t.id, t.planDate, e.target.value ? fromHm(e.target.value) : null)} />
            </label>
          </div>
          <div className="btn-row">
            <button className="btn" onClick={findSlot}><Icon name="slots" size={16} />Use next open slot</button>
            {t.planDate && <button className="btn btn-quiet" onClick={() => scheduleTask(t.id, null, null)}>Clear schedule</button>}
          </div>
          {t.plannedBy === "auto" && <p className="hint">Placed by auto-plan. Change the day or time to pin it where you want it.</p>}
        </fieldset>

        <label className="field">
          <span>Notes</span>
          <textarea rows={5} value={t.notes} onChange={(e) => set({ notes: e.target.value })} placeholder="Details, links, next steps" />
        </label>
      </div>
      <footer className="modal-foot">
        <button className="btn btn-primary" disabled={t.status === "done"} onClick={() => (startTimer(t.id), openTask(null), toast(`Focus started, ${s.settings.focusMin} minutes`))}>
          <Icon name="play" size={16} />Start focus
        </button>
        <span className="foot-note">{t.focusedMin ? `${fmtDur(t.focusedMin)} focused so far` : ""}</span>
        <button className="btn btn-danger" onClick={() => (deleteTask(t.id), openTask(null), toast("Task deleted", true))}>
          <Icon name="trash" size={16} />Delete
        </button>
      </footer>
    </Modal>
  );
}

export function EventDialog() {
  const s = useStore();
  const { event: draft } = useUi();
  const existing = s.events.find((e) => e.id === draft?.id);
  const [f, setF] = useState(() => existing ?? { title: "", area: (s.areaFilter === "personal" ? "personal" : "work") as Area, date: draft!.date, start: draft!.start, durationMin: 60 });
  const close = () => openEvent(null);
  return (
    <Modal title={existing ? "Event" : "New event"} onClose={close}>
      <form
        className="form"
        onSubmit={(e) => {
          e.preventDefault();
          if (!f.title.trim()) return;
          saveEvent({ ...f, title: f.title.trim(), id: existing?.id });
          close();
          toast(existing ? "Event saved" : "Event added");
        }}
      >
        <label className="field">
          <span>Title</span>
          <input autoFocus required value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} placeholder="Meeting, appointment, travel" />
        </label>
        <div className="field-row">
          <label className="field">
            <span>Day</span>
            <input type="date" required value={f.date} onChange={(e) => setF({ ...f, date: e.target.value || f.date })} />
          </label>
          <label className="field">
            <span>Start time</span>
            <input type="time" required step={900} value={toHm(f.start)} onChange={(e) => setF({ ...f, start: fromHm(e.target.value || "09:00") })} />
          </label>
        </div>
        <div className="field-row">
          <label className="field">
            <span>Length</span>
            <select value={f.durationMin} onChange={(e) => setF({ ...f, durationMin: +e.target.value })}>
              {DURATIONS.map((d) => <option key={d} value={d}>{fmtDur(d)}</option>)}
            </select>
          </label>
          <div className="field">
            <span>Area</span>
            <Segmented label="Area" value={f.area} options={AREAS} onChange={(area) => setF({ ...f, area })} />
          </div>
        </div>
        <p className="hint">Events are fixed. Auto-plan fits tasks around them.</p>
        <footer className="modal-foot">
          <button className="btn btn-primary">{existing ? "Save event" : "Add event"}</button>
          <span className="foot-note" />
          {existing && (
            <button type="button" className="btn btn-danger" onClick={() => (deleteEvent(existing.id), close(), toast("Event deleted", true))}>
              <Icon name="trash" size={16} />Delete
            </button>
          )}
        </footer>
      </form>
    </Modal>
  );
}

export function PlanDialog() {
  const s = useStore();
  const [replan, setReplan] = useState(false);
  const opts = useMemo(() => ({ today: today(), nowMin: nowMin(), area: s.areaFilter, replan }), [s.areaFilter, replan]);
  const plan = useMemo(() => autoPlan(s, opts), [s, opts]);
  const byId = new Map(s.tasks.map((t) => [t.id, t]));
  const days = [...new Set(plan.placements.map((p) => p.date))].sort();
  const close = () => setUi({ planOpen: false });
  const nothing = planCandidates(s, opts).length === 0;

  return (
    <Modal title="Auto-plan" onClose={close}>
      <div className="form">
        <p className="rule-note">
          <b>Rule-based, not AI.</b> Daymark sorts your open tasks (due today or tomorrow first, then priority, then due date) and places each in the first open slot
          inside your planning hours, around events and anything you scheduled yourself. It runs in this browser and sends nothing anywhere.
        </p>
        <label className="checkline">
          <input type="checkbox" checked={replan} onChange={(e) => setReplan(e.target.checked)} />
          <span>Also move tasks that auto-plan placed earlier</span>
        </label>
        {nothing ? (
          <p className="empty">Nothing to plan. Every open task{s.areaFilter === "all" ? "" : ` in ${s.areaFilter}`} already has a time.</p>
        ) : (
          <div className="plan-preview">
            {days.map((d) => (
              <div key={d}>
                <h3>{relDay(d)}{relDay(d) === fmtDate(d) ? "" : `, ${fmtDate(d)}`}</h3>
                <ul>
                  {plan.placements.filter((p) => p.date === d).sort((a, b) => a.start - b.start).map((p) => (
                    <li key={p.taskId}>
                      <span className="plan-time">{fmtTime(p.start)}</span>
                      <span className="plan-title">{byId.get(p.taskId)?.title}</span>
                      <span className="tag">{fmtDur(byId.get(p.taskId)!.durationMin)}</span>
                      {p.late && <span className="tag tag-danger">After due date</span>}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
            {plan.unplaced.length > 0 && (
              <div>
                <h3 className="is-attention">No room in the next 14 days</h3>
                <ul>
                  {plan.unplaced.map((id) => (
                    <li key={id}><span className="plan-title">{byId.get(id)?.title}</span><span className="tag">{fmtDur(byId.get(id)!.durationMin)}</span></li>
                  ))}
                </ul>
                <p className="hint">Shorten these, or widen your planning hours in Settings.</p>
              </div>
            )}
          </div>
        )}
      </div>
      <footer className="modal-foot">
        <button className="btn btn-primary" disabled={!plan.placements.length} onClick={() => (applyPlan(plan), close(), toast(`Planned ${plan.placements.length} ${plan.placements.length === 1 ? "task" : "tasks"}`, true))}>
          Apply plan
        </button>
        <button className="btn btn-quiet" onClick={close}>Cancel</button>
      </footer>
    </Modal>
  );
}
