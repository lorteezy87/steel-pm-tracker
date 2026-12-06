// Rule-based planning. Everything here is plain arithmetic that runs in the
// browser: no model, no network, and the same input always gives the same plan.
import { addDays, isWeekend } from "./dates";
import type { Area, AreaFilter, Priority, Settings, State, Task } from "./types";

export type Span = [start: number, end: number];

export interface Placement {
  taskId: string;
  date: string;
  start: number;
  /** Lands after the task's due date. */
  late: boolean;
}
export interface Plan {
  placements: Placement[];
  unplaced: string[];
}

const STEP = 15;
const roundUp = (m: number) => Math.ceil(m / STEP) * STEP;
const RANK: Record<Priority, number> = { high: 0, medium: 1, low: 2 };

/** Hours a task of this area may be placed in on this day. */
export function dayWindows(date: string, area: Area, s: Settings): Span[] {
  const span = (a: number, b: number): Span[] => (b > a ? [[a, b]] : []);
  if (area === "work") return isWeekend(date) ? [] : span(s.workStart, s.workEnd);
  return isWeekend(date) ? span(s.weekendStart, s.weekendEnd) : span(s.eveStart, s.eveEnd);
}

/** Events and timed open tasks on a day, whatever their area: one person, one calendar. */
export function busySpans(state: Pick<State, "tasks" | "events">, date: string, ignore?: Set<string>): Span[] {
  const spans: Span[] = [];
  for (const e of state.events) if (e.date === date) spans.push([e.start, e.start + e.durationMin]);
  for (const t of state.tasks)
    if (t.planDate === date && t.planStart != null && t.status !== "done" && !ignore?.has(t.id))
      spans.push([t.planStart, t.planStart + t.durationMin]);
  return spans;
}

/** First start time where `dur` minutes fit inside a window without touching a busy span. */
export function firstFit(windows: Span[], busy: Span[], dur: number, notBefore = 0, buffer = 0): number | null {
  for (const [w0, w1] of windows) {
    let at = roundUp(Math.max(w0, notBefore));
    while (at + dur <= w1) {
      const clash = busy.find(([b0, b1]) => at < b1 + buffer && at + dur > b0 - buffer);
      if (!clash) return at;
      at = roundUp(clash[1] + buffer);
    }
  }
  return null;
}

/**
 * Order tasks are offered slots in: anything due today, tomorrow or already
 * overdue goes first (earliest due first); the rest go by priority, then due
 * date, then age.
 */
export function planOrder(tasks: Task[], todayYmd: string): Task[] {
  const soon = addDays(todayYmd, 1);
  const urgent = (t: Task) => (t.due && t.due <= soon ? 0 : 1);
  const due = (t: Task) => t.due ?? "9999-99-99";
  return [...tasks].sort(
    (a, b) =>
      urgent(a) - urgent(b) ||
      (urgent(a) === 0 ? due(a).localeCompare(due(b)) || RANK[a.priority] - RANK[b.priority] : RANK[a.priority] - RANK[b.priority] || due(a).localeCompare(due(b))) ||
      a.createdAt - b.createdAt,
  );
}

export interface PlanOptions {
  today: string;
  nowMin: number;
  area: AreaFilter;
  /** Also move tasks the planner placed earlier. Tasks you placed by hand never move. */
  replan: boolean;
  horizonDays?: number;
}

/** Which open tasks the planner will try to place. */
export function planCandidates(state: State, o: PlanOptions): Task[] {
  return state.tasks.filter((t) => {
    if (t.status === "done" || (o.area !== "all" && t.area !== o.area)) return false;
    if (t.planDate == null) return true;
    if (t.plannedBy === "manual") return false;
    const missed = t.planDate < o.today || (t.planDate === o.today && t.planStart != null && t.planStart + t.durationMin <= o.nowMin);
    return o.replan || missed || t.planStart == null;
  });
}

export function autoPlan(state: State, o: PlanOptions): Plan {
  const candidates = planOrder(planCandidates(state, o), o.today);
  const ignore = new Set(candidates.map((t) => t.id));
  const added = new Map<string, Span[]>();
  const plan: Plan = { placements: [], unplaced: [] };

  for (const t of candidates) {
    let placed = false;
    for (let i = 0; i < (o.horizonDays ?? 14) && !placed; i++) {
      const date = addDays(o.today, i);
      const busy = [...busySpans(state, date, ignore), ...(added.get(date) ?? [])];
      const at = firstFit(dayWindows(date, t.area, state.settings), busy, t.durationMin, i === 0 ? o.nowMin : 0, state.settings.bufferMin);
      if (at == null) continue;
      added.set(date, [...(added.get(date) ?? []), [at, at + t.durationMin]]);
      plan.placements.push({ taskId: t.id, date, start: at, late: !!t.due && date > t.due });
      placed = true;
    }
    if (!placed) plan.unplaced.push(t.id);
  }
  return plan;
}

/** Planned minutes against available minutes for a day. */
export function dayLoad(state: State, date: string, area: AreaFilter) {
  const areas: Area[] = area === "all" ? ["work", "personal"] : [area];
  const capacity = areas.flatMap((a) => dayWindows(date, a, state.settings)).reduce((n, [a, b]) => n + b - a, 0);
  const inArea = (a: Area) => area === "all" || a === area;
  const planned =
    state.events.filter((e) => e.date === date && inArea(e.area)).reduce((n, e) => n + e.durationMin, 0) +
    state.tasks.filter((t) => t.planDate === date && t.status !== "done" && inArea(t.area)).reduce((n, t) => n + t.durationMin, 0);
  return { capacity, planned };
}
