# Bodark Farm: Claude context

## Source of truth

`origin/main` is the deployed version. Run `git fetch origin && git log --oneline origin/main -10` before changing anything, and work on a branch off it.

## Design

The UI follows the Figma file "Bodark Farm App" (seed packet direction: white page, crimped packet tops with a single ink outline, serif italic sentence-case labels, hedge-apple mark, cobalt only for buttons and links, chartreuse as a spot color). Tokens are CSS variables at the top of `src/styles.css`. Brand rules: no em dashes, plain language, sentence case, square corners, hairlines.

## Structure

React + Vite + TypeScript PWA with a small hash router (`src/lib/useHashRoute.ts`). No router library.

| Tab | Route | Notes |
|---|---|---|
| Dashboard | `#/dashboard` | Frost card with season ruler, soil temp and pH, this weekend's tasks (swipe for Done or Delete) |
| Reminders | `#/reminders` | Ad hoc to-dos; Start moves one to this weekend |
| Calendar | `#/calendar` | Scheduled tasks by weekend; `#/calendar/yearly` lists yearly tasks, `#/calendar/yearly/new` and `/:id` edit one |
| Plants | `#/plants` | Plant list; detail, add, and edit open as slide-up panels |
| Notes | `#/notes` | Plain notepad with edit, save, cancel |

## Scheduling model

- Plant timing is stored as days from average last frost (`src/lib/plants.ts`); the UI edits it in weeks.
- Yearly tasks (`src/lib/tasks.ts`) are weeks before or after the average last or first frost, with an optional follow-up (name plus weeks later). Follow-ups are measured from when the task is marked done, or from its scheduled date if it has not been done.
- Tasks land on the nearest Friday and show for the whole weekend. A task up to two weeks late rolls into this weekend; older ones drop off.
- Frost dates live in `src/lib/dates.ts`.

## localStorage keys

| Key | Purpose |
|---|---|
| `bodark.todos.v1` | Manual weekend tasks |
| `bodark.reminders.v1` | Reminders |
| `bodark.plant-types.v1` | Plant library (seed version in `bodark.plant-seed-version.v1`) |
| `bodark.yearly-tasks.v1` | Yearly tasks (converted from `bodark.calendar-tasks.v1` on first run) |
| `bodark.completed-calendar-tasks.v1` | Done items, key `${year}:${itemId}`, value is the ISO time done |
| `bodark.skipped-calendar-tasks.v1` | Items deleted for the year |
| `bodark.soil-temp.v1`, `bodark.soil-ph.v1` | Latest soil readings |
| `bodark.notes.v1`, `bodark.notes-edited.v1` | Notes text and last edited time |

## Deploying

Push to `main`; `.github/workflows/deploy.yml` builds and publishes to GitHub Pages at `/bodark/`.
