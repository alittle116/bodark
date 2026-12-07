import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  KEYS,
  SoilPh,
  SoilTemp,
  loadCompleted,
  loadPlants,
  loadReminders,
  loadSkipped,
  loadSoilPh,
  loadSoilTemp,
  loadTodos,
  loadYearlyTasks,
  usePersistent,
} from './storage';
import { PlantType } from './plants';
import { Completions, ScheduledItem, Skipped, YearlyTask, buildSchedule, effectiveWeekend, followUpMessage, stripPrefix } from './tasks';
import { addDays, nearestFriday, startOfDay, upcomingFriday } from './dates';

export type FollowUpToast = { key: string; taskId: string; message: string };

export function useAppData() {
  const [today, setToday] = useState(() => startOfDay(new Date()));
  const [todos, setTodos] = usePersistent(KEYS.todos, loadTodos);
  const [reminders, setReminders] = usePersistent(KEYS.reminders, loadReminders);
  const [plants, setPlants] = usePersistent(KEYS.plantTypes, loadPlants);
  const [yearly, setYearly] = usePersistent(KEYS.yearlyTasks, loadYearlyTasks);
  const [completed, setCompleted] = usePersistent<Completions>(KEYS.completed, loadCompleted);
  const [skipped, setSkipped] = usePersistent<Skipped>(KEYS.skipped, loadSkipped);
  const [soilTemp, setSoilTemp] = usePersistent<SoilTemp | null>(KEYS.soilTemp, loadSoilTemp);
  const [soilPh, setSoilPh] = usePersistent<SoilPh | null>(KEYS.soilPh, loadSoilPh);
  const [toast, setToast] = useState<FollowUpToast | null>(null);

  // Roll the date over at midnight, and when the app comes back to the foreground.
  useEffect(() => {
    const refresh = () => setToday((prev) => {
      const now = startOfDay(new Date());
      return now.getTime() === prev.getTime() ? prev : now;
    });
    const onVisible = () => document.visibilityState === 'visible' && refresh();
    document.addEventListener('visibilitychange', onVisible);
    const id = window.setInterval(refresh, 60_000);
    return () => {
      document.removeEventListener('visibilitychange', onVisible);
      window.clearInterval(id);
    };
  }, []);

  useEffect(() => {
    if (!toast) return;
    const id = window.setTimeout(() => setToast(null), 10_000);
    return () => window.clearTimeout(id);
  }, [toast]);

  const schedule = useMemo(() => buildSchedule(plants, yearly, completed, skipped, today), [plants, yearly, completed, skipped, today]);
  const friday = useMemo(() => upcomingFriday(today), [today]);
  const weekendItems = useMemo(
    () => schedule.filter((i) => effectiveWeekend(i, today)?.getTime() === friday.getTime()),
    [schedule, today, friday]
  );

  const markDone = useCallback(
    (item: ScheduledItem) => {
      const now = new Date();
      setCompleted((prev) => ({ ...prev, [item.key]: now.toISOString() }));
      if (item.source === 'yearly' && item.yearlyTaskId) {
        const task = yearly.find((t) => t.id === item.yearlyTaskId);
        if (task?.followUp) {
          const due = nearestFriday(addDays(startOfDay(now), task.followUp.weeks * 7));
          setToast({ key: item.key, taskId: task.id, message: followUpMessage(task.followUp.name, due) });
        }
      }
    },
    [setCompleted, yearly]
  );

  const undoDone = useCallback(
    (key: string) => {
      setCompleted((prev) => {
        const next = { ...prev };
        delete next[key];
        return next;
      });
      setToast(null);
    },
    [setCompleted]
  );

  const skipItem = useCallback((item: ScheduledItem) => setSkipped((prev) => ({ ...prev, [item.key]: true })), [setSkipped]);

  const addReminder = useCallback(
    (text: string) => {
      const clean = stripPrefix(text.trim());
      if (clean) setReminders((prev) => [...prev, { id: crypto.randomUUID(), text: clean }]);
    },
    [setReminders]
  );

  const startReminder = useCallback(
    (id: string) => {
      const found = reminders.find((r) => r.id === id);
      if (!found) return;
      setReminders((prev) => prev.filter((r) => r.id !== id));
      setTodos((prev) => [...prev, { id: crypto.randomUUID(), text: stripPrefix(found.text), createdAt: Date.now() }]);
    },
    [reminders, setReminders, setTodos]
  );

  const deleteReminder = useCallback((id: string) => setReminders((prev) => prev.filter((r) => r.id !== id)), [setReminders]);
  const removeTodo = useCallback((id: string) => setTodos((prev) => prev.filter((t) => t.id !== id)), [setTodos]);

  const savePlant = useCallback(
    (plant: PlantType) =>
      setPlants((prev) => (prev.some((p) => p.id === plant.id) ? prev.map((p) => (p.id === plant.id ? plant : p)) : [...prev, plant])),
    [setPlants]
  );
  const deletePlant = useCallback((id: string) => setPlants((prev) => prev.filter((p) => p.id !== id)), [setPlants]);

  const saveYearly = useCallback(
    (task: YearlyTask) =>
      setYearly((prev) => (prev.some((t) => t.id === task.id) ? prev.map((t) => (t.id === task.id ? task : t)) : [...prev, task])),
    [setYearly]
  );
  const deleteYearly = useCallback((id: string) => setYearly((prev) => prev.filter((t) => t.id !== id)), [setYearly]);

  return {
    today,
    friday,
    todos,
    reminders,
    plants,
    yearly,
    schedule,
    weekendItems,
    soilTemp,
    soilPh,
    toast,
    setToast,
    setSoilTemp,
    setSoilPh,
    markDone,
    undoDone,
    skipItem,
    addReminder,
    startReminder,
    deleteReminder,
    removeTodo,
    savePlant,
    deletePlant,
    saveYearly,
    deleteYearly,
  };
}

export type AppData = ReturnType<typeof useAppData>;
