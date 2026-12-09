export type Area = "work" | "personal";
export type AreaFilter = "all" | Area;
export type Priority = "high" | "medium" | "low";
export type Status = "todo" | "doing" | "done";

export interface Task {
  id: string;
  title: string;
  notes: string;
  area: Area;
  priority: Priority;
  status: Status;
  /** Due date, YYYY-MM-DD. */
  due: string | null;
  durationMin: number;
  /** Day the task is planned for, YYYY-MM-DD. */
  planDate: string | null;
  /** Minutes after midnight. Null means "some time that day". */
  planStart: number | null;
  /** Who placed it: the rule-based planner, or the person. */
  plannedBy: "auto" | "manual" | null;
  focusedMin: number;
  createdAt: number;
  completedAt: number | null;
  sample?: boolean;
}

export interface CalEvent {
  id: string;
  title: string;
  area: Area;
  date: string;
  start: number;
  durationMin: number;
  sample?: boolean;
}

export interface Note {
  id: string;
  title: string;
  body: string;
  area: Area;
  updatedAt: number;
  sample?: boolean;
}

/** All times are minutes after midnight. */
export interface Settings {
  workStart: number;
  workEnd: number;
  eveStart: number;
  eveEnd: number;
  weekendStart: number;
  weekendEnd: number;
  focusMin: number;
  bufferMin: number;
}

export interface Timer {
  taskId: string | null;
  startedAt: number;
  endsAt: number;
}

export interface State {
  version: 1;
  tasks: Task[];
  events: CalEvent[];
  notes: Note[];
  settings: Settings;
  timer: Timer | null;
  areaFilter: AreaFilter;
}
