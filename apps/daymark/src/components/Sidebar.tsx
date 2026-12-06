import { useEffect } from "react";
import { hasSample, setAreaFilter, startTimer, stopTimer, useStore } from "../lib/store";
import { go, openTask, setUi, toast, useUi, type View } from "../lib/ui";
import { AREA_OPTIONS, Segmented } from "./common";
import { Icon, type IconName } from "./Icon";
import { useNow } from "./TimeGrid";

export const NAV: [View, string, IconName][] = [
  ["my-day", "My Day", "day"],
  ["tasks", "Tasks", "list"],
  ["planner", "Planner", "planner"],
  ["calendar", "Calendar", "calendar"],
  ["board", "Board", "board"],
  ["notes", "Notes", "note"],
  ["settings", "Settings and data", "settings"],
];

function FocusTimer() {
  const s = useStore();
  const now = useNow(s.timer ? 1000 : 60000).getTime();
  const tm = s.timer;
  const task = s.tasks.find((t) => t.id === tm?.taskId);
  const left = tm ? Math.max(0, Math.ceil((tm.endsAt - now) / 1000)) : 0;
  const clock = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, "0")}`;

  useEffect(() => {
    if (!tm) return;
    document.title = `${clock} Focus, Daymark`;
    if (left === 0) {
      const mins = stopTimer();
      toast(`Focus session finished. ${mins} minutes logged${task ? ` to "${task.title}"` : ""}.`);
    }
    return () => void (document.title = "Daymark");
  }, [tm, left, clock, task]);

  if (!tm)
    return (
      <div className="focus">
        <div>
          <b>Focus timer</b>
          <span>{s.settings.focusMin} minute session</span>
        </div>
        <button className="icon-btn" onClick={() => startTimer(null)} aria-label="Start a focus session"><Icon name="play" /></button>
      </div>
    );
  const pct = 100 - ((tm.endsAt - now) / (tm.endsAt - tm.startedAt)) * 100;
  return (
    <div className="focus is-running">
      <div>
        <b className="focus-clock" role="timer" aria-live="off">{clock}</b>
        {task ? <button className="link" onClick={() => openTask(task.id)}>{task.title}</button> : <span>Focus session</span>}
      </div>
      <button className="icon-btn" onClick={() => toast(`Focus stopped. ${stopTimer()} minutes logged.`)} aria-label="Stop focus session"><Icon name="stop" /></button>
      <i style={{ width: `${Math.min(100, pct)}%` }} />
    </div>
  );
}

export function Sidebar() {
  const s = useStore();
  const { view, navOpen } = useUi();
  const open = s.tasks.filter((t) => t.status !== "done").length;
  return (
    <>
      {navOpen && <div className="scrim" onClick={() => setUi({ navOpen: false })} />}
      <aside className={`sidebar${navOpen ? " is-open" : ""}`}>
        <div className="brand">
          <svg width="26" height="26" viewBox="0 0 32 32" aria-hidden="true"><rect width="32" height="32" rx="8" fill="var(--primary)" /><path d="M16 6v20M9 12h14l-3 5H12z" fill="none" stroke="#fff" strokeWidth="2.4" strokeLinejoin="round" strokeLinecap="round" /></svg>
          <span>Daymark</span>
        </div>
        <Segmented label="Show work, personal or all" value={s.areaFilter} options={AREA_OPTIONS} onChange={setAreaFilter} />
        <nav aria-label="Views">
          {NAV.map(([v, label, icon]) => (
            <a key={v} href={`#/${v}`} aria-current={view === v ? "page" : undefined} onClick={() => (go(v), setUi({ navOpen: false }))}>
              <Icon name={icon} />
              {label}
              {v === "tasks" && open > 0 && <span className="count">{open}</span>}
            </a>
          ))}
        </nav>
        <FocusTimer />
        <p className="local-note">{hasSample(s) ? "Sample data is loaded. " : ""}Saved in this browser only.</p>
      </aside>
    </>
  );
}
