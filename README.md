# Bodark Farm

A mobile-first PWA for weekend garden care at Bodark Farm (Georgetown, OH, zone 6b). Built with React, Vite, and TypeScript. All data stays in the browser's localStorage.

## What it does

- **Dashboard**: days until the next average frost with a growing-season ruler, soil temperature and pH, and this weekend's tasks. Swipe a task left for Done or Delete.
- **Reminders**: quick ad hoc to-dos. Start moves one onto this weekend.
- **Calendar**: every scheduled task by weekend, plus yearly tasks that repeat relative to frost dates, with optional follow-ups.
- **Plants**: a seed-packet view for each plant (opens as a slide-up panel). Planting dates come from the plant's timing and the average last frost.
- **Notes**: a plain notepad.

## Frost dates

Set in `src/lib/dates.ts`: average last frost Apr 25, average first frost Oct 26. Plant timing and yearly tasks are stored as offsets from these dates, so changing them moves every date.

## Run locally

```bash
npm install
npm run dev
```

## Build and deploy

```bash
npm run build
npm run preview
```

Pushing to `main` deploys to GitHub Pages through `.github/workflows/deploy.yml`. In the repository settings, set **Pages > Source** to **GitHub Actions**. The app is served from `/bodark/`; if the repo is renamed, update `base` in `vite.config.ts`.

## Data and storage keys

Keys from the earlier version are unchanged (`bodark.todos.v1`, `bodark.reminders.v1`, `bodark.plant-types.v1`, `bodark.completed-calendar-tasks.v1`, soil and notes keys). New: `bodark.yearly-tasks.v1` (converted once from the old `bodark.calendar-tasks.v1`, which is left in place) and `bodark.skipped-calendar-tasks.v1`.

## Structure

```
src/
  lib/          dates, plants, tasks (scheduling), storage, app data hook
  components/   packet, header, tab bar, swipe row, slide-up sheet, frost card
  screens/      Dashboard, Reminders, Calendar, YearlyTasks, Plants, Notes
  styles.css    design tokens and styles
```
