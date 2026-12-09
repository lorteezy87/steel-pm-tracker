// Quick-capture shorthand. Plain pattern matching, so it is predictable:
//   "Call the bank tomorrow 30m !high #personal"
import { addDays } from "./dates";
import type { Area, Priority } from "./types";

export interface Captured {
  title: string;
  area?: Area;
  priority?: Priority;
  durationMin?: number;
  due?: string;
}

const DAYS = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"];

export function parseCapture(input: string, todayYmd: string, todayDow: number): Captured {
  const out: Captured = { title: "" };
  const kept: string[] = [];
  for (const word of input.trim().split(/\s+/)) {
    const w = word.toLowerCase();
    let m: RegExpMatchArray | null;
    if (w === "#work" || w === "#personal") out.area = w.slice(1) as Area;
    else if ((m = w.match(/^!(high|medium|med|low)$/))) out.priority = m[1] === "med" ? "medium" : (m[1] as Priority);
    else if ((m = w.match(/^(\d+(?:\.\d+)?)(m|min|h|hr)$/))) out.durationMin = Math.max(5, Math.round(+m[1] * (m[2][0] === "h" ? 60 : 1)));
    else if (w === "today") out.due = todayYmd;
    else if (w === "tomorrow") out.due = addDays(todayYmd, 1);
    else if (DAYS.includes(w.slice(0, 3)) && /^(sun|mon|tues?|wed(nes)?|thu(rs)?|fri|sat(ur)?)(day)?$/.test(w))
      out.due = addDays(todayYmd, (DAYS.indexOf(w.slice(0, 3)) - todayDow + 7) % 7 || 7);
    else kept.push(word);
  }
  out.title = kept.join(" ");
  return out;
}
