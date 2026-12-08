import { BellIcon, CalendarIcon, DashboardIcon, NotesIcon, SproutIcon } from './Icons';

const TABS = [
  { path: '/dashboard', label: 'Dashboard', Icon: DashboardIcon },
  { path: '/reminders', label: 'Reminders', Icon: BellIcon },
  { path: '/calendar', label: 'Calendar', Icon: CalendarIcon },
  { path: '/plants', label: 'Plants', Icon: SproutIcon },
  { path: '/notes', label: 'Notes', Icon: NotesIcon },
];

export function TabBar({ active, onNavigate }: { active: string; onNavigate: (to: string) => void }) {
  return (
    <nav className="tab-bar" aria-label="Main sections">
      {TABS.map(({ path, label, Icon }) => {
        const isActive = active === path || active.startsWith(`${path}/`);
        return (
          <a
            key={path}
            href={`#${path}`}
            className={`tab ${isActive ? 'active' : ''}`}
            aria-current={isActive ? 'page' : undefined}
            onClick={(e) => {
              e.preventDefault();
              onNavigate(path);
            }}
          >
            <Icon size={24} />
            <span className="tab-label">{label}</span>
          </a>
        );
      })}
    </nav>
  );
}
