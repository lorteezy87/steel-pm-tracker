import { useEffect, useRef, useState } from "react";
import { fmtDate, fmtTime, nowMin, today } from "../lib/dates";
import { dayWindows } from "../lib/planner";
import { inArea, scheduleTask, useStore } from "../lib/store";
import type { CalEvent, Task } from "../lib/types";
import { openEvent, openTask } from "../lib/ui";
import { allowDrop, Check, dragTask, droppedTask } from "./common";

const FIRST = 6 * 60;
const LAST = 22 * 60;
const HOUR = 52;
const y = (min: number) => ((Math.min(Math.max(min, FIRST), LAST) - FIRST) / 60) * HOUR;

type Item = { start: number; end: number; lane: number; lanes: number } & ({ kind: "event"; event: CalEvent } | { kind: "task"; task: Task });

/** Side-by-side lanes for anything that overlaps. */
function layout(items: Item[]): Item[] {
  items.sort((a, b) => a.start - b.start || b.end - a.end);
  let cluster: Item[] = [];
  let clusterEnd = -1;
  const flush = () => {
    const lanes = Math.max(0, ...cluster.map((i) => i.lane)) + 1;
    cluster.forEach((i) => (i.lanes = lanes));
    cluster = [];
  };
  for (const it of items) {
    if (it.start >= clusterEnd) flush();
    const taken = new Set(cluster.filter((c) => c.end > it.start).map((c) => c.lane));
    let lane = 0;
    while (taken.has(lane)) lane++;
    it.lane = lane;
    cluster.push(it);
    clusterEnd = Math.max(clusterEnd, it.end);
  }
  flush();
  return items;
}

export function useNow(ms = 30000) {
  const [, tick] = useState(0);
  useEffect(() => {
    const id = setInterval(() => tick((n) => n + 1), ms);
    return () => clearInterval(id);
  }, [ms]);
  return new Date();
}

export function TimeGrid({ dates, showHeads = dates.length > 1 }: { dates: string[]; showHeads?: boolean }) {
  const s = useStore();
  const now = useNow();
  const scroller = useRef<HTMLDivElement>(null);
  useEffect(() => {
    scroller.current?.scrollTo({ top: y(Math.max(FIRST, Math.min(nowMin(), s.settings.workStart) - 30)) });
    // Position once per date range; later edits must not move the view.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dates.join()]);

  const minuteAt = (e: React.MouseEvent | React.DragEvent, step: number) => {
    const top = (e.currentTarget as HTMLElement).getBoundingClientRect().top;
    return Math.min(LAST - step, Math.max(FIRST, FIRST + Math.floor(((e.clientY - top) / HOUR) * 60 / step) * step));
  };
  const hours = Array.from({ length: (LAST - FIRST) / 60 }, (_, i) => FIRST + i * 60);

  return (
    <div className={dates.length > 1 ? "tg is-multi" : "tg"} ref={scroller} style={{ ["--cols" as string]: dates.length }}>
      {(showHeads || dates.some((d) => s.tasks.some((t) => t.planDate === d && t.planStart == null && t.status !== "done" && inArea(s, t)))) && (
        <div className="tg-heads">
          <div className="tg-gutter" />
          {dates.map((d) => (
            <div key={d} className={`tg-head${d === today() ? " is-today" : ""}`}>
              {showHeads && <span className="tg-day">{fmtDate(d, { weekday: "short" })} <b>{fmtDate(d, { day: "numeric" })}</b></span>}
              {s.tasks.filter((t) => t.planDate === d && t.planStart == null && t.status !== "done" && inArea(s, t)).map((t) => (
                <button key={t.id} className={`tg-anytime area-edge-${t.area}`} onClick={() => openTask(t.id)} {...dragTask(t.id)} title="Planned for this day, no time set">
                  {t.title}
                </button>
              ))}
            </div>
          ))}
        </div>
      )}
      <div className="tg-body" style={{ height: hours.length * HOUR }}>
        <div className="tg-gutter" aria-hidden="true">
          {hours.map((h) => (
            <span key={h} style={{ top: y(h) }}>{fmtTime(h)}</span>
          ))}
        </div>
        {dates.map((d) => {
          const items = layout([
            ...s.events.filter((e) => e.date === d && inArea(s, e)).map((event): Item => ({ kind: "event", event, start: event.start, end: event.start + event.durationMin, lane: 0, lanes: 1 })),
            ...s.tasks.filter((t) => t.planDate === d && t.planStart != null && inArea(s, t)).map((task): Item => ({ kind: "task", task, start: task.planStart!, end: task.planStart! + task.durationMin, lane: 0, lanes: 1 })),
          ]);
          const open = (["work", "personal"] as const).filter((a) => s.areaFilter === "all" || s.areaFilter === a).flatMap((a) => dayWindows(d, a, s.settings));
          return (
            <div
              key={d}
              className="tg-col"
              style={{ ["--hour" as string]: `${HOUR}px` }}
              onClick={(e) => e.target === e.currentTarget && openEvent({ date: d, start: minuteAt(e, 30) })}
              onDragOver={allowDrop}
              onDrop={(e) => {
                const id = droppedTask(e);
                if (id) scheduleTask(id, d, minuteAt(e, 15));
              }}
              aria-label={`${fmtDate(d)}. Select an empty time to add an event.`}
            >
              {open.map(([a, b]) => <div key={a} className="tg-hours" style={{ top: y(a), height: y(b) - y(a) }} />)}
              {items.map((it) => {
                const style = { top: y(it.start), height: Math.max(22, y(it.end) - y(it.start) - 2), left: `calc(${(it.lane / it.lanes) * 100}% + 2px)`, width: `calc(${100 / it.lanes}% - 4px)` };
                const short = it.end - it.start < 45;
                return it.kind === "event" ? (
                  <button key={it.event.id} className={`tg-item tg-event area-fill-${it.event.area}${short ? " is-short" : ""}`} style={style} onClick={() => openEvent({ id: it.event.id, date: d, start: it.start })}>
                    <b>{it.event.title}</b>
                    <span>{fmtTime(it.start)} to {fmtTime(it.end)}</span>
                  </button>
                ) : (
                  <div key={it.task.id} className={`tg-item tg-task area-edge-${it.task.area}${short ? " is-short" : ""}${it.task.status === "done" ? " is-done" : ""}`} style={style} {...dragTask(it.task.id)}>
                    <Check task={it.task} />
                    <button onClick={() => openTask(it.task.id)}>
                      <b>{it.task.title}</b>
                      <span>{fmtTime(it.start)} to {fmtTime(it.end)}{it.task.plannedBy === "auto" ? ", auto-planned" : ""}</span>
                    </button>
                  </div>
                );
              })}
              {d === today() && nowMin(now) >= FIRST && nowMin(now) <= LAST && <div className="tg-now" style={{ top: y(nowMin(now)) }} aria-label={`Now, ${fmtTime(nowMin(now))}`} />}
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function Capacity({ planned, capacity }: { planned: number; capacity: number }) {
  const pct = capacity ? Math.min(100, (planned / capacity) * 100) : planned ? 100 : 0;
  const over = planned > capacity;
  return (
    <div className={`capacity${over ? " is-over" : ""}`} role="meter" aria-valuemin={0} aria-valuemax={capacity} aria-valuenow={planned} aria-label="Planned time against available hours">
      <span style={{ width: `${pct}%` }} />
    </div>
  );
}
