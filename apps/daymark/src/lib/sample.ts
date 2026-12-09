// Sample dataset shown on first run. Every record carries `sample: true` so the
// app can label it and remove it in one step without touching real entries.
import { addDays, isWeekend, today } from "./dates";
import type { CalEvent, Note, Task } from "./types";

export function sampleData(): { tasks: Task[]; events: CalEvent[]; notes: Note[] } {
  const t0 = today();
  // Work items anchor to the next weekday; personal ones to today, so the first
  // screen has something on it even when the app is first opened on a weekend.
  let d0 = t0;
  while (isWeekend(d0)) d0 = addDays(d0, 1);
  const now = Date.now();
  let i = 0;
  const task = (p: Partial<Task> & { title: string }): Task => ({
    id: `sample-t${++i}`, notes: "", area: "work", priority: "medium", status: "todo", due: null, durationMin: 30,
    planDate: null, planStart: null, plannedBy: null, focusedMin: 0, createdAt: now - i * 60000, completedAt: null, sample: true, ...p,
  });
  const event = (p: Partial<CalEvent> & { title: string; start: number }): CalEvent => ({
    id: `sample-e${++i}`, area: "work", date: d0, durationMin: 60, sample: true, ...p,
  });

  return {
    tasks: [
      task({ title: "Reply to the architect's comments on the revised schedule", priority: "high", due: d0, durationMin: 45, planDate: d0, planStart: 600, plannedBy: "manual", status: "doing" }),
      task({ title: "Review vendor quotes and pick a supplier", priority: "high", due: addDays(d0, 1), durationMin: 60 }),
      task({ title: "Draft the weekly status report", due: addDays(d0, 2), durationMin: 45 }),
      task({ title: "Approve last month's expense reports", priority: "low", due: addDays(d0, -1), durationMin: 20 }),
      task({ title: "Update the budget forecast", due: addDays(d0, 4), durationMin: 90, notes: "Carry over the change orders approved last week." }),
      task({ title: "Prepare agenda for Thursday's coordination meeting", durationMin: 30, due: addDays(d0, 3) }),
      task({ title: "Clear inbox to zero", priority: "low", durationMin: 30 }),
      task({ title: "Send signed contract back to legal", status: "done", completedAt: now, durationMin: 15, planDate: d0 }),
      task({ title: "Book dentist appointment", area: "personal", durationMin: 15, due: addDays(d0, 2) }),
      task({ title: "Renew vehicle registration", area: "personal", priority: "high", due: addDays(d0, 5), durationMin: 30 }),
      task({ title: "Plan the weekend hike route", area: "personal", priority: "low", durationMin: 45, planDate: t0, planStart: 1170, plannedBy: "manual" }),
    ],
    events: [
      event({ title: "Team stand-up", start: 510, durationMin: 30 }),
      event({ title: "Project coordination call", start: 780, durationMin: 60 }),
      event({ title: "Gym", area: "personal", date: t0, start: 1080, durationMin: 60 }),
      event({ title: "Budget review", date: addDays(d0, 1), start: 660, durationMin: 60 }),
      event({ title: "Dinner with Sam", area: "personal", date: addDays(d0, 2), start: 1140, durationMin: 90 }),
    ],
    notes: [
      { id: "sample-n1", title: "Coordination meeting notes", area: "work", updatedAt: now, sample: true, body: "Open items\n- Confirm delivery sequence with the supplier\n- Schedule float is down to four days\n- Next review: Thursday" },
      { id: "sample-n2", title: "Weekend list", area: "personal", updatedAt: now - 3600000, sample: true, body: "Trail map\nWater filter\nCall about the campsite" },
    ],
  };
}
