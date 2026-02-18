import { FormEvent, PointerEvent, useEffect, useMemo, useState } from 'react';
import { activateServiceWorkerUpdate, onServiceWorkerUpdateReady } from './swUpdate';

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

type AutoTaskDefinition = {
  key: string;
  text: string;
  offsetDays: number;
};

type AutoTaskState = Record<string, true>;
type UpcomingTask = {
  text: string;
  dueDate: Date;
};
type SoilTemperatureReading = {
  temperatureF: number;
  recordedAt: string;
};

const AUTO_TASK_DEFINITIONS: AutoTaskDefinition[] = [
  { key: 'before-4w-lay-silage-tarps', text: 'Lay silage tarps on new beds', offsetDays: -28 },
  {
    key: 'before-3w-apply-compost',
    text: 'Apply compost to uncovered beds',
    offsetDays: -21
  },
  {
    key: 'before-2w-install-trellises',
    text: 'Install trellises (before planting)',
    offsetDays: -14
  },
  { key: 'before-1w-remove-tarps', text: 'Remove tarps', offsetDays: -7 },
  { key: 'before-1w-top-dress-compost', text: 'Top-dress compost', offsetDays: -7 },
  { key: 'on-last-frost-transplant-brassicas', text: 'Transplant brassicas', offsetDays: 0 },
  { key: 'after-1w-transplant-tomatoes', text: 'Transplant tomatoes', offsetDays: 7 },
  { key: 'after-1w-transplant-peppers', text: 'Transplant peppers', offsetDays: 7 },
  { key: 'after-1w-transplant-zucchini', text: 'Transplant zucchini', offsetDays: 7 }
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

function getSeasonYear(today: Date): number {
  const currentYear = today.getFullYear();
  const firstFrostThisYear = new Date(currentYear, AVG_FIRST_FROST_MONTH, AVG_FIRST_FROST_DAY);
  return today >= firstFrostThisYear ? currentYear + 1 : currentYear;
}

function createDueAutoTasks(existingTodos: Todo[], todayInput = new Date()): Todo[] {
  const today = startOfDay(todayInput);
  const seasonYear = getSeasonYear(today);
  const createdState = readAutoTaskState();

  const newTodos: Todo[] = [];
  const nextCreatedState: AutoTaskState = { ...createdState };

  for (const definition of AUTO_TASK_DEFINITIONS) {
    const dueDate = getTaskDueDate(seasonYear, definition.offsetDays);
    const stateKey = `${seasonYear}:${definition.key}`;
    const alreadyCreated = createdState[stateKey] === true;
    const taskExists = existingTodos.some((todo) => todo.text === definition.text);

    if (!alreadyCreated && today >= dueDate && !taskExists) {
      newTodos.push({
        id: crypto.randomUUID(),
        text: definition.text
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

function getUpcomingTasks(todayInput = new Date()): UpcomingTask[] {
  const today = startOfDay(todayInput);
  const seasonYear = getSeasonYear(today);

  const collectForSeason = (year: number): UpcomingTask[] => {
    return AUTO_TASK_DEFINITIONS
      .map((definition) => ({
        text: definition.text,
        dueDate: getTaskDueDate(year, definition.offsetDays)
      }))
      .filter((task) => task.dueDate > today)
      .sort((a, b) => a.dueDate.getTime() - b.dueDate.getTime());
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

export default function App() {
  const [todos, setTodos] = useState<Todo[]>(() => readTodos());
  const [reminders, setReminders] = useState<Reminder[]>(() => readReminders());
  const [newTodo, setNewTodo] = useState('');
  const [newReminder, setNewReminder] = useState('');
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [updateReady, setUpdateReady] = useState(false);
  const [currentDate, setCurrentDate] = useState<Date>(() => startOfDay(new Date()));
  const [soilReading, setSoilReading] = useState<SoilTemperatureReading | null>(() =>
    readSoilTemperatureReading()
  );
  const [soilInput, setSoilInput] = useState('');

  const frost = useMemo(() => getFrostTarget(currentDate), [currentDate]);
  const upcomingTasks = useMemo(() => getUpcomingTasks(currentDate), [currentDate]);
  const soilDaysAgo = useMemo(
    () => (soilReading ? getDaysAgo(soilReading.recordedAt, currentDate) : null),
    [soilReading, currentDate]
  );

  useEffect(() => onServiceWorkerUpdateReady(() => setUpdateReady(true)), []);
  useEffect(() => {
    setTodos((currentTodos) => {
      const updated = createDueAutoTasks(currentTodos, currentDate);
      if (updated !== currentTodos) {
        writeTodos(updated);
        return updated;
      }
      return currentTodos;
    });
  }, [currentDate]);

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

  const addTodo = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmed = newTodo.trim();
    if (!trimmed) return;

    const updated = [
      ...todos,
      {
        id: crypto.randomUUID(),
        text: trimmed
      }
    ];

    setTodos(updated);
    writeTodos(updated);
    setNewTodo('');
  };

  const addReminder = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmed = newReminder.trim();
    if (!trimmed) return;

    const updated = [
      ...reminders,
      {
        id: crypto.randomUUID(),
        text: trimmed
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
        text: reminder.text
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
        <section className="update-banner" role="status" aria-live="polite">
          <p>A new version is ready.</p>
          <button
            type="button"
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

      <section className="card frost-card" aria-label="Frost countdown widget">
        <h2>Frost Countdown</h2>
        <p className="count-label">{frost.label}</p>
        <p className="count-value">{frost.daysUntil} days</p>
        <p className="target-date">Target date: {formatDate(frost.targetDate)}</p>
      </section>

      <section className="card reminders-card" aria-label="Reminders backlog">
        <h2>Reminders</h2>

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
          <button type="submit">Add</button>
        </form>

        <ul className="reminders-list" aria-live="polite">
          {reminders.length === 0 && <li className="empty">No reminders yet.</li>}
          {reminders.map((reminder) => (
            <li key={reminder.id} className="reminder-item">
              <span className="reminder-text">{reminder.text}</span>
              <button
                type="button"
                className="reminder-promote"
                aria-label={`Add ${reminder.text} to Garden Todo`}
                onClick={() => promoteReminderToTodo(reminder.id)}
              >
                +
              </button>
            </li>
          ))}
        </ul>
      </section>

      <section className="card todo-card" aria-label="Todo list">
        <h2>Garden Todo</h2>

        <form onSubmit={addTodo} className="todo-form">
          <label htmlFor="todo-input" className="sr-only">
            Add todo
          </label>
          <input
            id="todo-input"
            type="text"
            value={newTodo}
            onChange={(event) => setNewTodo(event.target.value)}
            placeholder="Add a task"
            autoComplete="off"
          />
          <button type="submit">Add</button>
        </form>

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

      <section className="card soil-card" aria-label="Soil temperature tracker">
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
            placeholder="Enter soil temp (F)"
          />
          <button type="submit">Save</button>
        </form>

        {soilReading ? (
          <div className="soil-reading">
            <p className="soil-temp-value">{soilReading.temperatureF.toFixed(1)} F</p>
            <p className="soil-meta">Recorded {soilDaysAgo} day{soilDaysAgo === 1 ? '' : 's'} ago</p>
          </div>
        ) : (
          <p className="empty">No soil temperature saved yet.</p>
        )}
      </section>

      <section className="card upcoming-card" aria-label="Upcoming tasks">
        <h2>Upcoming Tasks</h2>
        <ul className="upcoming-list">
          {upcomingTasks.map((task) => (
            <li key={`${task.text}-${task.dueDate.toISOString()}`} className="upcoming-item">
              <span className="upcoming-text">{task.text}</span>
              <span className="upcoming-date">{formatDate(task.dueDate)}</span>
            </li>
          ))}
        </ul>
      </section>

      <p className="app-version-footer">Version {APP_VERSION}</p>
    </main>
  );
}
