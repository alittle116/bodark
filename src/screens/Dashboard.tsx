import { FormEvent, useState } from 'react';
import { AppData } from '../lib/useAppData';
import { FrostCard } from '../components/FrostCard';
import { Packet, PacketTab } from '../components/Packet';
import { TaskRow } from '../components/TaskRow';
import { SproutIcon, WrenchIcon } from '../components/Icons';
import { shortDate, weekendRange } from '../lib/dates';
import { stripPrefix } from '../lib/tasks';

function SoilPacket({
  title,
  value,
  recorded,
  placeholder,
  step,
  onSave,
  max,
}: {
  title: string;
  value: string | null;
  recorded: string | null;
  placeholder: string;
  step: string;
  max?: number;
  onSave: (n: number) => void;
}) {
  const [input, setInput] = useState('');
  const submit = (e: FormEvent) => {
    e.preventDefault();
    const n = Number.parseFloat(input);
    if (Number.isNaN(n)) return;
    onSave(n);
    setInput('');
  };
  return (
    <Packet className="soil" label={title}>
      <h2 className="packet-title">{title}</h2>
      {value ? (
        <>
          <p className="stat-medium soil-value">{value}</p>
          <p className="soil-meta">{recorded}</p>
        </>
      ) : (
        <p className="soil-meta">No reading yet</p>
      )}
      <form onSubmit={submit} className="soil-form">
        <label className="sr-only" htmlFor={`soil-${title}`}>{title}</label>
        <input id={`soil-${title}`} className="input" type="number" inputMode="decimal" step={step} min={0} max={max} placeholder={placeholder} value={input} onChange={(e) => setInput(e.target.value)} />
        <button type="submit" className="btn primary block">Update</button>
      </form>
    </Packet>
  );
}

export function Dashboard({ data }: { data: AppData }) {
  const { today, friday, weekendItems, todos, soilTemp, soilPh } = data;
  const empty = weekendItems.length === 0 && todos.length === 0;

  return (
    <>
      <FrostCard today={today} />

      <div className="soil-grid">
        <SoilPacket
          title="Soil temperature"
          value={soilTemp ? `${Math.round(soilTemp.temperatureF * 10) / 10}°F` : null}
          recorded={soilTemp ? `Recorded ${shortDate(new Date(soilTemp.recordedAt))}` : null}
          placeholder="Enter °F"
          step="0.1"
          onSave={(n) => data.setSoilTemp({ temperatureF: n, recordedAt: new Date().toISOString() })}
        />
        <SoilPacket
          title="Soil pH"
          value={soilPh ? soilPh.ph.toFixed(1) : null}
          recorded={soilPh ? `Recorded ${shortDate(new Date(soilPh.recordedAt))}` : null}
          placeholder="Enter pH"
          step="0.1"
          max={14}
          onSave={(n) => data.setSoilPh({ ph: n, recordedAt: new Date().toISOString() })}
        />
      </div>

      <Packet className="weekend" label="Weekend tasks">
        <PacketTab left="This weekend" right={weekendRange(friday)} />
        {empty ? (
          <p className="empty">Nothing scheduled this weekend.</p>
        ) : (
          <ul className="task-list">
            {weekendItems.map((item) => (
              <TaskRow
                key={item.key}
                name={item.name}
                kind="automated"
                onDone={() => data.markDone(item)}
                onDelete={() => data.skipItem(item)}
              />
            ))}
            {todos.map((todo) => (
              <TaskRow
                key={todo.id}
                name={stripPrefix(todo.text)}
                kind="manual"
                onDone={() => data.removeTodo(todo.id)}
                onDelete={() => data.removeTodo(todo.id)}
              />
            ))}
          </ul>
        )}
        <div className="legend" aria-hidden="true">
          <span className="legend-item manual"><WrenchIcon size={16} /> Manual</span>
          <span className="legend-item automated"><SproutIcon size={16} /> Automated</span>
        </div>
      </Packet>
    </>
  );
}
