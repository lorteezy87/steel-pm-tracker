// App state lives in memory and is mirrored to localStorage on every change.
// Nothing leaves the browser.
import { useSyncExternalStore } from "react";
import { today } from "./dates";
import type { Plan } from "./planner";
import { sampleData } from "./sample";
import type { CalEvent, Note, Settings, State, Task } from "./types";

const KEY = "daymark:v1";

export const DEFAULT_SETTINGS: Settings = {
  workStart: 8 * 60, workEnd: 17 * 60, eveStart: 18 * 60, eveEnd: 21 * 60, weekendStart: 9 * 60, weekendEnd: 18 * 60, focusMin: 25, bufferMin: 0,
};

const empty = (): State => ({ version: 1, tasks: [], events: [], notes: [], settings: { ...DEFAULT_SETTINGS }, timer: null, areaFilter: "all" });

/** Accepts a parsed backup and returns a clean State, or throws with a reason a person can act on. */
export function coerceState(raw: unknown): State {
  const r = raw as Partial<State> | null;
  if (!r || typeof r !== "object" || r.version !== 1 || !Array.isArray(r.tasks) || !Array.isArray(r.events) || !Array.isArray(r.notes))
    throw new Error("This file is not a Daymark backup.");
  const base = empty();
  return {
    ...base,
    tasks: r.tasks.filter((t) => t && typeof t.id === "string" && typeof t.title === "string"),
    events: r.events.filter((e) => e && typeof e.id === "string" && typeof e.date === "string"),
    notes: r.notes.filter((n) => n && typeof n.id === "string"),
    settings: { ...base.settings, ...(r.settings ?? {}) },
    areaFilter: r.areaFilter === "work" || r.areaFilter === "personal" ? r.areaFilter : "all",
  };
}

function load(): State {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return { ...coerceState(JSON.parse(raw)), timer: JSON.parse(raw).timer ?? null };
  } catch {
    /* fall through to a fresh start */
  }
  return { ...empty(), ...sampleData() };
}

let state = load();
let previous: State | null = null;
const listeners = new Set<() => void>();

function commit(next: State, undoable = false) {
  if (undoable) previous = state;
  state = next;
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    /* storage full or blocked: keep working in memory */
  }
  listeners.forEach((l) => l());
}

export const getState = () => state;
export const useStore = () => useSyncExternalStore((l) => (listeners.add(l), () => listeners.delete(l)), getState);
export const undo = () => {
  if (previous) commit(previous);
  previous = null;
};

const uid = () => crypto.randomUUID();

export function addTask(p: Partial<Task> & { title: string }): Task {
  const t: Task = {
    id: uid(), notes: "", area: state.areaFilter === "personal" ? "personal" : "work", priority: "medium", status: "todo", due: null, durationMin: 30,
    planDate: null, planStart: null, plannedBy: null, focusedMin: 0, createdAt: Date.now(), completedAt: null, ...p,
  };
  commit({ ...state, tasks: [t, ...state.tasks] });
  return t;
}
export function updateTask(id: string, patch: Partial<Task>) {
  commit({
    ...state,
    tasks: state.tasks.map((t) => {
      if (t.id !== id) return t;
      const next = { ...t, ...patch };
      if (patch.status && patch.status !== t.status) next.completedAt = patch.status === "done" ? Date.now() : null;
      return next;
    }),
  });
}
export const toggleDone = (t: Task) => updateTask(t.id, { status: t.status === "done" ? "todo" : "done" });
export const scheduleTask = (id: string, planDate: string | null, planStart: number | null) =>
  updateTask(id, { planDate, planStart, plannedBy: planDate ? "manual" : null });
export const deleteTask = (id: string) =>
  commit({ ...state, tasks: state.tasks.filter((t) => t.id !== id), timer: state.timer?.taskId === id ? null : state.timer }, true);

export function saveEvent(e: Omit<CalEvent, "id"> & { id?: string }) {
  const full = { ...e, id: e.id ?? uid() } as CalEvent;
  commit({ ...state, events: e.id ? state.events.map((x) => (x.id === e.id ? full : x)) : [...state.events, full] });
}
export const deleteEvent = (id: string) => commit({ ...state, events: state.events.filter((e) => e.id !== id) }, true);

export function addNote(): Note {
  const n: Note = { id: uid(), title: "", body: "", area: state.areaFilter === "personal" ? "personal" : "work", updatedAt: Date.now() };
  commit({ ...state, notes: [n, ...state.notes] });
  return n;
}
export const updateNote = (id: string, patch: Partial<Note>) =>
  commit({ ...state, notes: state.notes.map((n) => (n.id === id ? { ...n, ...patch, updatedAt: Date.now() } : n)) });
export const deleteNote = (id: string) => commit({ ...state, notes: state.notes.filter((n) => n.id !== id) }, true);

export const setSettings = (patch: Partial<Settings>) => commit({ ...state, settings: { ...state.settings, ...patch } });
export const setAreaFilter = (areaFilter: State["areaFilter"]) => commit({ ...state, areaFilter });

export function applyPlan(plan: Plan) {
  const at = new Map(plan.placements.map((p) => [p.taskId, p]));
  commit({ ...state, tasks: state.tasks.map((t) => (at.has(t.id) ? { ...t, planDate: at.get(t.id)!.date, planStart: at.get(t.id)!.start, plannedBy: "auto" as const } : t)) }, true);
}

export function startTimer(taskId: string | null) {
  stopTimer();
  const now = Date.now();
  commit({ ...state, timer: { taskId, startedAt: now, endsAt: now + state.settings.focusMin * 60000 } });
  if (taskId && getState().tasks.find((t) => t.id === taskId)?.status === "todo") updateTask(taskId, { status: "doing" });
}
/** Ends the session and logs the minutes worked against its task. Returns minutes logged. */
export function stopTimer(): number {
  const tm = state.timer;
  if (!tm) return 0;
  const mins = Math.max(0, Math.round((Math.min(Date.now(), tm.endsAt) - tm.startedAt) / 60000));
  commit({ ...state, timer: null, tasks: state.tasks.map((t) => (t.id === tm.taskId ? { ...t, focusedMin: t.focusedMin + mins } : t)) });
  return mins;
}

export const hasSample = (s: State) => [...s.tasks, ...s.events, ...s.notes].some((x) => x.sample);
export const removeSample = () =>
  commit({ ...state, tasks: state.tasks.filter((x) => !x.sample), events: state.events.filter((x) => !x.sample), notes: state.notes.filter((x) => !x.sample) }, true);
export const keepSample = () => {
  const strip = <T extends { sample?: boolean }>(xs: T[]) => xs.map(({ sample: _s, ...x }) => x as T);
  commit({ ...state, tasks: strip(state.tasks), events: strip(state.events), notes: strip(state.notes) });
};
export const eraseAll = () => commit(empty(), true);
export const importState = (raw: unknown) => commit(coerceState(raw), true);
export function exportJson() {
  const { timer: _t, ...data } = state;
  return JSON.stringify({ app: "daymark", exportedAt: new Date().toISOString(), ...data }, null, 2);
}

/** Shared selectors. */
export const inArea = (s: State, x: { area: string }) => s.areaFilter === "all" || x.area === s.areaFilter;
export const isOverdue = (t: Task) => t.status !== "done" && !!t.due && t.due < today();
