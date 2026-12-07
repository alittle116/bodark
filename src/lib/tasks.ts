import { PlantType } from './plants';
import { addDays, firstFrost, lastFrost, nearestFriday, shortDate, startOfDay, upcomingFriday } from './dates';

export type Anchor = 'last' | 'first';
export type Direction = 'before' | 'after';

export type FollowUp = { name: string; weeks: number };

/** A task that repeats every year, timed from the average last or first frost. */
export type YearlyTask = {
  id: string;
  name: string;
  weeks: number;
  direction: Direction;
  anchor: Anchor;
  followUp?: FollowUp | null;
  soilMinF?: number;
};

export type Todo = { id: string; text: string; createdAt?: number };
export type Reminder = { id: string; text: string };

/** Completion record: key is `${year}:${itemId}`, value is the ISO time it was marked done (or true from older data). */
export type Completions = Record<string, true | string>;
export type Skipped = Record<string, true>;

export type ScheduledItem = {
  id: string; // stable id within a year
  key: string; // `${year}:${id}`
  name: string;
  due: Date; // the Friday of the weekend it is scheduled for
  source: 'plant' | 'yearly' | 'followup';
  soilMinF?: number;
  note?: string; // e.g. "Follow-up to Tarp the brassica bed", "Then: Lift the tarp, 4 weeks later"
  yearlyTaskId?: string;
  hasFollowUp?: boolean;
};

export const MANUAL_PREFIX = '🛠 ';
export const stripPrefix = (text: string) => (text.startsWith(MANUAL_PREFIX) ? text.slice(MANUAL_PREFIX.length) : text);

export function anchorDate(anchor: Anchor, year: number): Date {
  return anchor === 'last' ? lastFrost(year) : firstFrost(year);
}

export function yearlyTaskDue(task: Pick<YearlyTask, 'weeks' | 'direction' | 'anchor'>, year: number): Date {
  const sign = task.direction === 'before' ? -1 : 1;
  return nearestFriday(addDays(anchorDate(task.anchor, year), sign * task.weeks * 7));
}

export function describeTiming(task: Pick<YearlyTask, 'weeks' | 'direction' | 'anchor'>): string {
  const w = task.weeks === 1 ? '1 week' : `${task.weeks} weeks`;
  return `${w} ${task.direction} ${task.anchor === 'last' ? 'last' : 'first'} frost`;
}

export function followUpDue(task: YearlyTask, year: number, completed: Completions): Date | null {
  if (!task.followUp) return null;
  const done = completed[`${year}:${task.id}`];
  const base = typeof done === 'string' ? new Date(done) : yearlyTaskDue(task, year);
  const start = Number.isNaN(base.getTime()) ? yearlyTaskDue(task, year) : base;
  return nearestFriday(addDays(startOfDay(start), task.followUp.weeks * 7));
}

function plantItems(plants: PlantType[], year: number): ScheduledItem[] {
  const frost = lastFrost(year);
  const make = (id: string, name: string, offsetDays: number, soilMinF?: number | null): ScheduledItem => ({
    id,
    key: `${year}:${id}`,
    name,
    due: nearestFriday(addDays(frost, offsetDays)),
    source: 'plant',
    soilMinF: soilMinF ?? undefined,
  });
  const items: ScheduledItem[] = [];
  for (const p of plants) {
    if (p.indoorStartDays !== null) items.push(make(`plant:${p.id}:indoor`, `Start ${p.name.toLowerCase()} indoors`, p.indoorStartDays));
    if (p.transplantDays !== null) items.push(make(`plant:${p.id}:transplant`, `Transplant ${p.name.toLowerCase()} outdoors`, p.transplantDays, p.transplantTempF));
    if (p.directSowDays !== null) {
      const count = p.successionCount;
      const interval = p.successionIntervalDays;
      if (count !== null && interval !== null && count > 1) {
        for (let i = 0; i < count; i++) {
          items.push(make(`plant:${p.id}:succession:${i}`, `Sow ${p.name.toLowerCase()} (planting ${i + 1} of ${count})`, p.directSowDays + i * interval, p.directSowTempF));
        }
      } else {
        items.push(make(`plant:${p.id}:direct`, `Direct sow ${p.name.toLowerCase()}`, p.directSowDays, p.directSowTempF));
      }
    }
  }
  return items;
}

function yearlyItems(tasks: YearlyTask[], year: number, completed: Completions): ScheduledItem[] {
  const items: ScheduledItem[] = [];
  for (const t of tasks) {
    items.push({
      id: `yearly:${t.id}`,
      key: `${year}:yearly:${t.id}`,
      name: t.name,
      due: yearlyTaskDue(t, year),
      source: 'yearly',
      soilMinF: t.soilMinF,
      yearlyTaskId: t.id,
      hasFollowUp: !!t.followUp,
      note: t.followUp ? `Then: ${t.followUp.name}, ${t.followUp.weeks === 1 ? '1 week' : `${t.followUp.weeks} weeks`} later` : undefined,
    });
    if (t.followUp) {
      const due = followUpDue({ ...t, id: `yearly:${t.id}` }, year, completed);
      if (due) {
        items.push({
          id: `yearly:${t.id}:followup`,
          key: `${year}:yearly:${t.id}:followup`,
          name: t.followUp.name,
          due,
          source: 'followup',
          yearlyTaskId: t.id,
          note: `Follow-up to ${t.name}`,
        });
      }
    }
  }
  return items;
}

export type Schedule = {
  items: ScheduledItem[];
  isDone: (item: ScheduledItem) => boolean;
};

/** Everything scheduled across this year and next, minus anything done or skipped. */
export function buildSchedule(
  plants: PlantType[],
  yearly: YearlyTask[],
  completed: Completions,
  skipped: Skipped,
  today: Date
): ScheduledItem[] {
  const year = today.getFullYear();
  const all = [year, year + 1].flatMap((y) => [...plantItems(plants, y), ...yearlyItems(yearly, y, completed)]);
  return all
    .filter((i) => !completed[i.key] && !skipped[i.key])
    .sort((a, b) => a.due.getTime() - b.due.getTime() || a.name.localeCompare(b.name));
}

const OVERDUE_DAYS = 14;

/** Weekend a task is shown under: its own, or this weekend if it slipped by two weeks or less. */
export function effectiveWeekend(item: ScheduledItem, today: Date): Date | null {
  const friday = upcomingFriday(today);
  if (item.due >= friday) return item.due;
  const lateBy = Math.round((friday.getTime() - item.due.getTime()) / 86_400_000);
  return lateBy <= OVERDUE_DAYS ? friday : null;
}

export function groupByWeekend(items: ScheduledItem[], today: Date): { friday: Date; items: ScheduledItem[] }[] {
  const groups: { friday: Date; items: ScheduledItem[] }[] = [];
  for (const item of items) {
    const w = effectiveWeekend(item, today);
    if (!w) continue;
    const last = groups[groups.length - 1];
    if (last && last.friday.getTime() === w.getTime()) last.items.push(item);
    else groups.push({ friday: w, items: [item] });
  }
  return groups;
}

export function followUpMessage(name: string, friday: Date): string {
  return `${name}, weekend of ${shortDate(friday)} to ${shortDate(addDays(friday, 2))}`;
}
