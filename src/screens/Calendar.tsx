import { AppData } from '../lib/useAppData';
import { ActionsRow, Packet, PacketTab } from '../components/Packet';
import { addDays, weekendRange } from '../lib/dates';
import { groupByWeekend } from '../lib/tasks';

export function Calendar({ data, go }: { data: AppData; go: (to: string) => void }) {
  const { today, friday } = data;
  const horizon = addDays(friday, 365);
  const groups = groupByWeekend(data.schedule, today).filter((g) => g.friday <= horizon);

  return (
    <>
      <ActionsRow status="Scheduled tasks">
        <button type="button" className="btn outline" onClick={() => go('/calendar/yearly')}>Yearly tasks</button>
      </ActionsRow>

      {groups.length === 0 && <p className="empty">Nothing scheduled yet.</p>}
      {groups.map((g) => (
        <Packet key={g.friday.getTime()} label={`Weekend of ${weekendRange(g.friday)}`}>
          <PacketTab left={weekendRange(g.friday)} right={g.friday.getTime() === friday.getTime() ? 'This weekend' : undefined} />
          <ul className="plain-list">
            {g.items.map((item) => (
              <li key={item.key} className="calendar-row">
                <span className="calendar-name">{item.name}</span>
                {item.note ? <span className="calendar-note">{item.note}</span> : null}
                {item.soilMinF !== undefined ? <span className="calendar-note">Or when soil reaches {item.soilMinF}°F</span> : null}
              </li>
            ))}
          </ul>
        </Packet>
      ))}
    </>
  );
}
