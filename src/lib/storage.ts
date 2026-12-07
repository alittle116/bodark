import { useCallback, useEffect, useRef, useState } from 'react';
import { DEFAULT_PLANT_TYPES, PLANT_SEED_VERSION, PlantType, applyPlantSeed, normalizePlant } from './plants';
import { Completions, Reminder, Skipped, Todo, YearlyTask } from './tasks';

// Keys from the original app are unchanged, so saved data carries over.
export const KEYS = {
  todos: 'bodark.todos.v1',
  reminders: 'bodark.reminders.v1',
  plantTypes: 'bodark.plant-types.v1',
  plantSeedVersion: 'bodark.plant-seed-version.v1',
  calendarTasks: 'bodark.calendar-tasks.v1', // old: offsets in days from last frost
  completed: 'bodark.completed-calendar-tasks.v1',
  soilTemp: 'bodark.soil-temp.v1',
  soilPh: 'bodark.soil-ph.v1',
  notes: 'bodark.notes.v1',
  // New in the redesign
  yearlyTasks: 'bodark.yearly-tasks.v1',
  skipped: 'bodark.skipped-calendar-tasks.v1',
};

export function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export function writeJson(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* storage full or unavailable; keep working in memory */
  }
}

/** useState that saves to localStorage on every change. */
export function usePersistent<T>(key: string, load: () => T): [T, (next: T | ((prev: T) => T)) => void] {
  const [value, setValue] = useState<T>(load);
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    writeJson(key, value);
  }, [key, value]);
  const set = useCallback((next: T | ((prev: T) => T)) => setValue(next), []);
  return [value, set];
}

function isArray<T>(v: unknown, check: (x: Record<string, unknown>) => boolean): v is T[] {
  return Array.isArray(v) && v.every((x) => !!x && typeof x === 'object' && check(x as Record<string, unknown>));
}

const asList = <T extends { id: string; text: string }>(v: unknown): T[] =>
  Array.isArray(v) ? (v as T[]).filter((t) => t && typeof t.id === 'string' && typeof t.text === 'string') : [];

export const loadTodos = (): Todo[] => asList<Todo>(readJson<unknown>(KEYS.todos, []));
export const loadReminders = (): Reminder[] => asList<Reminder>(readJson<unknown>(KEYS.reminders, []));

export function loadPlants(): PlantType[] {
  const stored = readJson<unknown>(KEYS.plantTypes, null);
  let plants: PlantType[] = isArray<PlantType>(stored, (x) => typeof x.id === 'string' && typeof x.name === 'string') && stored.length > 0
    ? stored.map((p) => normalizePlant(p))
    : DEFAULT_PLANT_TYPES;
  const version = parseInt(localStorage.getItem(KEYS.plantSeedVersion) ?? '0', 10);
  if (version < PLANT_SEED_VERSION || stored === null) {
    plants = applyPlantSeed(plants);
    writeJson(KEYS.plantTypes, plants);
    localStorage.setItem(KEYS.plantSeedVersion, String(PLANT_SEED_VERSION));
  }
  return plants;
}

type OldCalendarDef = { id: string; description: string; offsetDays: number; soilMinF?: number; readonly?: boolean };

const OLD_SEED_DEFS: OldCalendarDef[] = [
  { id: 'seed:lay-silage-tarps', description: 'Lay silage tarps on new beds', offsetDays: -28 },
  { id: 'seed:apply-compost', description: 'Apply compost to uncovered beds', offsetDays: -21 },
  { id: 'seed:install-trellises', description: 'Install trellises (before planting)', offsetDays: -14 },
  { id: 'seed:remove-tarps', description: 'Remove tarps', offsetDays: -7 },
  { id: 'seed:top-dress-compost', description: 'Top-dress compost', offsetDays: -7 },
];

/**
 * Yearly tasks replace the old "calendar tasks" (days from last frost). On first run of the new
 * version, the old list is converted to weeks; the original key is left in place as a backup.
 */
export function loadYearlyTasks(): YearlyTask[] {
  const existing = readJson<YearlyTask[] | null>(KEYS.yearlyTasks, null);
  if (Array.isArray(existing)) return existing;
  const old = readJson<OldCalendarDef[] | null>(KEYS.calendarTasks, null);
  const source = Array.isArray(old) && old.length > 0 ? old : OLD_SEED_DEFS;
  const converted: YearlyTask[] = source
    .filter((d) => !d.id.startsWith('plant:') && typeof d.offsetDays === 'number' && typeof d.description === 'string')
    .map((d) => ({
      id: d.id,
      name: d.description,
      weeks: Math.max(0, Math.round(Math.abs(d.offsetDays) / 7)),
      direction: d.offsetDays <= 0 ? 'before' : 'after',
      anchor: 'last',
      followUp: null,
      soilMinF: d.soilMinF,
    }));
  writeJson(KEYS.yearlyTasks, converted);
  return converted;
}

export const loadCompleted = (): Completions => {
  const v = readJson<unknown>(KEYS.completed, {});
  return v && typeof v === 'object' && !Array.isArray(v) ? (v as Completions) : {};
};

export const loadSkipped = (): Skipped => {
  const v = readJson<unknown>(KEYS.skipped, {});
  return v && typeof v === 'object' && !Array.isArray(v) ? (v as Skipped) : {};
};

export type SoilTemp = { temperatureF: number; recordedAt: string };
export type SoilPh = { ph: number; recordedAt: string };

export const loadSoilTemp = (): SoilTemp | null => {
  const v = readJson<Partial<SoilTemp> | null>(KEYS.soilTemp, null);
  return v && typeof v.temperatureF === 'number' && typeof v.recordedAt === 'string' ? (v as SoilTemp) : null;
};

export const loadSoilPh = (): SoilPh | null => {
  const v = readJson<Partial<SoilPh> | null>(KEYS.soilPh, null);
  return v && typeof v.ph === 'number' && typeof v.recordedAt === 'string' ? (v as SoilPh) : null;
};

export const loadNotes = (): string => localStorage.getItem(KEYS.notes) ?? '';
export const saveNotes = (text: string): void => {
  try {
    localStorage.setItem(KEYS.notes, text);
  } catch {
    /* ignore */
  }
};
