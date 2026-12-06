import { TimeGrid } from "../components/TimeGrid";
import { Segmented } from "../components/common";
import { Icon } from "../components/Icon";
import { addDays, addMonths, fmtDate, fmtTime, monthGrid, today, weekOf } from "../lib/dates";
import { inArea, useStore } from "../lib/store";
import { openEvent, setUi, useUi } from "../lib/ui";

export function Calendar() {
  const s = useStore();
  const { calMode: mode, calDate: date } = useUi();
  const move = (dir: number) => setUi({ calDate: mode === "month" ? addMonths(date, dir) : addDays(date, dir * (mode === "week" ? 7 : 1)) });
  const week = weekOf(date);
  const title =
    mode === "day" ? fmtDate(date, { weekday: "long", month: "long", day: "numeric" })
    : mode === "week" ? `${fmtDate(week[0], { month: "short", day: "numeric" })} to ${fmtDate(week[6], { month: "short", day: "numeric", year: "numeric" })}`
    : fmtDate(date, { month: "long", year: "numeric" });

  return (
    <div className="page">
      <header className="view-head">
        <div>
          <h1>Calendar</h1>
          <p className="sub">{title}</p>
        </div>
        <div className="btn-row">
          <Segmented label="Calendar range" value={mode} options={[["day", "Day"], ["week", "Week"], ["month", "Month"]]} onChange={(calMode) => setUi({ calMode })} />
          <button className="icon-btn" onClick={() => move(-1)} aria-label={`Previous ${mode}`}><Icon name="left" /></button>
          <button className="btn btn-quiet" onClick={() => setUi({ calDate: today() })}>Today</button>
          <button className="icon-btn" onClick={() => move(1)} aria-label={`Next ${mode}`}><Icon name="right" /></button>
          <button className="btn btn-primary" onClick={() => openEvent({ date: mode === "month" ? today() : date, start: 9 * 60 })}><Icon name="plus" size={16} />Event</button>
        </div>
      </header>
      {mode !== "month" ? (
        <div className="cal-wrap"><TimeGrid dates={mode === "day" ? [date] : week} showHeads /></div>
      ) : (
        <div className="month">
          {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d) => <div key={d} className="month-dow">{d}</div>)}
          {monthGrid(date).map((d) => {
            const items = [
              ...s.events.filter((e) => e.date === d && inArea(s, e)).map((e) => ({ key: e.id, at: e.start, title: e.title, cls: `area-fill-${e.area}` })),
              ...s.tasks.filter((t) => t.planDate === d && t.status !== "done" && inArea(s, t)).map((t) => ({ key: t.id, at: t.planStart ?? 1e4, title: t.title, cls: `area-edge-${t.area}` })),
              ...s.tasks.filter((t) => t.due === d && t.planDate !== d && t.status !== "done" && inArea(s, t)).map((t) => ({ key: t.id + "d", at: 2e4, title: `Due: ${t.title}`, cls: "is-due" })),
            ].sort((a, b) => a.at - b.at);
            return (
              <button key={d} className={`month-cell${d.slice(0, 7) !== date.slice(0, 7) ? " is-out" : ""}${d === today() ? " is-today" : ""}`} onClick={() => setUi({ calMode: "day", calDate: d })} aria-label={`${fmtDate(d)}, ${items.length} ${items.length === 1 ? "item" : "items"}. Open day.`}>
                <span className="month-num">{+d.slice(8)}</span>
                {items.slice(0, 3).map((i) => (
                  <span key={i.key} className={`month-item ${i.cls}`}>{i.at < 1e4 && <i>{fmtTime(i.at)}</i>}{i.title}</span>
                ))}
                {items.length > 3 && <span className="month-more">{items.length - 3} more</span>}
                {items.length > 0 && <span className="month-dot" aria-hidden="true">{items.length}</span>}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
