import { FormEvent, PointerEvent, useCallback, useEffect, useMemo, useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { activateServiceWorkerUpdate, onServiceWorkerUpdateReady } from './swUpdate';
import {
  DEFAULT_WEATHER_LAT,
  DEFAULT_WEATHER_LON,
  type OpenMeteoWeather,
  type WeekendSummary,
  readCachedWeather,
  writeCachedWeather,
  fetchWeather,
  getWeekendSummary,
  isWeatherForLocation
} from './weather';

type Todo = {
  id: string;
  text: string;
};
type Reminder = {
  id: string;
  text: string;
};

const STORAGE_KEY = 'bodark.todos.v1';
const AUTO_TASKS_KEY = 'bodark.auto-tasks.v1';
const SOIL_TEMP_KEY = 'bodark.soil-temp.v1';
const SOIL_PH_KEY = 'bodark.soil-ph.v1';
const PLANT_TYPES_KEY = 'bodark.plant-types.v1';
const PLANT_AUTO_TASKS_KEY = 'bodark.plant-auto-tasks.v1';
const PLANT_SEED_VERSION_KEY = 'bodark.plant-seed-version.v1';
const PLANT_SEED_VERSION = 4;
const REMINDERS_KEY = 'bodark.reminders.v1';
const NOTES_KEY = 'bodark.notes.v1';

// Seed data for import — upserted by name on startup when seed version changes.
// Field mapping from source JSON: direct_sow_temp → directSowTempF, transplant_temp → transplantTempF
type PlantSeed = Omit<PlantType, 'id'>;
const PLANT_SEED_DATA: PlantSeed[] = [
  { name: 'Tomatoes',       indoorStartDays: -56, directSowDays: null, directSowTempF: null, transplantDays: 14,  transplantTempF: 60,  successionIntervalDays: null, successionCount: null, notes: "Harden off seedlings for 7–10 days before transplanting. Wait for consistent nighttime temps above 50°F." },
  { name: 'Peppers',        indoorStartDays: -70, directSowDays: null, directSowTempF: null, transplantDays: 14,  transplantTempF: 65,  successionIntervalDays: null, successionCount: null, notes: "Slowest to germinate — keep soil at 80–85°F for best germination. Harden off for 10–14 days. Very sensitive to cold soil; don't rush transplant date." },
  { name: 'Cucumbers',      indoorStartDays: null, directSowDays: 14,  directSowTempF: 60,  transplantDays: null, transplantTempF: null, successionIntervalDays: 21,   successionCount: 2,   notes: "Direct sow only to avoid root disturbance. Plant in hills of 2–3 seeds. Cold soil causes poor germination and stunted early growth." },
  { name: 'Squash',         indoorStartDays: null, directSowDays: 14,  directSowTempF: 60,  transplantDays: null, transplantTempF: null, successionIntervalDays: null, successionCount: null, notes: "Direct sow only. Plant in hills. Watch for squash vine borer after midsummer — earlier planting helps avoid peak moth activity." },
  { name: 'Beans',          indoorStartDays: null, directSowDays: 14,  directSowTempF: 60,  transplantDays: null, transplantTempF: null, successionIntervalDays: 14,   successionCount: 3,   notes: "Do not sow in cold wet soil — seeds will rot. Succession planting extends harvest window significantly. Inoculate with rhizobium if beans are new to the bed." },
  { name: 'Cabbage',        indoorStartDays: -56, directSowDays: null, directSowTempF: null, transplantDays: -14, transplantTempF: 45,  successionIntervalDays: null, successionCount: null, notes: "Cold-hardy — can tolerate light frost after hardening. Transplanting before last frost is intentional. Watch for cabbage worm and use row cover early." },
  { name: 'Broccoli',       indoorStartDays: -56, directSowDays: null, directSowTempF: null, transplantDays: -14, transplantTempF: 45,  successionIntervalDays: null, successionCount: null, notes: "Same timing as cabbage. Heads mature best in cool weather — late spring heat can cause premature bolting. Consider a fall planting as well." },
  { name: 'Kale',           indoorStartDays: -42, directSowDays: -14,  directSowTempF: 45,  transplantDays: -14, transplantTempF: 45,  successionIntervalDays: null, successionCount: null, notes: "Can direct sow or transplant — both work well. Frost actually improves flavor by converting starches to sugars. Excellent candidate for fall succession." },
  { name: 'Winter Squash',  indoorStartDays: null, directSowDays: 14,  directSowTempF: 65,  transplantDays: null, transplantTempF: null, successionIntervalDays: null, successionCount: null, notes: "Needs longest growing season of all squash — confirm days-to-maturity fits your frost window. Cure harvested squash at 80–85°F for 10–14 days to extend storage life." },
  { name: 'Carrots',        indoorStartDays: null, directSowDays: -14,  directSowTempF: 45,  transplantDays: null, transplantTempF: null, successionIntervalDays: 21,   successionCount: 3,   notes: "Sow shallowly — seeds need light to germinate. Clay soil can cause forking; amend bed deeply before sowing. Keep surface moist until germination which can take 14–21 days." },
  { name: 'Beets',          indoorStartDays: null, directSowDays: -7,   directSowTempF: 45,  transplantDays: null, transplantTempF: null, successionIntervalDays: 21,   successionCount: 3,   notes: "Each seed is actually a cluster — thin to 3–4 inches after germination. Both roots and greens are edible. Tolerates light frost well." },
  { name: 'Sweet Potatoes', indoorStartDays: null, directSowDays: null, directSowTempF: null, transplantDays: 21,  transplantTempF: 65,  successionIntervalDays: null, successionCount: null, notes: "Started from purchased slips. Soil temp is critical — planting in cold soil stunts growth significantly. Needs 90–120 days of warm weather; confirm your season length before committing a bed." },
  { name: 'Pole Beans',     indoorStartDays: null, directSowDays: 14,  directSowTempF: 60,  transplantDays: null, transplantTempF: null, successionIntervalDays: 21,   successionCount: 2,   notes: "Install trellis or support before sowing to avoid disturbing roots later. Same soil temp sensitivity as bush beans. Inoculate with rhizobium if beans are new to the bed." },
  { name: 'Spinach',        indoorStartDays: null, directSowDays: -28, directSowTempF: 40,  transplantDays: null, transplantTempF: null, successionIntervalDays: 21,   successionCount: 3,   notes: "Bolts quickly in heat — spring window is short. Fall planting (anchored to first fall frost) is often more productive. Keep soil consistently moist; clay retains moisture well for this crop." },
  { name: 'Lettuce',        indoorStartDays: -28,  directSowDays: -14, directSowTempF: 40,  transplantDays: -7,   transplantTempF: 45,  successionIntervalDays: 14,   successionCount: 4,   notes: "Can direct sow or start indoors. Succession planting is essential for continuous harvest. Shade or row cover extends season in summer heat. Loose-leaf varieties more bolt-resistant than head types." },
  { name: 'Escarole',       indoorStartDays: -28,  directSowDays: -14, directSowTempF: 40,  transplantDays: -7,   transplantTempF: 45,  successionIntervalDays: null, successionCount: null, notes: "More heat and cold tolerant than lettuce — better candidate for late-season growing. Flavor improves after light frost. Blanch heads by tying outer leaves over center 1–2 weeks before harvest to reduce bitterness." },
  { name: 'Dill',           indoorStartDays: null, directSowDays: -7,  directSowTempF: 50,  transplantDays: null, transplantTempF: null, successionIntervalDays: 21,   successionCount: 3,   notes: "Do not start indoors — taproot makes transplanting unreliable. Direct sow only. Self-seeds prolifically if allowed to flower; useful for attracting beneficial insects. Keep away from fennel but plant near tomatoes and brassicas." },
  { name: 'Basil',          indoorStartDays: -42,  directSowDays: 14,  directSowTempF: 65,  transplantDays: 14,   transplantTempF: 65,  successionIntervalDays: 21,   successionCount: 2,   notes: "Very cold-sensitive — even a light frost will kill it. Do not rush transplant date. Pinch flowers regularly to extend harvest. Plant near tomatoes as a companion. Start indoors for earliest harvest." },
];

const DEFAULT_PLANT_TYPES: PlantType[] = [
  { id: 'default-tomatoes',       ...PLANT_SEED_DATA.find(s => s.name === 'Tomatoes')! },
  { id: 'default-peppers',        ...PLANT_SEED_DATA.find(s => s.name === 'Peppers')! },
  { id: 'default-cucumbers',      ...PLANT_SEED_DATA.find(s => s.name === 'Cucumbers')! },
  { id: 'default-squash',         ...PLANT_SEED_DATA.find(s => s.name === 'Squash')! },
  { id: 'default-beans',          ...PLANT_SEED_DATA.find(s => s.name === 'Beans')! },
  { id: 'default-cabbage',        ...PLANT_SEED_DATA.find(s => s.name === 'Cabbage')! },
  { id: 'default-broccoli',       ...PLANT_SEED_DATA.find(s => s.name === 'Broccoli')! },
  { id: 'default-kale',           ...PLANT_SEED_DATA.find(s => s.name === 'Kale')! },
  { id: 'default-winter-squash',  ...PLANT_SEED_DATA.find(s => s.name === 'Winter Squash')! },
  { id: 'default-onions',         name: 'Onions',  indoorStartDays: -56, directSowDays: -28, directSowTempF: 45, transplantDays: -14, transplantTempF: null, successionIntervalDays: null, successionCount: null, notes: null },
  { id: 'default-garlic',         name: 'Garlic',  indoorStartDays: null, directSowDays: null, directSowTempF: null, transplantDays: null, transplantTempF: null, successionIntervalDays: null, successionCount: null, notes: null },
  { id: 'default-carrots',        ...PLANT_SEED_DATA.find(s => s.name === 'Carrots')! },
  { id: 'default-beets',          ...PLANT_SEED_DATA.find(s => s.name === 'Beets')! },
  { id: 'default-sweet-potatoes', ...PLANT_SEED_DATA.find(s => s.name === 'Sweet Potatoes')! },
  { id: 'default-pole-beans',     ...PLANT_SEED_DATA.find(s => s.name === 'Pole Beans')! },
];
const APP_VERSION = __APP_VERSION__;
const AVG_LAST_FROST_MONTH = 3;
const AVG_LAST_FROST_DAY = 25;
const AVG_FIRST_FROST_MONTH = 9;
const AVG_FIRST_FROST_DAY = 26;
const FRIDAY_DAY_INDEX = 5;
const MANUAL_PREFIX = '🛠 ';
const PLANT_AUTO_PREFIX = '🌱 ';
const GENERAL_AUTO_PREFIX = '⏰ ';

type AutoTaskDefinition = {
  key: string;
  plant: string;
  task: string;
  earliestOffsetDays: number;
  latestOffsetDays?: number;
  soilMinF?: number;
};

type AutoTaskState = Record<string, true>;
type CalendarTaskDef = {
  id: string;
  description: string;
  offsetDays: number;
  soilMinF?: number;
  plantTypeId?: string;
  readonly?: boolean;
};
type CalendarTask = {
  def: CalendarTaskDef;
  dueDate: Date;
};
type SoilTemperatureReading = {
  temperatureF: number;
  recordedAt: string;
};
type SoilPhReading = {
  ph: number;
  recordedAt: string;
};
type PlantType = {
  id: string;
  name: string;
  indoorStartDays: number | null;
  directSowDays: number | null;
  directSowTempF: number | null;
  transplantDays: number | null;
  transplantTempF: number | null;
  successionIntervalDays: number | null;
  successionCount: number | null;
  notes: string | null;
};

const AUTO_TASK_DEFINITIONS: AutoTaskDefinition[] = [
  {
    key: 'before-4w-lay-silage-tarps',
    plant: 'General',
    task: 'Lay silage tarps on new beds',
    earliestOffsetDays: -28
  },
  {
    key: 'before-3w-apply-compost',
    plant: 'General',
    task: 'Apply compost to uncovered beds',
    earliestOffsetDays: -21
  },
  {
    key: 'before-2w-install-trellises',
    plant: 'General',
    task: 'Install trellises (before planting)',
    earliestOffsetDays: -14
  },
  {
    key: 'before-1w-remove-tarps',
    plant: 'General',
    task: 'Remove tarps',
    earliestOffsetDays: -7
  },
  {
    key: 'before-1w-top-dress-compost',
    plant: 'General',
    task: 'Top-dress compost',
    earliestOffsetDays: -7
  },
  {
    key: 'tomato-start-indoors',
    plant: 'Tomato',
    task: 'Start indoors',
    earliestOffsetDays: -49
  },
  {
    key: 'tomato-transplant-outdoors',
    plant: 'Tomato',
    task: 'Transplant outdoors',
    earliestOffsetDays: 7,
    latestOffsetDays: 14,
    soilMinF: 60
  },
  {
    key: 'hot-peppers-start-indoors',
    plant: 'Hot Peppers',
    task: 'Start indoors',
    earliestOffsetDays: -63
  },
  {
    key: 'hot-peppers-transplant-outdoors',
    plant: 'Hot Peppers',
    task: 'Transplant outdoors',
    earliestOffsetDays: 14,
    soilMinF: 65
  },
  {
    key: 'cucumbers-start-indoors',
    plant: 'Cucumbers',
    task: 'Start indoors',
    earliestOffsetDays: -21,
    latestOffsetDays: -14
  },
  {
    key: 'cucumbers-transplant-outdoors',
    plant: 'Cucumbers',
    task: 'Transplant outdoors',
    earliestOffsetDays: 7
  },
  {
    key: 'cucumbers-direct-sow',
    plant: 'Cucumbers',
    task: 'Direct sow',
    earliestOffsetDays: 7,
    latestOffsetDays: 14,
    soilMinF: 65
  },
  {
    key: 'pole-beans-direct-sow',
    plant: 'Pole Beans',
    task: 'Direct sow',
    earliestOffsetDays: 7,
    latestOffsetDays: 14
  },
  {
    key: 'saladbowl-lettuce-sow-indoors',
    plant: 'Saladbowl Lettuce',
    task: 'Sow indoors',
    earliestOffsetDays: -28
  },
  {
    key: 'saladbowl-lettuce-direct-sow',
    plant: 'Saladbowl Lettuce',
    task: 'Direct sow',
    earliestOffsetDays: -28,
    soilMinF: 40
  },
  {
    key: 'escarole-sow-indoors',
    plant: 'Escarole',
    task: 'Sow indoors',
    earliestOffsetDays: -35
  },
  {
    key: 'escarole-transplant-outdoors',
    plant: 'Escarole',
    task: 'Transplant outdoors',
    earliestOffsetDays: -14
  },
  {
    key: 'escarole-direct-sow',
    plant: 'Escarole',
    task: 'Direct sow',
    earliestOffsetDays: -21
  },
  {
    key: 'carrots-direct-sow',
    plant: 'Carrots',
    task: 'Direct sow',
    earliestOffsetDays: -21,
    soilMinF: 45
  },
  {
    key: 'bunching-onions-sow-indoors',
    plant: 'Bunching Onions',
    task: 'Sow indoors',
    earliestOffsetDays: -56
  },
  {
    key: 'bunching-onions-direct-sow',
    plant: 'Bunching Onions',
    task: 'Direct sow',
    earliestOffsetDays: -28,
    soilMinF: 45
  },
  {
    key: 'spinach-direct-sow',
    plant: 'Spinach',
    task: 'Direct sow',
    earliestOffsetDays: -42,
    soilMinF: 40
  },
  {
    key: 'sunflowers-direct-sow',
    plant: 'Sunflowers',
    task: 'Direct sow',
    earliestOffsetDays: 7,
    soilMinF: 55
  },
  {
    key: 'zucchini-sow-indoors-optional',
    plant: 'Zucchini',
    task: 'Sow indoors (Optional)',
    earliestOffsetDays: -14
  },
  {
    key: 'zucchini-direct-sow',
    plant: 'Zucchini',
    task: 'Direct sow',
    earliestOffsetDays: 7,
    latestOffsetDays: 14,
    soilMinF: 65
  },
  {
    key: 'summer-squash-sow-indoors-optional',
    plant: 'Summer Squash',
    task: 'Sow indoors (Optional)',
    earliestOffsetDays: -14
  },
  {
    key: 'summer-squash-direct-sow',
    plant: 'Summer Squash',
    task: 'Direct sow',
    earliestOffsetDays: 7,
    latestOffsetDays: 14,
    soilMinF: 65
  },
  {
    key: 'cabbage-sow-indoors',
    plant: 'Cabbage',
    task: 'Sow indoors',
    earliestOffsetDays: -56,
    latestOffsetDays: -42
  },
  {
    key: 'cabbage-transplant-outdoors',
    plant: 'Cabbage',
    task: 'Transplant outdoors',
    earliestOffsetDays: -14
  },
  {
    key: 'cabbage-direct-sow',
    plant: 'Cabbage',
    task: 'Direct sow',
    earliestOffsetDays: -21
  },
];

function readNotes(): string {
  return localStorage.getItem(NOTES_KEY) ?? '';
}

function writeNotes(text: string): void {
  localStorage.setItem(NOTES_KEY, text);
}

function readTodos(): Todo[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as Todo[];
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((item) => typeof item.id === 'string' && typeof item.text === 'string');
  } catch {
    return [];
  }
}

