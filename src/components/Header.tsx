import { HedgeApple } from './Icons';
import { longDate } from '../lib/dates';

export function Header({ today }: { today: Date }) {
  return (
    <header className="app-header">
      <h1 className="wordmark">Bodark Farm</h1>
      <div className="ornament" aria-hidden="true">
        <span className="ornament-rule" />
        <HedgeApple size={30} />
        <span className="ornament-rule" />
      </div>
      <p className="header-date">{longDate(today)}</p>
    </header>
  );
}
