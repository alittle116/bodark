import { SproutIcon, WrenchIcon } from './Icons';
import { SwipeRow } from './SwipeRow';

export function TaskRow({
  name,
  kind,
  note,
  onDone,
  onDelete,
}: {
  name: string;
  kind: 'manual' | 'automated';
  note?: string;
  onDone: () => void;
  onDelete: () => void;
}) {
  return (
    <li className="task-li">
      <SwipeRow name={name} onDone={onDone} onDelete={onDelete}>
        <div className="task-row">
          <div className="task-text">
            <span className="task-name">{name}</span>
            {note ? <span className="task-note">{note}</span> : null}
          </div>
          <span className={`task-icon ${kind}`} aria-label={kind === 'manual' ? 'Manual task' : 'Automated task'} role="img">
            {kind === 'manual' ? <WrenchIcon size={22} /> : <SproutIcon size={22} />}
          </span>
        </div>
      </SwipeRow>
    </li>
  );
}