function writeTodos(todos: Todo[]): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(todos));
}

function readReminders(): Reminder[] {
  try {
    const raw = localStorage.getItem(REMINDERS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as Reminder[];
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((item) => typeof item.id === 'string' && typeof item.text === 'string');
  } catch {
    return [];
  }
}

function writeReminders(reminders: Reminder[]): void {
  localStorage.setItem(REMINDERS_KEY, JSON.stringify(reminders));
}

function readSoilTemperatureReading(): SoilTemperatureReading | null {
  try {
    const raw = localStorage.getItem(SOIL_TEMP_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as SoilTemperatureReading;
    if (
      !parsed ||
      typeof parsed !== 'object' ||
      typeof parsed.temperatureF !== 'number' ||
      typeof parsed.recordedAt !== 'string'
    ) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

function writeSoilTemperatureReading(reading: SoilTemperatureReading): void {
  localStorage.setItem(SOIL_TEMP_KEY, JSON.stringify(reading));
}

function readSoilPhReading(): SoilPhReading | null {
  try {
    const raw = localStorage.getItem(SOIL_PH_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as SoilPhReading;
    if (
      !parsed ||
      typeof parsed !== 'object' ||
      typeof parsed.ph !== 'number' ||
      typeof parsed.recordedAt !== 'string'
    ) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

function writeSoilPhReading(reading: SoilPhReading): void {
  localStorage.setItem(SOIL_PH_KEY, JSON.stringify(reading));
}

function readPlantTypes(): PlantType[] {
  try {
    const raw = localStorage.getItem(PLANT_TYPES_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as unknown[];
      if (Array.isArray(parsed) && parsed.length > 0) {
        const valid = parsed
          .filter(
            (item): item is Record<string, unknown> =>
              !!item &&
              typeof item === 'object' &&
              typeof (item as Record<string, unknown>).id === 'string' &&
              typeof (item as Record<string, unknown>).name === 'string'
          )
          .map((item): PlantType => ({
            indoorStartDays: null,
            directSowDays: null,
            directSowTempF: null,
            transplantDays: null,
            transplantTempF: null,
            successionIntervalDays: null,
            successionCount: null,
            notes: null,
            ...(item as Partial<PlantType>),
            id: item.id as string,
            name: item.name as string,
          }));
        if (valid.length > 0) {
          const seeded = applyPlantSeedIfNeeded(valid);
          if (seeded !== valid) writePlantTypes(seeded);
          return seeded;
        }
      }
    }
  } catch { /* fall through */ }
  const seeded = applyPlantSeedIfNeeded(DEFAULT_PLANT_TYPES);
  localStorage.setItem(PLANT_TYPES_KEY, JSON.stringify(seeded));
  return seeded;
}

function writePlantTypes(types: PlantType[]): void {
  localStorage.setItem(PLANT_TYPES_KEY, JSON.stringify(types));
}

function applyPlantSeedIfNeeded(plants: PlantType[]): PlantType[] {
  try {
    const storedVersion = parseInt(localStorage.getItem(PLANT_SEED_VERSION_KEY) ?? '0', 10);
    if (storedVersion >= PLANT_SEED_VERSION) return plants;
    const updated = [...plants];
    for (const seed of PLANT_SEED_DATA) {
      const idx = updated.findIndex(p => p.name.toLowerCase() === seed.name.toLowerCase());
      if (idx >= 0) {
        updated[idx] = { ...updated[idx], ...seed };
      } else {
        updated.push({ id: crypto.randomUUID(), ...seed });
      }
    }
    localStorage.setItem(PLANT_SEED_VERSION_KEY, String(PLANT_SEED_VERSION));
    return updated;
  } catch {
    return plants;
  }
}

function readPlantAutoTaskState(): AutoTaskState {
  try {
    const raw = localStorage.getItem(PLANT_AUTO_TASKS_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as AutoTaskState;
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
    return parsed;
  } catch {
    return {};
  }
}

function writePlantAutoTaskState(state: AutoTaskState): void {
  localStorage.setItem(PLANT_AUTO_TASKS_KEY, JSON.stringify(state));
}

function readAutoTaskState(): AutoTaskState {
  try {
    const raw = localStorage.getItem(AUTO_TASKS_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as AutoTaskState;
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
    return parsed;
  } catch {
    return {};
  }
}

function writeAutoTaskState(state: AutoTaskState): void {
  localStorage.setItem(AUTO_TASKS_KEY, JSON.stringify(state));
}

const CALENDAR_TASKS_KEY = 'bodark.calendar-tasks.v1';

function getDefaultCalendarTaskDefs(): CalendarTaskDef[] {
  return AUTO_TASK_DEFINITIONS.map((def) => ({
    id: def.key,
    description: def.plant === 'General' ? def.task : `${def.plant}: ${def.task}`,
    offsetDays: def.earliestOffsetDays,
    soilMinF: def.soilMinF
  }));
}

function readCalendarTaskDefs(): CalendarTaskDef[] {
  try {
    const raw = localStorage.getItem(CALENDAR_TASKS_KEY);
    if (!raw) return getDefaultCalendarTaskDefs();
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed) || parsed.length === 0) return getDefaultCalendarTaskDefs();
    return parsed.filter(
      (item): item is CalendarTaskDef =>
        typeof item === 'object' &&
        item !== null &&
        typeof (item as CalendarTaskDef).id === 'string' &&
        typeof (item as CalendarTaskDef).description === 'string' &&
        typeof (item as CalendarTaskDef).offsetDays === 'number'
    );
  } catch {
    return getDefaultCalendarTaskDefs();
  }
}

function writeCalendarTaskDefs(defs: CalendarTaskDef[]): void {
  localStorage.setItem(CALENDAR_TASKS_KEY, JSON.stringify(defs));
}

function startOfDay(dateInput: Date): Date {
  return new Date(dateInput.getFullYear(), dateInput.getMonth(), dateInput.getDate());
}

function addDays(dateInput: Date, days: number): Date {
  const date = new Date(dateInput);
  date.setDate(date.getDate() + days);
  return date;
}

function formatFrostDays(days: number): string {
  if (days < 0) return `${Math.abs(days)} days before last frost`;
  if (days > 0) return `${days} days after last frost`;
  return 'on last frost date';
}

function moveToNearestFriday(dateInput: Date): Date {
  const date = startOfDay(dateInput);
  const day = date.getDay();
  const forwardDays = (FRIDAY_DAY_INDEX - day + 7) % 7;
  const backwardDays = (day - FRIDAY_DAY_INDEX + 7) % 7;

  if (forwardDays === 0) return date;
  if (forwardDays < backwardDays) return addDays(date, forwardDays);
  return addDays(date, -backwardDays);
}

function getTaskDueDate(seasonYear: number, offsetDays: number): Date {
  const lastFrostDate = new Date(seasonYear, AVG_LAST_FROST_MONTH, AVG_LAST_FROST_DAY);
  const baseDate = addDays(lastFrostDate, offsetDays);
  return moveToNearestFriday(baseDate);
}

function getTaskWindowForSeason(
  definition: AutoTaskDefinition,
  seasonYear: number
): { earliestDate: Date; latestDate?: Date } {
  const earliestDate = getTaskDueDate(seasonYear, definition.earliestOffsetDays);
  const latestDate =
    definition.latestOffsetDays !== undefined
      ? getTaskDueDate(seasonYear, definition.latestOffsetDays)
      : undefined;

  if (!latestDate || latestDate.getTime() >= earliestDate.getTime()) {
    return { earliestDate, latestDate };
  }

  return { earliestDate: latestDate, latestDate: earliestDate };
}

function formatTaskTitle(definition: AutoTaskDefinition): string {
  if (definition.plant === 'General') {
    return `${GENERAL_AUTO_PREFIX}${definition.task}`;
  }
  return `${PLANT_AUTO_PREFIX}${definition.plant}: ${definition.task}`;
}

function stripTaskPrefix(text: string): string {
  return text.replace(/^[🛠🌱⏰]\s*/u, '');
}

function ensurePrefixed(text: string, prefix: string): string {
  return text.startsWith(prefix) ? text : `${prefix}${text}`;
}

function getSoilTemperatureF(reading: SoilTemperatureReading | null): number | null {
  if (!reading) return null;
  return Number.isFinite(reading.temperatureF) ? reading.temperatureF : null;
}

function getSeasonYear(today: Date): number {
  const currentYear = today.getFullYear();
  const firstFrostThisYear = new Date(currentYear, AVG_FIRST_FROST_MONTH, AVG_FIRST_FROST_DAY);
  return today >= firstFrostThisYear ? currentYear + 1 : currentYear;
}

function createDueAutoTasks(
  existingTodos: Todo[],
  soilReading: SoilTemperatureReading | null,
  todayInput = new Date()
): Todo[] {
  const today = startOfDay(todayInput);
  const seasonYear = getSeasonYear(today);
  const createdState = readAutoTaskState();
  const soilTemperatureF = getSoilTemperatureF(soilReading);
  const nearestFriday = moveToNearestFriday(today);

  const newTodos: Todo[] = [];
  const nextCreatedState: AutoTaskState = { ...createdState };

  for (const definition of AUTO_TASK_DEFINITIONS) {
    const { earliestDate } = getTaskWindowForSeason(definition, seasonYear);
    const stateKey = `${seasonYear}:${definition.key}`;
    const alreadyCreated = createdState[stateKey] === true;
    const taskTitle = formatTaskTitle(definition);
    const normalizedTaskTitle = stripTaskPrefix(taskTitle);
    const taskExists = existingTodos.some(
      (todo) => stripTaskPrefix(todo.text) === normalizedTaskTitle
    );
    const isThisWeekendTask =
      nearestFriday > today && earliestDate.getTime() === nearestFriday.getTime();
    const dueByDate = today >= earliestDate || isThisWeekendTask;
    const dueBySoil =
      definition.soilMinF !== undefined &&
      soilTemperatureF !== null &&
      soilTemperatureF >= definition.soilMinF;

    if (!alreadyCreated && (dueByDate || dueBySoil) && !taskExists) {
      newTodos.push({
        id: crypto.randomUUID(),
        text: taskTitle
      });
      nextCreatedState[stateKey] = true;
    } else if (!alreadyCreated && taskExists) {
      nextCreatedState[stateKey] = true;
    }
  }

  if (Object.keys(nextCreatedState).length !== Object.keys(createdState).length) {
    writeAutoTaskState(nextCreatedState);
  }

  if (newTodos.length === 0) return existingTodos;
  return [...existingTodos, ...newTodos];
}


function getFullYearTasks(defs: CalendarTaskDef[], todayInput = new Date()): CalendarTask[] {
  const today = startOfDay(todayInput);
  const year = today.getFullYear();
  const yearStart = new Date(year, 0, 1);
  const yearEnd = new Date(year, 11, 31);
  const lastFrost = new Date(year, AVG_LAST_FROST_MONTH, AVG_LAST_FROST_DAY);
  const nearestFriday = moveToNearestFriday(today);

  return defs
    .map((def) => ({
      def,
      dueDate: moveToNearestFriday(addDays(lastFrost, def.offsetDays))
    }))
    .filter((t) => {
      const inThisYear = t.dueDate >= yearStart && t.dueDate <= yearEnd;
      const isThisWeekendTask =
        nearestFriday > today && t.dueDate.getTime() === nearestFriday.getTime();
      return inThisYear && !isThisWeekendTask;
    })
    .sort((a, b) => {
      const dateDiff = a.dueDate.getTime() - b.dueDate.getTime();
      if (dateDiff !== 0) return dateDiff;
      return a.def.description.localeCompare(b.def.description);
    });
}

function generatePlantCalendarDefs(plantTypes: PlantType[]): CalendarTaskDef[] {
  const defs: CalendarTaskDef[] = [];
  for (const plant of plantTypes) {
    if (plant.indoorStartDays !== null) {
      defs.push({
        id: `plant:${plant.id}:indoor`,
        description: `${plant.name}: Start Indoors`,
        offsetDays: plant.indoorStartDays,
        readonly: true,
      });
    }
    if (plant.transplantDays !== null) {
      defs.push({
        id: `plant:${plant.id}:transplant`,
        description: `${plant.name}: Transplant Outdoors`,
        offsetDays: plant.transplantDays,
        soilMinF: plant.transplantTempF ?? undefined,
        readonly: true,
      });
    }
    if (plant.directSowDays !== null) {
      if (plant.successionCount !== null && plant.successionIntervalDays !== null) {
        for (let i = 0; i < plant.successionCount; i++) {
          defs.push({
            id: `plant:${plant.id}:succession:${i}`,
            description: `${plant.name}: Succession Planting ${i + 1}/${plant.successionCount}`,
            offsetDays: plant.directSowDays + i * plant.successionIntervalDays,
            soilMinF: plant.directSowTempF ?? undefined,
            readonly: true,
          });
        }
      } else {
        defs.push({
          id: `plant:${plant.id}:direct`,
          description: `${plant.name}: Direct Sow`,
          offsetDays: plant.directSowDays,
          soilMinF: plant.directSowTempF ?? undefined,
          readonly: true,
        });
      }
    }
  }
  return defs;
}

function createDuePlantTasks(
  existingTodos: Todo[],
  plantTypes: PlantType[],
  soilReading: SoilTemperatureReading | null,
  todayInput = new Date()
): Todo[] {
  const today = startOfDay(todayInput);
  const seasonYear = getSeasonYear(today);
  const lastFrost = new Date(seasonYear, AVG_LAST_FROST_MONTH, AVG_LAST_FROST_DAY);
  const createdState = readPlantAutoTaskState();
  const soilTemperatureF = getSoilTemperatureF(soilReading);
  const nearestFriday = moveToNearestFriday(today);

  const newTodos: Todo[] = [];
  const nextCreatedState: AutoTaskState = { ...createdState };

  for (const plant of plantTypes) {
    const tasks: { key: string; label: string; offsetDays: number; soilMinF?: number }[] = [];

    if (plant.indoorStartDays !== null) {
      tasks.push({ key: 'indoor', label: 'Start Indoors', offsetDays: plant.indoorStartDays });
    }
    if (plant.transplantDays !== null) {
      tasks.push({ key: 'transplant', label: 'Transplant Outdoors', offsetDays: plant.transplantDays, soilMinF: plant.transplantTempF ?? undefined });
    }
    if (plant.directSowDays !== null) {
      if (plant.successionCount !== null && plant.successionIntervalDays !== null) {
        for (let i = 0; i < plant.successionCount; i++) {
          tasks.push({
            key: `succession:${i}`,
            label: `Succession Planting ${i + 1}/${plant.successionCount}`,
            offsetDays: plant.directSowDays + i * plant.successionIntervalDays,
            soilMinF: plant.directSowTempF ?? undefined,
          });
        }
      } else {
        tasks.push({ key: 'direct', label: 'Direct Sow', offsetDays: plant.directSowDays, soilMinF: plant.directSowTempF ?? undefined });
      }
    }

    for (const task of tasks) {
      const stateKey = `${seasonYear}:plant:${plant.id}:${task.key}`;
      const alreadyCreated = createdState[stateKey] === true;
      const taskTitle = `${PLANT_AUTO_PREFIX}${plant.name}: ${task.label}`;
      const taskExists = existingTodos.some(
        (todo) => stripTaskPrefix(todo.text) === stripTaskPrefix(taskTitle)
      );
      const dueDate = addDays(lastFrost, task.offsetDays);
      const dueDateFriday = moveToNearestFriday(dueDate);
      const isThisWeekendTask =
        nearestFriday > today && dueDateFriday.getTime() === nearestFriday.getTime();
      const dueByDate = today >= dueDate || isThisWeekendTask;
      const dueBySoil =
        task.soilMinF !== undefined &&
        soilTemperatureF !== null &&
        soilTemperatureF >= task.soilMinF;

      if (!alreadyCreated && (dueByDate || dueBySoil) && !taskExists) {
        newTodos.push({ id: crypto.randomUUID(), text: taskTitle });
        nextCreatedState[stateKey] = true;
      } else if (!alreadyCreated && taskExists) {
        nextCreatedState[stateKey] = true;
      }
    }
  }

  if (Object.keys(nextCreatedState).length !== Object.keys(createdState).length) {
    writePlantAutoTaskState(nextCreatedState);
  }

  if (newTodos.length === 0) return existingTodos;
  return [...existingTodos, ...newTodos];
}

function getFrostTarget(todayInput = new Date()): { label: string; targetDate: Date; daysUntil: number } {
  const today = startOfDay(todayInput);
  const year = today.getFullYear();

  const avgLastFrost = new Date(year, AVG_LAST_FROST_MONTH, AVG_LAST_FROST_DAY);
  const avgFirstFrost = new Date(year, AVG_FIRST_FROST_MONTH, AVG_FIRST_FROST_DAY);

  let targetDate: Date;
  let label: string;

  if (today <= avgLastFrost) {
    targetDate = avgLastFrost;
    label = 'Days until average last frost';
  } else if (today < avgFirstFrost) {
    targetDate = avgFirstFrost;
    label = 'Days until average first frost';
  } else {
    targetDate = new Date(year + 1, 3, 25);
    label = 'Days until average last frost';
  }

  const msPerDay = 1000 * 60 * 60 * 24;
  const daysUntil = Math.round((targetDate.getTime() - today.getTime()) / msPerDay);

  return { label, targetDate, daysUntil };
}

function formatDate(date: Date): string {
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric'
  }).format(date);
}

function getDaysAgo(timestamp: string, todayInput = new Date()): number {
  const recordedDate = new Date(timestamp);
  if (Number.isNaN(recordedDate.getTime())) return 0;
  const today = startOfDay(todayInput);
  const recordedDay = startOfDay(recordedDate);
  const msPerDay = 1000 * 60 * 60 * 24;
  const days = Math.floor((today.getTime() - recordedDay.getTime()) / msPerDay);
  return Math.max(0, days);
}

function formatWeatherDate(dateKey: string): string {
  const [year, month, day] = dateKey.split('-').map((part) => Number.parseInt(part, 10));
  if (!Number.isFinite(year) || !Number.isFinite(month) || !Number.isFinite(day)) {
    return dateKey;
  }
  const parsedDate = new Date(year, month - 1, day);
  return new Intl.DateTimeFormat('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric'
  }).format(parsedDate);
}

function formatWeatherNumber(value: number | null, suffix: string): string {
  if (value === null) return '--';
  return `${Math.round(value)}${suffix}`;
}

function PencilIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" width="16" height="16">
      <path d="M15.232 5.232l3.536 3.536M9 13l6.5-6.5a2 2 0 0 1 2.828 2.828L11.828 15.828a2 2 0 0 1-1.414.586H8v-2.414A2 2 0 0 1 8.586 12.5z" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function HomeIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M4 11.5L12 5l8 6.5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M6.5 10.5V19h11v-8.5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M10 19v-4.5h4V19" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function ChecklistIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M8 7.5h10M8 12h10M8 16.5h10" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      <path d="M4.5 7.5l1.5 1.5 2.2-2.2M4.5 12l1.5 1.5 2.2-2.2M4.5 16.5l1.5 1.5 2.2-2.2" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function CalendarIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <rect x="4" y="5.5" width="16" height="14" rx="2.5" fill="none" stroke="currentColor" strokeWidth="1.8" />
      <path d="M8 4v3M16 4v3M4 9.5h16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      <path d="M8.5 13h.01M12 13h.01M15.5 13h.01M8.5 16h.01M12 16h.01" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
    </svg>
  );
}

function PlantIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M12 21V10" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      <path d="M12 10C12 10 8 8 6 4c4 0 7 2.5 6 6z" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
      <path d="M12 14C12 14 16 12 18 8c-4 0-7 2.5-6 6z" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
    </svg>
  );
}

function NotepadIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <rect x="5" y="3" width="14" height="18" rx="2" fill="none" stroke="currentColor" strokeWidth="1.8" />
      <path d="M9 8h6M9 12h6M9 16h4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      <path d="M5 7H4M5 12H4M5 17H4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

export default function App() {
  const [todos, setTodos] = useState<Todo[]>(() => readTodos());
  const [reminders, setReminders] = useState<Reminder[]>(() => readReminders());
  const [newReminder, setNewReminder] = useState('');
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [updateReady, setUpdateReady] = useState(false);
  const [currentDate, setCurrentDate] = useState<Date>(() => startOfDay(new Date()));
  const [soilReading, setSoilReading] = useState<SoilTemperatureReading | null>(() =>
    readSoilTemperatureReading()
  );
  const [soilInput, setSoilInput] = useState('');
  const [soilPhReading, setSoilPhReading] = useState<SoilPhReading | null>(() =>
    readSoilPhReading()
  );
  const [soilPhInput, setSoilPhInput] = useState('');
  const [plantTypes, setPlantTypes] = useState<PlantType[]>(() => readPlantTypes());
  const [sheetPlantTypeId, setSheetPlantTypeId] = useState('');
  const [plantSheet, setPlantSheet] = useState<{ mode: 'add' } | { mode: 'edit'; plant: PlantType } | null>(null);
  const [plantSheetName, setPlantSheetName] = useState('');
  const [plantSheetIndoorStartDays, setPlantSheetIndoorStartDays] = useState('');
  const [plantSheetDirectSowDays, setPlantSheetDirectSowDays] = useState('');
  const [plantSheetDirectSowTempF, setPlantSheetDirectSowTempF] = useState('');
  const [plantSheetTransplantDays, setPlantSheetTransplantDays] = useState('');
  const [plantSheetTransplantTempF, setPlantSheetTransplantTempF] = useState('');
  const [plantSheetSuccessionIntervalDays, setPlantSheetSuccessionIntervalDays] = useState('');
  const [plantSheetSuccessionCount, setPlantSheetSuccessionCount] = useState('');
  const [plantSheetNotes, setPlantSheetNotes] = useState('');
  const [plantViewSheet, setPlantViewSheet] = useState<PlantType | null>(null);
  const [weatherData, setWeatherData] = useState<OpenMeteoWeather | null>(null);
  const [weatherCacheTime, setWeatherCacheTime] = useState<number | null>(null);
  const [weatherLoading, setWeatherLoading] = useState(false);
  const [weatherError, setWeatherError] = useState<string | null>(null);
  const [calendarTaskDefs, setCalendarTaskDefs] = useState<CalendarTaskDef[]>(() => readCalendarTaskDefs());
  const [taskDefSheet, setTaskDefSheet] = useState<{ mode: 'add' } | { mode: 'edit'; def: CalendarTaskDef } | null>(null);
  const [sheetDescription, setSheetDescription] = useState('');
  const [sheetOffsetAmount, setSheetOffsetAmount] = useState('');
  const [sheetOffsetDirection, setSheetOffsetDirection] = useState<'before' | 'after'>('before');
  const [sheetSoilMinF, setSheetSoilMinF] = useState('');
  const [notes, setNotes] = useState<string>(() => readNotes());
  const [notesDraft, setNotesDraft] = useState('');
  const [notesEditing, setNotesEditing] = useState(false);

  const location = useLocation();

  const frost = useMemo(() => getFrostTarget(currentDate), [currentDate]);
  const nearestFridayLabel = useMemo(
    () => formatDate(moveToNearestFriday(currentDate)),
    [currentDate]
  );
  const soilDaysAgo = useMemo(
    () => (soilReading ? getDaysAgo(soilReading.recordedAt, currentDate) : null),
    [soilReading, currentDate]
  );
  const soilPhDaysAgo = useMemo(
    () => (soilPhReading ? getDaysAgo(soilPhReading.recordedAt, currentDate) : null),
    [soilPhReading, currentDate]
  );
  const activePath = location.pathname === '/' ? '/dashboard' : location.pathname;
  const showDashboard = activePath !== '/reminders' && activePath !== '/calendar' && activePath !== '/plants' && activePath !== '/notes';
  const showReminders = activePath === '/reminders';
  const showCalendar = activePath === '/calendar';
  const showPlants = activePath === '/plants';
  const showNotes = activePath === '/notes';
  const weekendWeather: WeekendSummary | null = useMemo(
    () => (weatherData ? getWeekendSummary(weatherData, currentDate) : null),
    [weatherData, currentDate]
  );
  const plantCalendarDefs = useMemo(
    () => generatePlantCalendarDefs(plantTypes),
    [plantTypes]
  );
  const fullYearTasks = useMemo(
    () => getFullYearTasks([...plantCalendarDefs, ...calendarTaskDefs], currentDate),
    [plantCalendarDefs, calendarTaskDefs, currentDate]
  );
  const groupedFullYearTasks = useMemo(() => {
    const groups: { dateLabel: string; tasks: CalendarTask[] }[] = [];
    for (const task of fullYearTasks) {
      const label = formatDate(task.dueDate);
      const last = groups[groups.length - 1];
      if (last && last.dateLabel === label) {
        last.tasks.push(task);
      } else {
        groups.push({ dateLabel: label, tasks: [task] });
      }
    }
    return groups;
  }, [fullYearTasks]);

  useEffect(() => onServiceWorkerUpdateReady(() => setUpdateReady(true)), []);
  useEffect(() => {
    setTodos((currentTodos) => {
      let updated = createDueAutoTasks(currentTodos, soilReading, currentDate);
      updated = createDuePlantTasks(updated, plantTypes, soilReading, currentDate);
      if (updated !== currentTodos) {
        writeTodos(updated);
        return updated;
      }
      return currentTodos;
    });
  }, [currentDate, soilReading, plantTypes]);

  useEffect(() => {
    let timeoutId: number;

    const scheduleMidnightCheck = () => {
      const now = new Date();
      const nextMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
      const delayMs = nextMidnight.getTime() - now.getTime() + 1000;

      timeoutId = window.setTimeout(() => {
        setCurrentDate(startOfDay(new Date()));
        scheduleMidnightCheck();
      }, delayMs);
    };

    scheduleMidnightCheck();

    return () => {
      window.clearTimeout(timeoutId);
    };
  }, []);

  const loadWeather = useCallback(
    async (forceRefresh = false) => {
      setWeatherLoading(true);
      setWeatherError(null);

      try {
        if (!forceRefresh) {
          const cached = readCachedWeather();
          if (
            cached &&
            isWeatherForLocation(cached.weather, DEFAULT_WEATHER_LAT, DEFAULT_WEATHER_LON)
          ) {
            setWeatherData(cached.weather);
            setWeatherCacheTime(cached.cacheTime);
            setWeatherLoading(false);
            return;
          }
        }

        const freshWeather = await fetchWeather(DEFAULT_WEATHER_LAT, DEFAULT_WEATHER_LON);
        const now = Date.now();
        writeCachedWeather(freshWeather, now);
        setWeatherData(freshWeather);
        setWeatherCacheTime(now);
      } catch {
        const staleCache = readCachedWeather(Number.POSITIVE_INFINITY);
        if (
          staleCache &&
          isWeatherForLocation(staleCache.weather, DEFAULT_WEATHER_LAT, DEFAULT_WEATHER_LON)
        ) {
          setWeatherData(staleCache.weather);
          setWeatherCacheTime(staleCache.cacheTime);
          setWeatherError('Unable to refresh weather. Showing cached forecast.');
        } else {
          setWeatherData(null);
          setWeatherError('Unable to load weather right now. Please try Refresh in a moment.');
        }
      } finally {
        setWeatherLoading(false);
      }
    },
    []
  );

  useEffect(() => {
    void loadWeather(false);
  }, [loadWeather]);


  const addReminder = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmed = newReminder.trim();
    if (!trimmed) return;

    const updated = [
      ...reminders,
      {
        id: crypto.randomUUID(),
        text: ensurePrefixed(trimmed, MANUAL_PREFIX)
      }
    ];

    setReminders(updated);
    writeReminders(updated);
    setNewReminder('');
  };

  const saveSoilTemperature = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const value = Number.parseFloat(soilInput);
    if (Number.isNaN(value)) return;

    const reading: SoilTemperatureReading = {
      temperatureF: value,
      recordedAt: new Date().toISOString()
    };

    setSoilReading(reading);
    writeSoilTemperatureReading(reading);
    setSoilInput('');
  };

  const saveSoilPh = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const value = Number.parseFloat(soilPhInput);
    if (Number.isNaN(value)) return;

    const reading: SoilPhReading = {
      ph: value,
      recordedAt: new Date().toISOString()
    };

    setSoilPhReading(reading);
    writeSoilPhReading(reading);
    setSoilPhInput('');
  };

  const openAddPlantSheet = () => {
    setPlantSheetName('');
    setPlantSheetIndoorStartDays('');
    setPlantSheetDirectSowDays('');
    setPlantSheetDirectSowTempF('');
    setPlantSheetTransplantDays('');
    setPlantSheetTransplantTempF('');
    setPlantSheetSuccessionIntervalDays('');
    setPlantSheetSuccessionCount('');
    setPlantSheetNotes('');
    setPlantSheet({ mode: 'add' });
  };

  const openEditPlantSheet = (plant: PlantType) => {
    setPlantSheetName(plant.name);
    setPlantSheetIndoorStartDays(plant.indoorStartDays !== null ? String(plant.indoorStartDays) : '');
    setPlantSheetDirectSowDays(plant.directSowDays !== null ? String(plant.directSowDays) : '');
    setPlantSheetDirectSowTempF(plant.directSowTempF !== null ? String(plant.directSowTempF) : '');
    setPlantSheetTransplantDays(plant.transplantDays !== null ? String(plant.transplantDays) : '');
    setPlantSheetTransplantTempF(plant.transplantTempF !== null ? String(plant.transplantTempF) : '');
    setPlantSheetSuccessionIntervalDays(plant.successionIntervalDays !== null ? String(plant.successionIntervalDays) : '');
    setPlantSheetSuccessionCount(plant.successionCount !== null ? String(plant.successionCount) : '');
    setPlantSheetNotes(plant.notes ?? '');
    setPlantSheet({ mode: 'edit', plant });
  };

  const closePlantSheet = () => setPlantSheet(null);

  const openPlantViewSheet = (plant: PlantType) => setPlantViewSheet(plant);
  const closePlantViewSheet = () => setPlantViewSheet(null);

  const parseDaysField = (val: string): number | null => {
    const n = parseInt(val, 10);
    return val.trim() !== '' && !isNaN(n) ? n : null;
  };

  const parseTempField = (val: string): number | null => {
    const n = parseFloat(val);
    return val.trim() !== '' && !isNaN(n) ? n : null;
  };

  const handlePlantSheetSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const name = plantSheetName.trim();
    if (!name) return;

    const updatedPlant: PlantType = {
      id: plantSheet?.mode === 'edit' ? (plantSheet as { mode: 'edit'; plant: PlantType }).plant.id : crypto.randomUUID(),
      name,
      indoorStartDays: parseDaysField(plantSheetIndoorStartDays),
      directSowDays: parseDaysField(plantSheetDirectSowDays),
      directSowTempF: parseTempField(plantSheetDirectSowTempF),
      transplantDays: parseDaysField(plantSheetTransplantDays),
      transplantTempF: parseTempField(plantSheetTransplantTempF),
      successionIntervalDays: parseDaysField(plantSheetSuccessionIntervalDays),
      successionCount: parseDaysField(plantSheetSuccessionCount),
      notes: plantSheetNotes.trim() || null,
    };

    let updated: PlantType[];
    if (plantSheet?.mode === 'add') {
      updated = [...plantTypes, updatedPlant];
    } else {
      updated = plantTypes.map((p) => p.id === updatedPlant.id ? updatedPlant : p);
    }
    setPlantTypes(updated);
    writePlantTypes(updated);
    closePlantSheet();
  };

  const deletePlant = (id: string) => {
    const updated = plantTypes.filter((p) => p.id !== id);
    setPlantTypes(updated);
    writePlantTypes(updated);
    closePlantSheet();
  };

  const startEditingNotes = () => {
    setNotesDraft(notes);
    setNotesEditing(true);
  };

  const saveNotes = () => {
    setNotes(notesDraft);
    writeNotes(notesDraft);
    setNotesEditing(false);
  };

  const cancelNotes = () => setNotesEditing(false);

  const completeTodo = (id: string) => {
    const updated = todos.filter((item) => item.id !== id);
    setTodos(updated);
    writeTodos(updated);
  };


  const openAddSheet = () => {
    setSheetDescription('');
    setSheetOffsetAmount('0');
    setSheetOffsetDirection('before');
    setSheetSoilMinF('');
    setSheetPlantTypeId('');
    setTaskDefSheet({ mode: 'add' });
  };

  const openEditSheet = (def: CalendarTaskDef) => {
    setSheetDescription(def.description);
    setSheetOffsetAmount(String(Math.abs(def.offsetDays)));
    setSheetOffsetDirection(def.offsetDays <= 0 ? 'before' : 'after');
    setSheetSoilMinF(def.soilMinF !== undefined ? String(def.soilMinF) : '');
    setSheetPlantTypeId(def.plantTypeId ?? '');
    setTaskDefSheet({ mode: 'edit', def });
  };

  const closeSheet = () => setTaskDefSheet(null);

  const handleSheetSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const description = sheetDescription.trim();
    if (!description) return;
    const amount = parseInt(sheetOffsetAmount, 10);
    if (isNaN(amount) || amount < 0) return;
    const offsetDays = sheetOffsetDirection === 'before' ? -amount : amount;
    const soilRaw = sheetSoilMinF.trim();
    const parsedSoil = soilRaw ? parseFloat(soilRaw) : undefined;
    const soilMinF = parsedSoil !== undefined && !isNaN(parsedSoil) ? parsedSoil : undefined;

    const plantTypeId = sheetPlantTypeId || undefined;
    let updated: CalendarTaskDef[];
    if (taskDefSheet!.mode === 'add') {
      updated = [...calendarTaskDefs, { id: crypto.randomUUID(), description, offsetDays, soilMinF, plantTypeId }];
    } else {
      updated = calendarTaskDefs.map((d) =>
        d.id === (taskDefSheet as { mode: 'edit'; def: CalendarTaskDef }).def.id
          ? { ...d, description, offsetDays, soilMinF, plantTypeId }
          : d
      );
    }
    setCalendarTaskDefs(updated);
    writeCalendarTaskDefs(updated);
    closeSheet();
  };

  const deleteTaskDef = (id: string) => {
    const updated = calendarTaskDefs.filter((d) => d.id !== id);
    setCalendarTaskDefs(updated);
    writeCalendarTaskDefs(updated);
    closeSheet();
  };

  const promoteReminderToTodo = (id: string) => {
    const reminder = reminders.find((item) => item.id === id);
    if (!reminder) return;

    const updatedReminders = reminders.filter((item) => item.id !== id);
    setReminders(updatedReminders);
    writeReminders(updatedReminders);

    const updatedTodos = [
      ...todos,
      {
        id: crypto.randomUUID(),
        text: ensurePrefixed(reminder.text, MANUAL_PREFIX)
      }
    ];
    setTodos(updatedTodos);
    writeTodos(updatedTodos);
  };

  const moveTodo = (fromId: string, toId: string) => {
    if (fromId === toId) return;

    const fromIndex = todos.findIndex((todo) => todo.id === fromId);
    const toIndex = todos.findIndex((todo) => todo.id === toId);
    if (fromIndex < 0 || toIndex < 0) return;

    const reordered = [...todos];
    const [moved] = reordered.splice(fromIndex, 1);
    reordered.splice(toIndex, 0, moved);

    setTodos(reordered);
    writeTodos(reordered);
  };

  const onPointerMove = (event: PointerEvent<HTMLElement>) => {
    if (!draggingId) return;

    const target = document.elementFromPoint(event.clientX, event.clientY) as HTMLElement | null;
    const todoItem = target?.closest<HTMLElement>('[data-todo-id]');
    const hoverId = todoItem?.dataset.todoId;

    if (hoverId && hoverId !== draggingId) {
      moveTodo(draggingId, hoverId);
    }
  };

  return (
    <main className="app-shell">
      {updateReady && (
        <section className="update-banner badge" role="status" aria-live="polite">
          <p>A new version is ready.</p>
          <button
            type="button"
            className="btn-secondary"
            onClick={() => {
              void activateServiceWorkerUpdate();
            }}
          >
            Update now
          </button>
        </section>
      )}

      <header className="app-header">
        <h1>Bodark</h1>
      </header>

      {showDashboard && (
        <>
          <div className="quick-glance-grid" aria-label="Quick glance data">
            <section className="card quick-card frost-card" aria-label="Frost countdown widget">
              <h2>Frost Countdown</h2>
              <p className="count-value">{Math.round(frost.daysUntil / 7)} weeks / {frost.daysUntil} days</p>
              <p className="target-date">Target date: {formatDate(frost.targetDate)}</p>
            </section>

            <section className="card quick-card soil-card" aria-label="Soil temperature tracker">
              <h2>Soil Temperature</h2>

              <form onSubmit={saveSoilTemperature} className="soil-form">
                <label htmlFor="soil-temp-input" className="sr-only">
                  Soil temperature in Fahrenheit
                </label>
                <input
                  id="soil-temp-input"
                  type="number"
                  inputMode="decimal"
                  step="0.1"
                  value={soilInput}
                  onChange={(event) => setSoilInput(event.target.value)}
                  placeholder="Temp (F)"
                />
                <button type="submit" className="btn-primary">Save</button>
              </form>

              {soilReading ? (
                <div className="soil-reading badge">
                  <p className="soil-temp-value">{soilReading.temperatureF.toFixed(1)} F</p>
                  <p className="soil-meta">Recorded {soilDaysAgo} day{soilDaysAgo === 1 ? '' : 's'} ago</p>
                </div>
              ) : (
                <p className="empty">No soil temp yet.</p>
              )}
            </section>

            <section className="card quick-card soil-card" aria-label="Soil pH tracker">
              <h2>Soil pH</h2>

              <form onSubmit={saveSoilPh} className="soil-form">
                <label htmlFor="soil-ph-input" className="sr-only">
                  Soil pH level
                </label>
                <input
                  id="soil-ph-input"
                  type="number"
                  inputMode="decimal"
                  step="0.1"
                  min="0"
                  max="14"
                  value={soilPhInput}
                  onChange={(event) => setSoilPhInput(event.target.value)}
                  placeholder="pH level"
                />
                <button type="submit" className="btn-primary">Save</button>
              </form>

              {soilPhReading ? (
                <div className="soil-reading badge">
                  <p className="soil-ph-value">{soilPhReading.ph.toFixed(1)}</p>
                  <p className="soil-meta">Recorded {soilPhDaysAgo} day{soilPhDaysAgo === 1 ? '' : 's'} ago</p>
                </div>
              ) : (
                <p className="empty">No soil pH yet.</p>
              )}
            </section>
          </div>

          <section className="card weather-card" aria-label="Weekend weather">
            <div className="weather-header">
              <h2>Weekend Weather</h2>
              <button
                type="button"
                className="btn-secondary weather-refresh"
                onClick={() => {
                  void loadWeather(true);
                }}
              >
                Refresh
              </button>
            </div>

            {weatherLoading && <p className="weather-status">Loading weather...</p>}
            {weatherError && <p className="weather-status">{weatherError}</p>}

            {weekendWeather ? (
              <>
                <ul className="weather-days">
                  {weekendWeather.days.map((day) => (
                    <li key={day.dateKey} className="weather-day badge">
                      <p className="weather-day-title">
                        {day.label} <span>{formatWeatherDate(day.dateKey)}</span>
                      </p>
                      <p className="weather-day-metrics">
                        High/Low: {formatWeatherNumber(day.high, ' F')} / {formatWeatherNumber(day.low, ' F')}
                      </p>
                      <p className="weather-day-metrics">
                        Precip: {formatWeatherNumber(day.precipProbabilityMax, '%')} chance,{' '}
                        {formatWeatherNumber(day.precipSum, ' mm')}
                      </p>
                      <p className="weather-day-metrics">
                        Peak gust: {formatWeatherNumber(day.peakWindGust, ' mph')}
                      </p>
                    </li>
                  ))}
                </ul>

                <p className="weather-suggestion">
                  Plan suggestion: {weekendWeather.suggestion}
                </p>
                {!weekendWeather.hasEnoughData && (
                  <p className="weather-status">
                    Forecast is partially available right now. Refresh again soon for full weekend detail.
                  </p>
                )}
                {weatherCacheTime && (
                  <p className="weather-updated">
                    Updated: {new Date(weatherCacheTime).toLocaleString()}
                  </p>
                )}
              </>
            ) : (
              !weatherLoading && (
                <p className="weather-status">
                  Weekend weather is not available yet.
                </p>
              )
            )}
          </section>

          <section className="card todo-card" aria-label="Weekend tasks">
            <h2>Weekend Tasks for {nearestFridayLabel}</h2>

            <ul className="todo-list" aria-live="polite">
              {todos.length === 0 && <li className="empty">No tasks yet.</li>}
              {todos.map((todo) => (
                <li
                  key={todo.id}
                  data-todo-id={todo.id}
                  className={`todo-item ${draggingId === todo.id ? 'dragging' : ''}`}
                >
                  <button
                    type="button"
                    className="drag-handle"
                    aria-label={`Drag to reorder ${todo.text}`}
                    onPointerDown={(event) => {
                      event.currentTarget.setPointerCapture(event.pointerId);
                      setDraggingId(todo.id);
                    }}
                    onPointerMove={onPointerMove}
                    onPointerUp={() => setDraggingId(null)}
                    onPointerCancel={() => setDraggingId(null)}
                  >
                    ≡
                  </button>

                  <button
                    type="button"
                    className="todo-toggle"
                    onClick={() => completeTodo(todo.id)}
                  >
                    <span>{todo.text}</span>
                  </button>
                </li>
              ))}
            </ul>


          </section>

          <p className="app-version-footer">Version {APP_VERSION}</p>
        </>
      )}

      {showReminders && (
        <section className="reminders-card" aria-label="Reminders backlog">
          <form onSubmit={addReminder} className="reminders-form">
            <label htmlFor="reminder-input" className="sr-only">
              Add reminder
            </label>
            <input
              id="reminder-input"
              type="text"
              value={newReminder}
              onChange={(event) => setNewReminder(event.target.value)}
              placeholder="Add a reminder"
              autoComplete="off"
            />
            <button type="submit" className="btn-primary">Add</button>
          </form>

          <ul className="reminders-list" aria-live="polite">
            {reminders.length === 0 && <li className="empty">No reminders yet.</li>}
            {reminders.map((reminder) => (
              <li key={reminder.id} className="reminder-item">
                <span className="reminder-text">{ensurePrefixed(reminder.text, MANUAL_PREFIX)}</span>
                <button
                  type="button"
                  className="reminder-promote btn-secondary"
                  aria-label={`Add ${reminder.text} to Tasks list`}
                  onClick={() => promoteReminderToTodo(reminder.id)}
                >
                  +
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}

      {showCalendar && (
        <section className="upcoming-card" aria-label="Calendar tasks">
          <div className="calendar-tab-header">
            <span />
            <button type="button" className="btn-primary calendar-add-btn" onClick={openAddSheet}>
              + Add New
            </button>
          </div>
          {groupedFullYearTasks.length === 0 && (
            <p className="empty">No tasks for this year yet.</p>
          )}
          {groupedFullYearTasks.map((group) => (
            <div key={group.dateLabel} className="upcoming-group">
              <h2 className="upcoming-group-header">{group.dateLabel}</h2>
              <ul className="upcoming-list">
                {group.tasks.map((task) => (
                  <li key={task.def.id} className="upcoming-item">
                    <div>
                      <p className="upcoming-text">{task.def.description}</p>
                      <p className="upcoming-rule">
                        {formatDate(task.dueDate)}
                        {task.def.soilMinF !== undefined ? ` OR Soil \u2265 ${task.def.soilMinF} F` : ''}
                      </p>
                    </div>
                    {!task.def.readonly && (
                      <button
                        type="button"
                        className="task-def-edit-btn"
                        aria-label={`Edit ${task.def.description}`}
                        onClick={() => openEditSheet(task.def)}
                      >
                        <PencilIcon />
                      </button>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </section>
      )}

      {showPlants && plantSheet === null && (
        <section className="plants-card" aria-label="Plant types">
          <div className="calendar-tab-header">
            <span />
            <button type="button" className="btn-primary calendar-add-btn" onClick={openAddPlantSheet}>
              + Add New
            </button>
          </div>
          <ul className="reminders-list" aria-live="polite">
            {plantTypes.length === 0 && <li className="empty">No plant types yet.</li>}
            {[...plantTypes].sort((a, b) => a.name.localeCompare(b.name)).map((pt) => (
              <li key={pt.id}>
                <button
                  type="button"
                  className="upcoming-item plant-list-btn"
                  aria-label={`View ${pt.name}`}
                  onClick={() => openPlantViewSheet(pt)}
                >
                  <span className="reminder-text">{pt.name}</span>
                  <span className="plant-chevron" aria-hidden="true">›</span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}

      {plantViewSheet !== null && (
        <>
          <div className="bottom-sheet-overlay" onClick={closePlantViewSheet} />
          <div className="bottom-sheet" role="dialog" aria-modal="true">
            <div className="plant-view-header">
              <h3 className="sheet-title">{plantViewSheet.name}</h3>
              <button type="button" className="btn-secondary plant-view-close" onClick={closePlantViewSheet}>
                ✕
              </button>
            </div>
            <div className="plant-view-body">
              {plantViewSheet.indoorStartDays !== null && (
                <div className="plant-view-row">
                  <span className="plant-view-label">Start Indoors</span>
                  <span className="plant-view-value">{formatFrostDays(plantViewSheet.indoorStartDays)}</span>
                </div>
              )}
              {plantViewSheet.directSowDays !== null && (
                <div className="plant-view-row">
                  <span className="plant-view-label">Direct Sow</span>
                  <span className="plant-view-value">{formatFrostDays(plantViewSheet.directSowDays)}</span>
                </div>
              )}
              {plantViewSheet.directSowTempF !== null && (
                <div className="plant-view-row">
                  <span className="plant-view-label">Min. Soil Temp (Direct Sow)</span>
                  <span className="plant-view-value">{plantViewSheet.directSowTempF}°F</span>
                </div>
              )}
              {plantViewSheet.transplantDays !== null && (
                <div className="plant-view-row">
                  <span className="plant-view-label">Transplant Outdoors</span>
                  <span className="plant-view-value">{formatFrostDays(plantViewSheet.transplantDays)}</span>
                </div>
              )}
              {plantViewSheet.transplantTempF !== null && (
                <div className="plant-view-row">
                  <span className="plant-view-label">Min. Soil Temp (Transplant)</span>
                  <span className="plant-view-value">{plantViewSheet.transplantTempF}°F</span>
                </div>
              )}
              {plantViewSheet.successionIntervalDays !== null && plantViewSheet.successionCount !== null && (
                <div className="plant-view-row">
                  <span className="plant-view-label">Succession Planting</span>
                  <span className="plant-view-value">{plantViewSheet.successionCount} rounds, every {plantViewSheet.successionIntervalDays} days</span>
                </div>
              )}
              {plantViewSheet.successionIntervalDays !== null && plantViewSheet.successionCount === null && (
                <div className="plant-view-row">
                  <span className="plant-view-label">Succession Interval</span>
                  <span className="plant-view-value">Every {plantViewSheet.successionIntervalDays} days</span>
                </div>
              )}
              {plantViewSheet.notes !== null && (
                <div className="plant-view-notes">
                  <span className="plant-view-label">Notes</span>
                  <p className="plant-view-notes-text">{plantViewSheet.notes}</p>
                </div>
              )}
            </div>
            <div className="sheet-actions">
              <button
                type="button"
                className="btn-secondary"
                onClick={() => {
                  const p = plantViewSheet;
                  closePlantViewSheet();
                  openEditPlantSheet(p);
                }}
              >
                Edit
              </button>
              <button type="button" className="btn-primary" onClick={closePlantViewSheet}>
                Close
              </button>
            </div>
          </div>
        </>
      )}

      {showPlants && plantSheet !== null && (
        <section className="plant-form-page" aria-label="Plant type form">
          <div className="plant-form-header">
            <button type="button" className="btn-secondary plant-form-back" onClick={closePlantSheet}>
              ← Back
            </button>
            <h2 className="plant-form-title">
              {plantSheet.mode === 'add' ? 'New Plant Type' : 'Edit Plant Type'}
            </h2>
          </div>
          <form onSubmit={handlePlantSheetSubmit} className="sheet-form">
            <div className="sheet-form-group">
              <label htmlFor="plant-sheet-name">Name</label>
              <input
                id="plant-sheet-name"
                type="text"
                className="sheet-input"
                value={plantSheetName}
                onChange={(e) => setPlantSheetName(e.target.value)}
                placeholder="e.g. Tomatoes"
                required
                autoFocus
              />
            </div>
            <div className="sheet-form-group">
              <label htmlFor="plant-sheet-indoor">Start indoors (days from last frost)</label>
              <input
                id="plant-sheet-indoor"
                type="number"
                className="sheet-input"
                value={plantSheetIndoorStartDays}
                onChange={(e) => setPlantSheetIndoorStartDays(e.target.value)}
                placeholder="e.g. -49 (negative = before frost)"
              />
            </div>
            <div className="sheet-form-group">
              <label htmlFor="plant-sheet-direct">Direct sow (days from last frost)</label>
              <input
                id="plant-sheet-direct"
                type="number"
                className="sheet-input"
                value={plantSheetDirectSowDays}
                onChange={(e) => setPlantSheetDirectSowDays(e.target.value)}
                placeholder="e.g. 7 (positive = after frost)"
              />
            </div>
            <div className="sheet-form-group">
              <label htmlFor="plant-sheet-direct-temp">Direct sow min. soil temp (F, optional)</label>
              <input
                id="plant-sheet-direct-temp"
                type="number"
                inputMode="decimal"
                step="1"
                className="sheet-input"
                value={plantSheetDirectSowTempF}
                onChange={(e) => setPlantSheetDirectSowTempF(e.target.value)}
                placeholder="e.g. 60"
              />
            </div>
            <div className="sheet-form-group">
              <label htmlFor="plant-sheet-transplant">Transplant outdoors (days from last frost)</label>
              <input
                id="plant-sheet-transplant"
                type="number"
                className="sheet-input"
                value={plantSheetTransplantDays}
                onChange={(e) => setPlantSheetTransplantDays(e.target.value)}
                placeholder="e.g. 7"
              />
            </div>
            <div className="sheet-form-group">
              <label htmlFor="plant-sheet-transplant-temp">Transplant min. soil temp (F, optional)</label>
              <input
                id="plant-sheet-transplant-temp"
                type="number"
                inputMode="decimal"
                step="1"
                className="sheet-input"
                value={plantSheetTransplantTempF}
                onChange={(e) => setPlantSheetTransplantTempF(e.target.value)}
                placeholder="e.g. 60"
              />
            </div>
            <div className="sheet-form-group">
              <label htmlFor="plant-sheet-succession-interval">Succession interval (days, optional)</label>
              <input
                id="plant-sheet-succession-interval"
                type="number"
                inputMode="numeric"
                min="1"
                className="sheet-input"
                value={plantSheetSuccessionIntervalDays}
                onChange={(e) => setPlantSheetSuccessionIntervalDays(e.target.value)}
                placeholder="e.g. 14"
              />
            </div>
            <div className="sheet-form-group">
              <label htmlFor="plant-sheet-succession-count">Succession count (optional)</label>
              <input
                id="plant-sheet-succession-count"
                type="number"
                inputMode="numeric"
                min="1"
                className="sheet-input"
                value={plantSheetSuccessionCount}
                onChange={(e) => setPlantSheetSuccessionCount(e.target.value)}
                placeholder="e.g. 3"
              />
            </div>
            <div className="sheet-form-group">
              <label htmlFor="plant-sheet-notes">Notes (optional)</label>
              <textarea
                id="plant-sheet-notes"
                className="sheet-input"
                value={plantSheetNotes}
                onChange={(e) => setPlantSheetNotes(e.target.value)}
                placeholder="Any notes about this plant…"
                rows={3}
              />
            </div>
            <div className="sheet-actions">
              {plantSheet.mode === 'edit' && (
                <button
                  type="button"
                  className="btn-danger"
                  onClick={() => deletePlant((plantSheet as { mode: 'edit'; plant: PlantType }).plant.id)}
                >
                  Delete
                </button>
              )}
              <button type="button" className="btn-secondary" onClick={closePlantSheet}>
                Cancel
              </button>
              <button type="submit" className="btn-primary">
                {plantSheet.mode === 'add' ? 'Add' : 'Save'}
              </button>
            </div>
          </form>
        </section>
      )}

      {taskDefSheet !== null && (
        <>
          <div className="bottom-sheet-overlay" onClick={closeSheet} />
          <div className="bottom-sheet" role="dialog" aria-modal="true">
            <h3 className="sheet-title">
              {taskDefSheet.mode === 'add' ? 'New Task' : 'Edit Task'}
            </h3>
            <form onSubmit={handleSheetSubmit} className="sheet-form">
              <div className="sheet-form-group">
                <label htmlFor="sheet-description">Description</label>
                <input
                  id="sheet-description"
                  type="text"
                  className="sheet-input"
                  value={sheetDescription}
                  onChange={(e) => setSheetDescription(e.target.value)}
                  placeholder="e.g. Tomato: Start indoors"
                  required
                  autoFocus
                />
              </div>
              <div className="sheet-form-group">
                <label>Days relative to last frost</label>
                <div className="sheet-offset-row">
                  <input
                    type="number"
                    className="sheet-input"
                    value={sheetOffsetAmount}
                    onChange={(e) => setSheetOffsetAmount(e.target.value)}
                    min="0"
                    placeholder="0"
                    inputMode="numeric"
                  />
                  <select
                    className="sheet-input"
                    value={sheetOffsetDirection}
                    onChange={(e) => setSheetOffsetDirection(e.target.value as 'before' | 'after')}
                  >
                    <option value="before">days before</option>
                    <option value="after">days after</option>
                  </select>
                </div>
              </div>
              <div className="sheet-form-group">
                <label htmlFor="sheet-soil">Min. soil temp (F, optional)</label>
                <input
                  id="sheet-soil"
                  type="number"
                  inputMode="decimal"
                  step="1"
                  className="sheet-input"
                  value={sheetSoilMinF}
                  onChange={(e) => setSheetSoilMinF(e.target.value)}
                  placeholder="e.g. 60"
                />
              </div>
              <div className="sheet-form-group">
                <label htmlFor="sheet-plant-type">Plant type (optional)</label>
                <select
                  id="sheet-plant-type"
                  className="sheet-input"
                  value={sheetPlantTypeId}
                  onChange={(e) => setSheetPlantTypeId(e.target.value)}
                >
                  <option value="">— None —</option>
                  {plantTypes.map((pt) => (
                    <option key={pt.id} value={pt.id}>{pt.name}</option>
                  ))}
                </select>
              </div>
              <div className="sheet-actions">
                {taskDefSheet.mode === 'edit' && (
                  <button
                    type="button"
                    className="btn-danger"
                    onClick={() => deleteTaskDef((taskDefSheet as { mode: 'edit'; def: CalendarTaskDef }).def.id)}
                  >
                    Delete
                  </button>
                )}
                <button type="button" className="btn-secondary" onClick={closeSheet}>
                  Cancel
                </button>
                <button type="submit" className="btn-primary">
                  {taskDefSheet.mode === 'add' ? 'Add' : 'Save'}
                </button>
              </div>
            </form>
          </div>
        </>
      )}

      {showNotes && (
        <section className="notes-section" aria-label="Garden notes">
          {notesEditing ? (
            <>
              <textarea
                className="notes-textarea"
                value={notesDraft}
                onChange={(event) => setNotesDraft(event.target.value)}
                placeholder="Write your garden notes here..."
                autoFocus
              />
              <div className="notes-actions">
                <button type="button" className="btn-primary" onClick={saveNotes}>Save</button>
                <button type="button" className="btn-secondary" onClick={cancelNotes}>Cancel</button>
              </div>
            </>
          ) : (
            <>
              <div className="notes-view">
                {notes ? (
                  <p className="notes-text">{notes}</p>
                ) : (
                  <p className="empty">No notes yet. Tap Edit to start writing.</p>
                )}
              </div>
              <div className="notes-actions">
                <button type="button" className="btn-secondary notes-edit-btn" onClick={startEditingNotes}>Edit</button>
              </div>
            </>
          )}
        </section>
      )}

      <div className="app-tabbar-shell">
        <nav className="app-nav" aria-label="Main sections">
          <NavLink to="/dashboard" aria-label="Dashboard tab" className={({ isActive }) => `app-nav-button ${isActive || activePath === '/dashboard' ? 'active' : ''}`}>
            <span className="app-nav-icon"><HomeIcon /></span>
            <span className="app-nav-label">Dashboard</span>
          </NavLink>
          <NavLink to="/reminders" aria-label="Reminders tab" className={({ isActive }) => `app-nav-button ${isActive ? 'active' : ''}`}>
            <span className="app-nav-icon"><ChecklistIcon /></span>
            <span className="app-nav-label">Reminders</span>
          </NavLink>
          <NavLink to="/calendar" aria-label="Calendar tab" className={({ isActive }) => `app-nav-button ${isActive ? 'active' : ''}`}>
            <span className="app-nav-icon"><CalendarIcon /></span>
            <span className="app-nav-label">Calendar</span>
          </NavLink>
          <NavLink to="/plants" aria-label="Plants tab" className={({ isActive }) => `app-nav-button ${isActive ? 'active' : ''}`}>
            <span className="app-nav-icon"><PlantIcon /></span>
            <span className="app-nav-label">Plants</span>
          </NavLink>
          <NavLink to="/notes" aria-label="Notes tab" className={({ isActive }) => `app-nav-button ${isActive ? 'active' : ''}`}>
            <span className="app-nav-icon"><NotepadIcon /></span>
            <span className="app-nav-label">Notes</span>
          </NavLink>
        </nav>
      </div>
    </main>
  );
}
