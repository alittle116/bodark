import { FormEvent, useState } from 'react';
import { AppData } from '../lib/useAppData';
import { Packet, PacketTab } from '../components/Packet';
import { stripPrefix } from '../lib/tasks';

export function Reminders({ data }: { data: AppData }) {
  const [text, setText] = useState('');
  const submit = (e: FormEvent) => {
    e.preventDefault();
    data.addReminder(text);
    setText('');
  };
  return (
    <>
      <Packet label="Add a reminder">
        <PacketTab left="Add a reminder" />
        <form className="inline-form" onSubmit={submit}>
          <label className="sr-only" htmlFor="reminder-input">Reminder</label>
          <input id="reminder-input" className="input" value={text} onChange={(e) => setText(e.target.value)} placeholder="Type a reminder" autoComplete="off" />
          <button type="submit" className="btn primary">Add</button>
        </form>
      </Packet>

      <Packet label="Reminders">
        <PacketTab left="Reminders" right="Start moves one to this weekend" />
        {data.reminders.length === 0 ? (
          <p className="empty">No reminders yet.</p>
        ) : (
          <ul className="plain-list">
            {data.reminders.map((r) => (
              <li key={r.id} className="reminder-row">
                <span className="reminder-text">{stripPrefix(r.text)}</span>
                <button type="button" className="btn outline" aria-label={`Start ${stripPrefix(r.text)} this weekend`} onClick={() => data.startReminder(r.id)}>
                  Start
                </button>
              </li>
            ))}
          </ul>
        )}
      </Packet>
    </>
  );
}
