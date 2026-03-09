# Bodark App — Claude Context

## Source of Truth

**`origin/main` is always the authoritative version of the app.**

Before making any changes, always run:
```
git fetch origin
git log --oneline origin/main -10
```
The local branch in a worktree may be many commits behind `origin/main`. Never assume the worktree's base reflects what is deployed or what the user sees.

## Deploying Changes

Always apply changes on top of `origin/main`:
1. Fetch and inspect `origin/main` first
2. Apply edits directly to the main branch working tree (`/Users/alittle116/Documents/Bodark App/src/`)
3. Build to verify: `npm run build`
4. Commit and push: `git push origin main`

Do **not** try to merge or cherry-pick from a worktree branch onto main — the bases will have diverged and conflicts will occur.

## App Structure

Single-file React + TypeScript PWA (`src/App.tsx`) built with Vite.

**5 nav tabs (in order):**
| Tab | Route | Description |
|---|---|---|
| Dashboard | `/dashboard` | Frost countdown, soil temp, soil pH, weekend weather, weekend tasks, AI suggestions |
| Reminders | `/reminders` | Backlog of reminders that can be promoted to tasks |
| Calendar | `/calendar` | Full-year task calendar driven by plant data + custom task definitions |
| Plants | `/plants` | CRUD list of plant types; each plant drives calendar entries and auto-tasks |
| Notes | `/notes` | Free-form garden notes, view/edit mode, persisted to localStorage |

## Key localStorage Keys

| Key | Purpose |
|---|---|
| `bodark.todos.v1` | Weekend tasks list |
| `bodark.reminders.v1` | Reminders backlog |
| `bodark.plant-types.v1` | User's plant library |
| `bodark.plant-seed-version.v1` | Tracks which seed data version has been applied |
| `bodark.plant-auto-tasks.v1` | Tracks which plant-driven tasks have been auto-created |
| `bodark.auto-tasks.v1` | Tracks which general auto-tasks have been created |
| `bodark.calendar-tasks.v1` | Custom calendar task definitions |
| `bodark.soil-temp.v1` | Last soil temperature reading |
| `bodark.soil-ph.v1` | Last soil pH reading |
| `bodark.notes.v1` | Free-form garden notes text |
| `bodark.weather-cache.v1` | Cached weather data |
| `bodark.dismissed-smart-tasks.*` | Dismissed AI suggestions per Friday key |

## Branch History (for reference only)

Past worktree branches are in `.claude/worktrees/`. They represent earlier sessions and may be significantly behind `origin/main`. Do not use them as a reference for current app state — always use `origin/main`.
