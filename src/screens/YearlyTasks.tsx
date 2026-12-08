import { FormEvent, useState } from 'react';
import { AppData } from '../lib/useAppData';
import { ActionsRow, Packet, PacketTab } from '../components/Packet';
import { ChevronRightIcon } from '../components/Icons';
import { Segmented } from '../components/Segmented';
import { Anchor, Direction, YearlyTask, describeTiming, yearlyTaskDue } from '../lib/tasks';
import { addDays, nearestFriday, shortDate, upcomingFriday, weekendRange } from '../lib/dates';

export function YearlyTasks({ data, go }: { data: AppData; go: (to: string) => void }) {
  return (
    <>
      <a href="#/calendar" className="back-link" onClick={(e) => { e.preventDefault(); go('/calendar'); }}>
        ← Calendar
      </a>
      <ActionsRow status={`${data.yearly.length} yearly ${data.yearly.length === 1 ? 'task' : 'tasks'}`}>
        <button type="button" className="btn outline" onClick={() => go('/calendar/yearly/new')}>Add task</button>
      </ActionsRow>
      <Packet label="Yearly tasks">
        {data.yearly.length === 0 ? (
          <p className="empty">No yearly tasks yet.</p>
        ) : (
          <ul className="plain-list">
            {data.yearly.map((t) => (
              <li key={t.id}>
                <button type="button" className="list-button" onClick={() => go(`/calendar/yearly/${t.id}`)}>
                  <span className="list-button-text">
                    <span className="list-name">{t.name}</span>
                    <span className="list-rule">{describeTiming(t)}</span>
                    {t.followUp ? (
                      <span className="list-rule">Then: {t.followUp.name}, {t.followUp.weeks === 1 ? '1 week' : `${t.followUp.weeks} weeks`} later</span>
                    ) : null}
                  </span>
                  <ChevronRightIcon size={22} className="chevron" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </Packet>
    </>
  );
}

export function YearlyTaskForm({ data, taskId, go }: { data: AppData; taskId: string | null; go: (to: string) => void }) {
  const existing = taskId && taskId !== 'new' ? data.yearly.find((t) => t.id === taskId) : undefined;
  const [name, setName] = useState(existing?.name ?? '');
  const [weeks, setWeeks] = useState(String(existing?.weeks ?? 3));
  const [direction, setDirection] = useState<Direction>(existing?.direction ?? 'before');
  const [anchor, setAnchor] = useState<Anchor>(existing?.anchor ?? 'last');
  const [followName, setFollowName] = useState(existing?.followUp?.name ?? '');
  const [followWeeks, setFollowWeeks] = useState(String(existing?.followUp?.weeks ?? 4));

  const w = Math.max(0, parseInt(weeks, 10) || 0);
  const fw = Math.max(1, parseInt(followWeeks, 10) || 1);
  const draft = { weeks: w, direction, anchor };

  // Show the next time this task will come up.
  const thisYear = data.today.getFullYear();
  const friday = upcomingFriday(data.today);
  const firstDue = yearlyTaskDue(draft, thisYear);
  const due = firstDue >= friday ? firstDue : yearlyTaskDue(draft, thisYear + 1);
  const followDue = nearestFriday(addDays(due, fw * 7));

  const anchorLabel = anchor === 'last' ? 'last' : 'first';
  const anchorDate = anchor === 'last' ? 'Apr 25' : 'Oct 26';

  const save = (e: FormEvent) => {
    e.preventDefault();
    const clean = name.trim();
    if (!clean) return;
    const task: YearlyTask = {
      id: existing?.id ?? crypto.randomUUID(),
      name: clean,
      weeks: w,
      direction,
      anchor,
      followUp: followName.trim() ? { name: followName.trim(), weeks: fw } : null,
      soilMinF: existing?.soilMinF,
    };
    data.saveYearly(task);
    go('/calendar/yearly');
  };

  return (
    <form onSubmit={save}>
      <ActionsRow status={existing ? 'Editing task' : 'New task'}>
        <button type="button" className="btn outline" onClick={() => go('/calendar/yearly')}>Cancel</button>
        <button type="submit" className="btn primary">Save</button>
      </ActionsRow>
      <Packet className="form-packet" label="Yearly task">
        <div className="name-block">
          <h2 className="plant-name">{existing ? 'Edit yearly task' : 'New yearly task'}</h2>
          <label className="sr-only" htmlFor="yt-name">Task name</label>
          <input id="yt-name" className="input" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Lay silage tarp on weedy beds" required autoFocus={!existing} />
        </div>

        <PacketTab left="Timing" right="Repeats every year" />
        <div className="form-field">
          <label htmlFor="yt-weeks">Weeks</label>
          <input id="yt-weeks" className="input" type="number" inputMode="numeric" min={0} value={weeks} onChange={(e) => setWeeks(e.target.value)} />
        </div>
        <div className="form-field">
          <span className="field-label">Before or after</span>
          <Segmented<Direction> label="Before or after" value={direction} onChange={setDirection} options={[{ value: 'before', label: 'Before' }, { value: 'after', label: 'After' }]} />
        </div>
        <div className="form-field">
          <span className="field-label">Frost</span>
          <Segmented<Anchor> label="Frost" value={anchor} onChange={setAnchor} options={[{ value: 'last', label: 'Last frost' }, { value: 'first', label: 'First frost' }]} />
        </div>
        <div className="form-field">
          <span className="field-label">Scheduled for</span>
          <p className="field-value">Weekend of {weekendRange(due)}</p>
          <p className="field-note">Based on average {anchorLabel} frost, {anchorDate}</p>
        </div>

        <PacketTab left="Follow-up" right="Optional" />
        <div className="form-field">
          <label htmlFor="yt-follow">Then do this task</label>
          <input id="yt-follow" className="input" value={followName} onChange={(e) => setFollowName(e.target.value)} placeholder="e.g. Lift the silage tarp" />
        </div>
        {followName.trim() ? (
          <>
            <div className="form-field">
              <label htmlFor="yt-follow-weeks">Weeks later</label>
              <input id="yt-follow-weeks" className="input" type="number" inputMode="numeric" min={1} value={followWeeks} onChange={(e) => setFollowWeeks(e.target.value)} />
            </div>
            <div className="form-field">
              <span className="field-label">Follow-up for</span>
              <p className="field-value">Weekend of {weekendRange(followDue)}</p>
              <p className="field-note">{fw === 1 ? '1 week' : `${fw} weeks`} after the {shortDate(due)} to {shortDate(addDays(due, 2))} task, or after you mark it done</p>
            </div>
          </>
        ) : null}
        {existing ? (
          <div className="form-field">
            <button
              type="button"
              className="btn danger block"
              onClick={() => {
                data.deleteYearly(existing.id);
                go('/calendar/yearly');
              }}
            >
              Delete task
            </button>
          </div>
        ) : null}
      </Packet>
    </form>
  );
}
