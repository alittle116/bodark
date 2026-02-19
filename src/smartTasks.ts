export const SMART_PREFIX = '✨ ';

const SMART_TASKS_CACHE_PREFIX = 'bodark.smart-tasks.';
const SMART_TASKS_DISMISSED_PREFIX = 'bodark.smart-tasks-dismissed.';

export type SmartTaskContext = {
  currentDate: Date;
  frostLabel: string;
  frostDaysUntil: number;
  soilTemperatureF: number | null;
  weekendWeather: {
    days: Array<{
      label: string;
      high: number | null;
      low: number | null;
      precipProbabilityMax: number | null;
      precipSum: number | null;
      peakWindGust: number | null;
    }>;
    suggestion: string;
  } | null;
  existingTodos: string[];
};

function toFridayKey(date: Date): string {
  const FRIDAY = 5;
  const d = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const day = d.getDay();
  const forwardDays = (FRIDAY - day + 7) % 7;
  const backwardDays = (day - FRIDAY + 7) % 7;

  let friday: Date;
  if (forwardDays === 0) {
    friday = d;
  } else if (forwardDays < backwardDays) {
    friday = new Date(d);
    friday.setDate(d.getDate() + forwardDays);
  } else {
    friday = new Date(d);
    friday.setDate(d.getDate() - backwardDays);
  }

  const y = friday.getFullYear();
  const m = String(friday.getMonth() + 1).padStart(2, '0');
  const dd = String(friday.getDate()).padStart(2, '0');
  return `${y}-${m}-${dd}`;
}

export function getFridayKey(date: Date): string {
  return toFridayKey(date);
}

function readSmartTasksCache(fridayKey: string): string[] | null {
  try {
    const raw = localStorage.getItem(SMART_TASKS_CACHE_PREFIX + fridayKey);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return null;
    const tasks = parsed.filter((item): item is string => typeof item === 'string');
    if (tasks.length === 0) return null;
    return tasks;
  } catch {
    return null;
  }
}

function writeSmartTasksCache(fridayKey: string, tasks: string[]): void {
  localStorage.setItem(SMART_TASKS_CACHE_PREFIX + fridayKey, JSON.stringify(tasks));
}

export function loadDismissedSmartTasks(fridayKey: string): Set<string> {
  try {
    const raw = localStorage.getItem(SMART_TASKS_DISMISSED_PREFIX + fridayKey);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return new Set();
    return new Set(parsed.filter((item): item is string => typeof item === 'string'));
  } catch {
    return new Set();
  }
}

function writeDismissedSmartTasks(fridayKey: string, dismissed: Set<string>): void {
  localStorage.setItem(
    SMART_TASKS_DISMISSED_PREFIX + fridayKey,
    JSON.stringify([...dismissed])
  );
}

export function dismissSmartTask(
  fridayKey: string,
  task: string,
  current: Set<string>
): Set<string> {
  const updated = new Set(current);
  updated.add(task);
  writeDismissedSmartTasks(fridayKey, updated);
  return updated;
}

function buildPrompt(ctx: SmartTaskContext): string {
  const month = ctx.currentDate.toLocaleString('en-US', { month: 'long' });
  const dateStr = ctx.currentDate.toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric'
  });

  const soilLine =
    ctx.soilTemperatureF !== null
      ? `Current soil temperature: ${ctx.soilTemperatureF.toFixed(1)} F`
      : 'Soil temperature: not recorded';

  const frostLine = `${ctx.frostLabel}: ${ctx.frostDaysUntil} days`;

  let weatherLines = 'Weekend weather: not available';
  if (ctx.weekendWeather) {
    const dayLines = ctx.weekendWeather.days.map((d) => {
      const high = d.high !== null ? `${Math.round(d.high)}F` : '--';
      const low = d.low !== null ? `${Math.round(d.low)}F` : '--';
      const precip =
        d.precipProbabilityMax !== null ? `${Math.round(d.precipProbabilityMax)}% chance rain` : '';
      const wind = d.peakWindGust !== null ? `${Math.round(d.peakWindGust)} mph gusts` : '';
      return `  ${d.label}: High ${high} / Low ${low}${precip ? ', ' + precip : ''}${wind ? ', ' + wind : ''}`;
    });
    weatherLines = `Weekend weather:\n${dayLines.join('\n')}\nPlan suggestion: ${ctx.weekendWeather.suggestion}`;
  }

  const todoLines =
    ctx.existingTodos.length > 0
      ? `Current week tasks already scheduled:\n${ctx.existingTodos.map((t) => `  - ${t}`).join('\n')}`
      : 'No tasks currently scheduled for the week.';

  return `You are a helpful gardening assistant for a small hobby farm in Georgetown, Ohio (USDA Zone 6a). Today is ${dateStr} (${month}).

Garden context:
- ${frostLine}
- ${soilLine}
- ${weatherLines}
- ${todoLines}

Based on this context, suggest exactly 3 practical, specific gardening tasks for this weekend. These should complement the existing tasks without duplicating them. Consider the weather, frost timeline, soil readiness, and seasonal timing.

Respond with exactly 3 tasks, one per line, no numbering, no bullet points, no extra commentary. Each task should be a concise action phrase (under 12 words). Example format:
Check germination on pepper seedlings started last week
Water deeply before forecasted dry spell this weekend
Harden off tomato transplants in afternoon sun`;
}

async function callClaude(prompt: string, apiKey: string): Promise<string[]> {
  const response = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': apiKey,
      'anthropic-version': '2023-06-01',
      'anthropic-dangerous-direct-browser-clients': 'true'
    },
    body: JSON.stringify({
      model: 'claude-haiku-4-5-20251001',
      max_tokens: 256,
      messages: [{ role: 'user', content: prompt }]
    })
  });

  if (!response.ok) {
    throw new Error(`Claude API error: ${response.status}`);
  }

  type ClaudeResponse = {
    content: Array<{ type: string; text: string }>;
  };
  const data = (await response.json()) as ClaudeResponse;
  const text = data.content.find((c) => c.type === 'text')?.text ?? '';

  const tasks = text
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line.length > 0)
    .slice(0, 3);

  if (tasks.length === 0) throw new Error('No tasks parsed from Claude response');
  return tasks;
}

export async function generateSmartTasks(
  ctx: SmartTaskContext,
  today: Date
): Promise<string[]> {
  const apiKey = import.meta.env.VITE_CLAUDE_API_KEY as string | undefined;
  if (!apiKey) throw new Error('VITE_CLAUDE_API_KEY not set');

  const fridayKey = toFridayKey(today);

  const cached = readSmartTasksCache(fridayKey);
  if (cached) return cached;

  const prompt = buildPrompt(ctx);
  const tasks = await callClaude(prompt, apiKey);

  writeSmartTasksCache(fridayKey, tasks);
  return tasks;
}
