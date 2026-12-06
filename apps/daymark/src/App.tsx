import { EventDialog, PlanDialog, TaskDetail } from "./components/dialogs";
import { Icon } from "./components/Icon";
import { NAV, Sidebar } from "./components/Sidebar";
import { hasSample, removeSample, undo, useStore } from "./lib/store";
import { dismissToast, go, setUi, toast, useUi } from "./lib/ui";
import { Board } from "./views/Board";
import { Calendar } from "./views/Calendar";
import { MyDay } from "./views/MyDay";
import { Notes } from "./views/Notes";
import { Planner } from "./views/Planner";
import { Settings } from "./views/Settings";
import { Tasks } from "./views/Tasks";

const VIEW = { "my-day": MyDay, tasks: Tasks, planner: Planner, calendar: Calendar, board: Board, notes: Notes, settings: Settings };

export function App() {
  const s = useStore();
  const ui = useUi();
  const Current = VIEW[ui.view];
  return (
    <div className="app">
      <Sidebar />
      <div className="main">
        <header className="topbar">
          <button className="icon-btn" onClick={() => setUi({ navOpen: true })} aria-label="Open menu"><Icon name="menu" /></button>
          <b>{NAV.find(([v]) => v === ui.view)?.[1]}</b>
        </header>
        {hasSample(s) && ui.view !== "settings" && (
          <div className="sample-strip" role="note">
            <span><b>Sample data.</b> These example entries are here to show the app, they are not yours.</span>
            <button className="link" onClick={() => (removeSample(), toast("Sample data removed", true))}>Remove sample data</button>
            <button className="link" onClick={() => go("settings")}>Options</button>
          </div>
        )}
        <main key={ui.view} className="view">
          <Current />
        </main>
      </div>
      {ui.taskId && <TaskDetail key={ui.taskId} />}
      {ui.event && <EventDialog key={ui.event.id ?? "new"} />}
      {ui.planOpen && <PlanDialog />}
      <div className="toasts" role="status" aria-live="polite">
        {ui.toasts.map((t) => (
          <div key={t.id} className="toast">
            <span>{t.text}</span>
            {t.undo && <button onClick={() => (undo(), dismissToast(t.id))}>Undo</button>}
          </div>
        ))}
      </div>
    </div>
  );
}
