// Screen state that is not worth keeping between visits: which view is open,
// which task is selected, open dialogs and toasts.
import { useSyncExternalStore } from "react";
import { today } from "./dates";

export const VIEWS = ["my-day", "tasks", "planner", "calendar", "board", "notes", "settings"] as const;
export type View = (typeof VIEWS)[number];
export interface Toast {
  id: number;
  text: string;
  undo?: boolean;
}
export interface EventDraft {
  id?: string;
  date: string;
  start: number;
}
interface Ui {
  view: View;
  taskId: string | null;
  event: EventDraft | null;
  planOpen: boolean;
  navOpen: boolean;
  calMode: "day" | "week" | "month";
  calDate: string;
  toasts: Toast[];
}

const fromHash = (): View => {
  const v = location.hash.replace(/^#\/?/, "") as View;
  return VIEWS.includes(v) ? v : "my-day";
};

let ui: Ui = { view: fromHash(), taskId: null, event: null, planOpen: false, navOpen: false, calMode: window.innerWidth < 760 ? "day" : "week", calDate: today(), toasts: [] };
const listeners = new Set<() => void>();
export const setUi = (patch: Partial<Ui>) => {
  ui = { ...ui, ...patch };
  listeners.forEach((l) => l());
};
export const useUi = () => useSyncExternalStore((l) => (listeners.add(l), () => listeners.delete(l)), () => ui);

window.addEventListener("hashchange", () => setUi({ view: fromHash(), navOpen: false }));
export const go = (view: View) => {
  location.hash = `/${view}`;
};
export const openTask = (taskId: string | null) => setUi({ taskId });
export const openEvent = (event: EventDraft | null) => setUi({ event });

let seq = 0;
export function toast(text: string, undo = false) {
  const id = ++seq;
  setUi({ toasts: [...ui.toasts, { id, text, undo }] });
  setTimeout(() => dismissToast(id), undo ? 7000 : 3500);
}
export const dismissToast = (id: number) => setUi({ toasts: ui.toasts.filter((t) => t.id !== id) });
