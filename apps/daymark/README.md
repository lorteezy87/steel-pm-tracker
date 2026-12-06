# Daymark

A day-planning web app: tasks, calendar and notes on one schedule. It is a
standalone app in this repository. It shares no code, database or deploy
configuration with the tracker at the repository root or with `apps/planner`.

## Run it

```sh
cd apps/daymark
npm install
npm run dev        # http://localhost:8090
npm test           # planning rules and capture shorthand
npm run build      # typecheck, then static build into dist/
```

The build is a static site with relative asset paths, so `dist/` can be served
from any host or sub-path. Nothing in this repository deploys it yet.

## What it does

| View | Purpose |
| --- | --- |
| My Day | Today's tasks beside today's schedule, with planned time against available hours |
| Tasks | Every task, grouped by due date, with search |
| Planner | Seven days of capacity; drag unscheduled tasks onto a day |
| Calendar | Day, week and month. Select an empty time to add an event; drag a task to move it |
| Board | To do, In progress, Done |
| Notes | Plain-text notepads that save as you type |
| Settings and data | Planning hours, focus length, backup export and import, sample data |

Also: a work / personal filter across every view, quick capture with shorthand
(`Call the bank tomorrow 30m !high #personal`), a task panel with priority, due
date, length and schedule, and a focus timer that logs minutes to the task.

## Data

Everything is kept in the browser's `localStorage` under `daymark:v1`. There is
no account, no server, no calendar sync and no AI service. **Settings and data**
exports a JSON backup and imports one (import replaces what is there).

The first run loads a small sample dataset. Each sample record carries
`sample: true`; the app labels it and can remove it in one step.

## Auto-plan is rule-based

`src/lib/planner.ts` is plain arithmetic, covered by `planner.test.ts`:

1. Take open tasks with no time, tasks whose auto-planned slot has passed, and
   (optionally) everything auto-plan placed before. Tasks placed by hand never move.
2. Order them: due today, tomorrow or overdue first (earliest due first), then
   by priority, then due date, then age.
3. Give each the first slot long enough inside the planning hours for its area
   (work: weekday work hours; personal: weekday evenings and weekends), around
   events and already-scheduled tasks, looking 14 days ahead. Tasks are not split.
4. Show the result for approval before anything changes. Placements after a
   due date are flagged; tasks with no room are listed.

## Layout

```
src/lib         types, dates, planner rules, capture parser, store (localStorage), screen state
src/components  sidebar and focus timer, time grid, dialogs, shared rows and controls
src/views       one file per view
src/styles.css  design tokens and all styling
```

Design tokens: background `#F7F8FA`, surface `#FFFFFF`, text `#20252E`, primary
`#315EE8`; Manrope for headings and DM Sans for body, both bundled rather than
fetched from a font service.
