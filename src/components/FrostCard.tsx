import { Packet } from './Packet';
import { FrostCrystal, Sun } from './Icons';
import { dayOfYear, daysInYear, firstFrost, frostCountdown, lastFrost, shortDate, weeksAndDays } from '../lib/dates';

export function FrostCard({ today }: { today: Date }) {
  const frost = frostCountdown(today);
  const year = today.getFullYear();
  const total = daysInYear(year);
  const pct = (d: Date) => `${(dayOfYear(d) / total) * 100}%`;
  const last = lastFrost(year);
  const first = firstFrost(year);
  const months = Array.from({ length: 12 }, (_, m) => new Date(year, m, 1));

  return (
    <Packet className="frost" label="Frost countdown">
      <div className="frost-top">
        <p className="zone">Zone 6b</p>
        <div className="frost-art">{frost.kind === 'last' ? <FrostCrystal /> : <Sun />}</div>
      </div>
      <p className="frost-days">
        <span className="stat-large">{frost.daysUntil}</span>
        <span className="frost-unit">days until {frost.kind} frost</span>
      </p>

      <div className="ruler" role="img" aria-label={`Growing season runs from ${shortDate(last)} to ${shortDate(first)}. Today is ${shortDate(today)}.`}>
        <div className="ruler-track">
          <span className="ruler-season" style={{ left: pct(last), width: `calc(${pct(first)} - ${pct(last)})` }} />
          {months.map((m) => (
            <span key={m.getMonth()} className="ruler-tick" style={{ left: pct(m) }} />
          ))}
          <span className="ruler-today" style={{ left: pct(today) }}>
            <span className="ruler-today-label">Today</span>
          </span>
        </div>
        <span className="ruler-label" style={{ left: pct(last) }}>Last frost {shortDate(last)}</span>
        <span className="ruler-label" style={{ left: pct(first) }}>First frost {shortDate(first)}</span>
      </div>

      <dl className="fields">
        <div className="field-row">
          <dt>Weeks and days</dt>
          <dd>{weeksAndDays(frost.daysUntil)}</dd>
        </div>
      </dl>
    </Packet>
  );
}
