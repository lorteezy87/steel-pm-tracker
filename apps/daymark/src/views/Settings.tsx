import { useRef } from "react";
import { Icon } from "../components/Icon";
import { fromHm, toHm } from "../lib/dates";
import { eraseAll, exportJson, hasSample, importState, keepSample, removeSample, setSettings, useStore } from "../lib/store";
import type { Settings as S } from "../lib/types";
import { toast } from "../lib/ui";

function Hours({ label, a, b }: { label: string; a: keyof S; b: keyof S }) {
  const { settings } = useStore();
  const bad = settings[b] <= settings[a];
  return (
    <div className="hours">
      <span>{label}</span>
      <input type="time" step={900} value={toHm(settings[a])} onChange={(e) => e.target.value && setSettings({ [a]: fromHm(e.target.value) })} aria-label={`${label}, from`} />
      <span>to</span>
      <input type="time" step={900} value={toHm(settings[b])} onChange={(e) => e.target.value && setSettings({ [b]: fromHm(e.target.value) })} aria-label={`${label}, until`} aria-invalid={bad} />
      {bad && <p className="hint is-danger">The end time is before the start, so nothing can be planned here. Set a later end time.</p>}
    </div>
  );
}

export function Settings() {
  const s = useStore();
  const file = useRef<HTMLInputElement>(null);

  const download = () => {
    const url = URL.createObjectURL(new Blob([exportJson()], { type: "application/json" }));
    const a = Object.assign(document.createElement("a"), { href: url, download: `daymark-backup-${new Date().toISOString().slice(0, 10)}.json` });
    a.click();
    URL.revokeObjectURL(url);
    toast("Backup downloaded");
  };
  const restore = async (f?: File) => {
    if (!f) return;
    try {
      const data = JSON.parse(await f.text());
      if (!confirm("Importing replaces everything currently in Daymark with the contents of this file. Continue?")) return;
      importState(data);
      toast("Backup imported", true);
    } catch (e) {
      toast(e instanceof SyntaxError ? "That file could not be read. Choose a .json backup exported from Daymark." : (e as Error).message);
    } finally {
      if (file.current) file.current.value = "";
    }
  };

  return (
    <div className="page">
      <header className="view-head">
        <div>
          <h1>Settings and data</h1>
          <p className="sub">Everything is stored in this browser. There is no account and nothing is uploaded.</p>
        </div>
      </header>
      <div className="page-scroll narrow">
        {hasSample(s) && (
          <section className="panel panel-notice">
            <h2>Sample data is loaded</h2>
            <p>Daymark started with example tasks, events and notes so the views are not empty. They are not yours. Remove them when you are ready, or keep them as ordinary entries.</p>
            <div className="btn-row">
              <button className="btn btn-primary" onClick={() => (removeSample(), toast("Sample data removed", true))}>Remove sample data</button>
              <button className="btn" onClick={() => (keepSample(), toast("Sample entries kept as your own"))}>Keep as my own</button>
            </div>
          </section>
        )}
        <section className="panel">
          <h2>Planning hours</h2>
          <p>Auto-plan and the capacity bars only use these hours. Work tasks go in work hours; personal tasks go in evenings and weekends.</p>
          <Hours label="Work, weekdays" a="workStart" b="workEnd" />
          <Hours label="Personal, weekday evenings" a="eveStart" b="eveEnd" />
          <Hours label="Personal, weekends" a="weekendStart" b="weekendEnd" />
          <div className="hours">
            <span>Gap between scheduled items</span>
            <select value={s.settings.bufferMin} onChange={(e) => setSettings({ bufferMin: +e.target.value })} aria-label="Gap between scheduled items">
              {[0, 5, 10, 15].map((m) => <option key={m} value={m}>{m ? `${m} minutes` : "None"}</option>)}
            </select>
          </div>
        </section>
        <section className="panel">
          <h2>Focus timer</h2>
          <div className="hours">
            <span>Session length</span>
            <select value={s.settings.focusMin} onChange={(e) => setSettings({ focusMin: +e.target.value })} aria-label="Focus session length">
              {[15, 25, 30, 45, 50, 60, 90].map((m) => <option key={m} value={m}>{m} minutes</option>)}
            </select>
          </div>
        </section>
        <section className="panel">
          <h2>How planning works</h2>
          <p>
            Auto-plan is a fixed set of rules, not an AI service. It orders open tasks (due today or tomorrow first, then by priority, then by due date) and gives each the first open slot in your
            planning hours that is long enough, around events and tasks you placed yourself. The same tasks always produce the same plan. Daymark does not connect to any AI service or outside calendar.
          </p>
        </section>
        <section className="panel">
          <h2>Back up and move your data</h2>
          <p>Export a file to keep a backup or move to another browser. Import replaces what is here with the file's contents.</p>
          <div className="btn-row">
            <button className="btn" onClick={download}><Icon name="download" size={16} />Export backup</button>
            <button className="btn" onClick={() => file.current?.click()}><Icon name="upload" size={16} />Import backup</button>
            <input ref={file} type="file" accept="application/json,.json" hidden onChange={(e) => restore(e.target.files?.[0])} />
          </div>
          <p className="hint">{s.tasks.length} tasks, {s.events.length} events, {s.notes.length} notes.</p>
        </section>
        <section className="panel">
          <h2>Erase everything</h2>
          <p>Deletes all tasks, events and notes from this browser and resets settings. Export a backup first if you might want them back.</p>
          <button className="btn btn-danger" onClick={() => confirm("Erase all Daymark data in this browser?") && (eraseAll(), toast("All data erased", true))}><Icon name="trash" size={16} />Erase all data</button>
        </section>
      </div>
    </div>
  );
}
