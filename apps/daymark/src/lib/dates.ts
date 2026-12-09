const pad = (n: number) => String(n).padStart(2, "0");

export const ymd = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const parseYmd = (s: string) => {
  const [y, m, d] = s.split("-").map(Number);
  return new Date(y, m - 1, d);
};
export const today = () => ymd(new Date());
export const nowMin = (d = new Date()) => d.getHours() * 60 + d.getMinutes();
export const addDays = (s: string, n: number) => {
  const d = parseYmd(s);
  d.setDate(d.getDate() + n);
  return ymd(d);
};
export const addMonths = (s: string, n: number) => {
  const d = parseYmd(s);
  d.setDate(1);
  d.setMonth(d.getMonth() + n);
  return ymd(d);
};
export const weekday = (s: string) => parseYmd(s).getDay();
export const isWeekend = (s: string) => [0, 6].includes(weekday(s));
/** Weeks start on Sunday. */
export const startOfWeek = (s: string) => addDays(s, -weekday(s));
export const weekOf = (s: string) => Array.from({ length: 7 }, (_, i) => addDays(startOfWeek(s), i));
/** Six full weeks covering the month that contains `s`. */
export const monthGrid = (s: string) => {
  const first = s.slice(0, 8) + "01";
  const start = startOfWeek(first);
  return Array.from({ length: 42 }, (_, i) => addDays(start, i));
};

export const toHm = (min: number) => `${pad(Math.floor(min / 60))}:${pad(min % 60)}`;
export const fromHm = (hm: string) => {
  const [h, m] = hm.split(":").map(Number);
  return h * 60 + (m || 0);
};
export const fmtTime = (min: number) => {
  const h = Math.floor(min / 60) % 24;
  const m = min % 60;
  return `${h % 12 || 12}${m ? ":" + pad(m) : ""} ${h < 12 ? "AM" : "PM"}`;
};
export const fmtDur = (min: number) => {
  const h = Math.floor(min / 60);
  const m = Math.round(min % 60);
  return h && m ? `${h}h ${m}m` : h ? `${h}h` : `${m}m`;
};
export const fmtDate = (s: string, opts: Intl.DateTimeFormatOptions = { weekday: "short", month: "short", day: "numeric" }) =>
  parseYmd(s).toLocaleDateString("en-US", opts);
export const relDay = (s: string) => {
  const t = today();
  if (s === t) return "Today";
  if (s === addDays(t, 1)) return "Tomorrow";
  if (s === addDays(t, -1)) return "Yesterday";
  return fmtDate(s);
};
