import { FormEvent, PointerEvent, useEffect, useMemo, useState } from 'react';
import { activateServiceWorkerUpdate, onServiceWorkerUpdateReady } from './swUpdate';

type Todo = {
  id: string;
  text: string;
  completed: boolean;
};

const STORAGE_KEY = 'bodark.todos.v1';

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

function getFrostTarget(todayInput = new Date()): { label: string; targetDate: Date; daysUntil: number } {
  const today = new Date(todayInput.getFullYear(), todayInput.getMonth(), todayInput.getDate());
  const year = today.getFullYear();

  const avgLastFrost = new Date(year, 3, 25);
  const avgFirstFrost = new Date(year, 9, 26);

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

export default function App() {
  const [todos, setTodos] = useState<Todo[]>(() => readTodos());
  const [newTodo, setNewTodo] = useState('');
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [updateReady, setUpdateReady] = useState(false);

  const frost = useMemo(() => getFrostTarget(), []);

  useEffect(() => onServiceWorkerUpdateReady(() => setUpdateReady(true)), []);

  const addTodo = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmed = newTodo.trim();
    if (!trimmed) return;

    const updated = [
      ...todos,
      {
        id: crypto.randomUUID(),
        text: trimmed,
        completed: false
      }
    ];

    setTodos(updated);
    writeTodos(updated);
    setNewTodo('');
  };

  const toggleTodo = (id: string) => {
    const updated = todos.map((item) =>
      item.id === id ? { ...item, completed: !item.completed } : item
    );
    setTodos(updated);
    writeTodos(updated);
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
        <h1>Bodark App</h1>
        <p className="subtitle">Cincinnati, OH planting tracker</p>
      </header>

      <section className="card frost-card" aria-label="Frost countdown widget">
        <h2>Frost Countdown</h2>
        <p className="count-label">{frost.label}</p>
        <p className="count-value">{frost.daysUntil} days</p>
        <p className="target-date">Target date: {formatDate(frost.targetDate)}</p>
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
              className={`todo-item ${todo.completed ? 'done' : ''} ${draggingId === todo.id ? 'dragging' : ''}`}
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
                onClick={() => toggleTodo(todo.id)}
                aria-pressed={todo.completed}
              >
                <span>{todo.text}</span>
              </button>
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}
