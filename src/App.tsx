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
import {
  type SmartTaskContext,
  SMART_PREFIX,
  generateSmartTasks,
  getFridayKey,
  loadDismissedSmartTasks,
  dismissSmartTask
} from './smartTasks';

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
const REMINDERS_KEY = 'bodark.reminders.v1';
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
type UpcomingTask = {
  key: string;
  plant: string;
  task: string;
  dueDate: Date;
  latestDueDate?: Date;
  soilMinF?: number;
};
type SoilTemperatureReading = {
  temperatureF: number;
  recordedAt: string;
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

function startOfDay(dateInput: Date): Date {
  return new Date(dateInput.getFullYear(), dateInput.getMonth(), dateInput.getDate());
}

function addDays(dateInput: Date, days: number): Date {
  const date = new Date(dateInput);
  date.setDate(date.getDate() + days);
  return date;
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
    const dueByDate = today >= earliestDate;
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

function getUpcomingTasks(
  soilReading: SoilTemperatureReading | null,
  todayInput = new Date()
): UpcomingTask[] {
  const today = startOfDay(todayInput);
  const seasonYear = getSeasonYear(today);
  const soilTemperatureF = getSoilTemperatureF(soilReading);

  const collectForSeason = (year: number): UpcomingTask[] => {
    return AUTO_TASK_DEFINITIONS
      .map((definition) => {
        const { earliestDate, latestDate } = getTaskWindowForSeason(definition, year);
        return {
          key: definition.key,
          plant: definition.plant,
          task: definition.task,
          dueDate: earliestDate,
          latestDueDate: latestDate,
          soilMinF: definition.soilMinF
        };
      })
      .filter((task) => {
        const dueByDate = task.dueDate <= today;
        const dueBySoil =
          task.soilMinF !== undefined &&
          soilTemperatureF !== null &&
          soilTemperatureF >= task.soilMinF;
        return !(dueByDate || dueBySoil);
      })
      .sort((a, b) => {
        const dateDiff = a.dueDate.getTime() - b.dueDate.getTime();
        if (dateDiff !== 0) return dateDiff;
        return a.plant.localeCompare(b.plant);
      });
  };

  const thisSeason = collectForSeason(seasonYear);
  if (thisSeason.length > 0) return thisSeason;
  return collectForSeason(seasonYear + 1);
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

function formatUpcomingRule(task: UpcomingTask): string {
  const earliest = formatDate(task.dueDate);
  const latest = task.latestDueDate ? formatDate(task.latestDueDate) : null;
  const dateRule = latest ? `${earliest} to ${latest}` : earliest;
  const soilRule = task.soilMinF !== undefined ? ` OR Soil >= ${task.soilMinF} F` : '';
  return dateRule + soilRule;
}

function formatUpcomingTitle(task: UpcomingTask): string {
  if (task.plant === 'General') {
    return `${GENERAL_AUTO_PREFIX}${task.task}`;
  }
  return `${PLANT_AUTO_PREFIX}${task.plant}: ${task.task}`;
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
  const [weatherData, setWeatherData] = useState<OpenMeteoWeather | null>(null);
  const [weatherCacheTime, setWeatherCacheTime] = useState<number | null>(null);
  const [weatherLoading, setWeatherLoading] = useState(false);
  const [weatherError, setWeatherError] = useState<string | null>(null);
  const [smartTasks, setSmartTasks] = useState<string[]>([]);
  const [smartTasksLoading, setSmartTasksLoading] = useState(false);
  const [smartTasksError, setSmartTasksError] = useState(false);
  const [dismissedSmartTasks, setDismissedSmartTasks] = useState<Set<string>>(
    () => loadDismissedSmartTasks(getFridayKey(new Date()))
  );
  const location = useLocation();

  const frost = useMemo(() => getFrostTarget(currentDate), [currentDate]);
  const upcomingTasks = useMemo(
    () => getUpcomingTasks(soilReading, currentDate),
    [soilReading, currentDate]
  );
  const nearestFridayLabel = useMemo(
    () => formatDate(moveToNearestFriday(currentDate)),
    [currentDate]
  );
  const soilDaysAgo = useMemo(
    () => (soilReading ? getDaysAgo(soilReading.recordedAt, currentDate) : null),
    [soilReading, currentDate]
  );
  const activePath = location.pathname === '/' ? '/dashboard' : location.pathname;
  const showDashboard = activePath !== '/reminders' && activePath !== '/calendar';
  const showReminders = activePath === '/reminders';
  const showCalendar = activePath === '/calendar';
  const weekendWeather: WeekendSummary | null = useMemo(
    () => (weatherData ? getWeekendSummary(weatherData, currentDate) : null),
    [weatherData, currentDate]
  );
  const groupedUpcomingTasks = useMemo(() => {
    const groups: { dateLabel: string; tasks: typeof upcomingTasks }[] = [];
    for (const task of upcomingTasks) {
      const label = formatDate(task.dueDate);
      const last = groups[groups.length - 1];
      if (last && last.dateLabel === label) {
        last.tasks.push(task);
      } else {
        groups.push({ dateLabel: label, tasks: [task] });
      }
    }
    return groups;
  }, [upcomingTasks]);
  const currentFridayKey = useMemo(() => getFridayKey(currentDate), [currentDate]);
  const visibleSmartTasks = useMemo(
    () => smartTasks.filter((t) => !dismissedSmartTasks.has(t)),
    [smartTasks, dismissedSmartTasks]
  );

  useEffect(() => onServiceWorkerUpdateReady(() => setUpdateReady(true)), []);
  useEffect(() => {
    setTodos((currentTodos) => {
      const updated = createDueAutoTasks(currentTodos, soilReading, currentDate);
      if (updated !== currentTodos) {
        writeTodos(updated);
        return updated;
      }
      return currentTodos;
    });
  }, [currentDate, soilReading]);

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

  useEffect(() => {
    const apiKey = import.meta.env.VITE_CLAUDE_API_KEY as string | undefined;
    if (!apiKey) return;

    setDismissedSmartTasks(loadDismissedSmartTasks(currentFridayKey));
    setSmartTasksLoading(true);
    setSmartTasksError(false);

    const ctx: SmartTaskContext = {
      currentDate,
      frostLabel: frost.label,
      frostDaysUntil: frost.daysUntil,
      soilTemperatureF: soilReading ? soilReading.temperatureF : null,
      weekendWeather: weekendWeather
        ? {
            days: weekendWeather.days.map((d) => ({
              label: d.label,
              high: d.high,
              low: d.low,
              precipProbabilityMax: d.precipProbabilityMax,
              precipSum: d.precipSum,
              peakWindGust: d.peakWindGust
            })),
            suggestion: weekendWeather.suggestion
          }
        : null,
      existingTodos: todos.map((t) => stripTaskPrefix(t.text))
    };

    generateSmartTasks(ctx, currentDate)
      .then((tasks) => {
        setSmartTasks(tasks);
        setSmartTasksLoading(false);
      })
      .catch((err: unknown) => {
        console.error('[SmartTasks] Failed to generate tasks:', err);
        setSmartTasksError(true);
        setSmartTasksLoading(false);
      });
  }, [currentFridayKey]); // eslint-disable-line react-hooks/exhaustive-deps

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

  const completeTodo = (id: string) => {
    const updated = todos.filter((item) => item.id !== id);
    setTodos(updated);
    writeTodos(updated);
  };

  const dismissSmartTaskItem = (task: string) => {
    setDismissedSmartTasks(dismissSmartTask(currentFridayKey, task, dismissedSmartTasks));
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
              <p className="count-label">{frost.label}</p>
              <p className="count-value">{frost.daysUntil} days</p>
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

            {smartTasksLoading && (
              <p className="smart-tasks-loading">Generating suggestions...</p>
            )}

            {!smartTasksLoading && smartTasksError && (
              <p className="smart-tasks-loading">Unable to load AI suggestions right now.</p>
            )}

            {!smartTasksLoading && !smartTasksError && visibleSmartTasks.length > 0 && (
              <ul className="smart-tasks-list" aria-label="AI-suggested tasks" aria-live="polite">
                {visibleSmartTasks.map((task) => (
                  <li key={task} className="smart-task-item">
                    <button
                      type="button"
                      className="smart-task-toggle"
                      onClick={() => dismissSmartTaskItem(task)}
                      aria-label={`Mark as done: ${task}`}
                    >
                      <span>{SMART_PREFIX}{task}</span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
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
        <section className="upcoming-card" aria-label="Upcoming tasks">
          {groupedUpcomingTasks.map((group) => (
            <div key={group.dateLabel} className="upcoming-group">
              <h2 className="upcoming-group-header">{group.dateLabel}</h2>
              <ul className="upcoming-list">
                {group.tasks.map((task) => (
                  <li key={`${task.key}-${task.dueDate.toISOString()}`} className="upcoming-item">
                    <div>
                      <p className="upcoming-text">{formatUpcomingTitle(task)}</p>
                      <p className="upcoming-rule">{formatUpcomingRule(task)}</p>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          ))}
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
        </nav>
      </div>
    </main>
  );
}
