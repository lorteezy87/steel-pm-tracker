import { describe, expect, it } from "vitest";
import { parseCapture } from "./capture";
import { autoPlan, dayWindows, firstFit, planOrder } from "./planner";
import type { CalEvent, Settings, State, Task } from "./types";

const settings: Settings = { workStart: 480, workEnd: 1020, eveStart: 1080, eveEnd: 1260, weekendStart: 540, weekendEnd: 1080, focusMin: 25, bufferMin: 0 };
const MON = "2026-12-07"; // a Monday
let n = 0;
const task = (p: Partial<Task>): Task => ({ id: `t${++n}`, title: "t", notes: "", area: "work", priority: "medium", status: "todo", due: null, durationMin: 60, planDate: null, planStart: null, plannedBy: null, focusedMin: 0, createdAt: n, completedAt: null, ...p });
const event = (p: Partial<CalEvent>): CalEvent => ({ id: `e${++n}`, title: "e", area: "work", date: MON, start: 480, durationMin: 60, ...p });
const state = (tasks: Task[], events: CalEvent[] = []): State => ({ version: 1, tasks, events, notes: [], settings, timer: null, areaFilter: "all" });
const opts = { today: MON, nowMin: 0, area: "all" as const, replan: false };

describe("firstFit", () => {
  it("skips busy spans and respects the window end", () => {
    expect(firstFit([[480, 600]], [[480, 540]], 60)).toBe(540);
    expect(firstFit([[480, 600]], [[480, 550]], 60)).toBeNull();
  });
  it("starts on a quarter hour, no earlier than now", () => {
    expect(firstFit([[480, 1020]], [], 30, 607)).toBe(615);
  });
  it("keeps the buffer clear on both sides", () => {
    expect(firstFit([[480, 1020]], [[540, 600]], 60, 0, 15)).toBe(615);
  });
});

describe("dayWindows", () => {
  it("keeps work on weekdays and personal in evenings and weekends", () => {
    expect(dayWindows(MON, "work", settings)).toEqual([[480, 1020]]);
    expect(dayWindows("2026-12-12", "work", settings)).toEqual([]);
    expect(dayWindows(MON, "personal", settings)).toEqual([[1080, 1260]]);
    expect(dayWindows("2026-12-12", "personal", settings)).toEqual([[540, 1080]]);
  });
});

describe("planOrder", () => {
  it("puts due-soon first, then priority", () => {
    const low = task({ priority: "low", due: MON });
    const high = task({ priority: "high" });
    const med = task({ priority: "medium", due: "2026-12-20" });
    expect(planOrder([med, high, low], MON).map((t) => t.id)).toEqual([low.id, high.id, med.id]);
  });
});

describe("autoPlan", () => {
  it("fills open slots around events without overlap", () => {
    const a = task({ priority: "high", durationMin: 90 });
    const b = task({ durationMin: 60 });
    const plan = autoPlan(state([a, b], [event({ start: 480, durationMin: 60 })]), opts);
    expect(plan.placements).toEqual([
      { taskId: a.id, date: MON, start: 540, late: false },
      { taskId: b.id, date: MON, start: 630, late: false },
    ]);
  });
  it("rolls to the next day and flags a missed due date", () => {
    const big = task({ durationMin: 480, due: MON });
    const next = task({ durationMin: 120, due: MON, priority: "low" });
    const plan = autoPlan(state([big, next]), opts);
    expect(plan.placements[1]).toEqual({ taskId: next.id, date: "2026-12-08", start: 480, late: true });
  });
  it("leaves hand-placed tasks alone and plans around them", () => {
    const fixed = task({ planDate: MON, planStart: 480, plannedBy: "manual" });
    const free = task({});
    const plan = autoPlan(state([fixed, free]), { ...opts, replan: true });
    expect(plan.placements).toEqual([{ taskId: free.id, date: MON, start: 540, late: false }]);
  });
  it("reports tasks that fit nowhere", () => {
    const huge = task({ durationMin: 600 });
    expect(autoPlan(state([huge]), opts).unplaced).toEqual([huge.id]);
  });
  it("puts personal tasks in the evening", () => {
    const p = task({ area: "personal", durationMin: 30 });
    expect(autoPlan(state([p]), opts).placements[0].start).toBe(1080);
  });
});

describe("parseCapture", () => {
  it("reads shorthand and keeps the rest as the title", () => {
    expect(parseCapture("Call the bank tomorrow 1.5h !high #personal", MON, 1)).toEqual({ title: "Call the bank", due: "2026-12-08", durationMin: 90, priority: "high", area: "personal" });
  });
  it("treats a weekday name as the next such day", () => {
    expect(parseCapture("Report fri", MON, 1).due).toBe("2026-12-11");
    expect(parseCapture("Report monday", MON, 1).due).toBe("2026-12-14");
  });
});
