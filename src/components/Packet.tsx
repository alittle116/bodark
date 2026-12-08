import { ReactNode } from 'react';

/** Seed-packet frame: crimped top edge, single ink outline. */
export function Packet({ children, className = '', label }: { children: ReactNode; className?: string; label?: string }) {
  return (
    <section className={`packet ${className}`} aria-label={label}>
      <div className="packet-crimp" aria-hidden="true" />
      <div className="packet-body">{children}</div>
    </section>
  );
}

export function PacketTab({ left, right }: { left: ReactNode; right?: ReactNode }) {
  return (
    <div className="packet-tab">
      <h2 className="packet-tab-title">{left}</h2>
      {right ? <span className="packet-tab-note">{right}</span> : null}
    </div>
  );
}

export function ActionsRow({ status, children }: { status: ReactNode; children?: ReactNode }) {
  return (
    <div className="actions-row">
      <p className="actions-status">{status}</p>
      {children ? <div className="actions-buttons">{children}</div> : null}
    </div>
  );
}
