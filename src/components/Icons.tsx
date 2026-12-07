import { ReactNode } from 'react';

type IconProps = { size?: number; className?: string };

function Svg({ size = 24, className, children }: IconProps & { children: ReactNode }) {
  return (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {children}
    </svg>
  );
}

export const DashboardIcon = (p: IconProps) => (
  <Svg {...p}>
    <rect x="3" y="3" width="7" height="7" rx="1" />
    <rect x="14" y="3" width="7" height="7" rx="1" />
    <rect x="14" y="14" width="7" height="7" rx="1" />
    <rect x="3" y="14" width="7" height="7" rx="1" />
  </Svg>
);
export const BellIcon = (p: IconProps) => (
  <Svg {...p}>
    <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" />
    <path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" />
  </Svg>
);
export const CalendarIcon = (p: IconProps) => (
  <Svg {...p}>
    <path d="M8 2v4M16 2v4" />
    <rect x="3" y="4" width="18" height="18" rx="2" />
    <path d="M3 10h18" />
  </Svg>
);
export const SproutIcon = (p: IconProps) => (
  <Svg {...p}>
    <path d="M7 20h10M10 20c5.5-2.5.8-6.4 3-10" />
    <path d="M9.5 9.4c1.1.8 1.8 2.2 2.3 3.7-2 .4-3.5.4-4.8-.3-1.2-.6-2.3-1.9-3-4.2 2.8-.5 4.4 0 5.5.8z" />
    <path d="M14.1 6a7 7 0 0 0-1.1 4c1.9-.1 3.3-.6 4.3-1.4 1-1 1.6-2.3 1.7-4.6-2.7.1-4 1-4.9 2z" />
  </Svg>
);
export const NotesIcon = (p: IconProps) => (
  <Svg {...p}>
    <path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7z" />
    <path d="M14 2v4a2 2 0 0 0 2 2h4M10 9H8M16 13H8M16 17H8" />
  </Svg>
);
export const WrenchIcon = (p: IconProps) => (
  <Svg {...p}>
    <path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94z" />
  </Svg>
);
export const CheckIcon = (p: IconProps) => (
  <Svg {...p}>
    <path d="M20 6 9 17l-5-5" />
  </Svg>
);
export const TrashIcon = (p: IconProps) => (
  <Svg {...p}>
    <path d="M3 6h18M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2M10 11v6M14 11v6" />
  </Svg>
);
export const CloseIcon = (p: IconProps) => (
  <Svg {...p}>
    <path d="M18 6 6 18M6 6l12 12" />
  </Svg>
);
export const ChevronRightIcon = (p: IconProps) => (
  <Svg {...p}>
    <path d="m9 18 6-6-6-6" />
  </Svg>
);

/** Scalloped circle, like the surface of a hedge apple (Osage orange). */
export function HedgeApple({ size = 30 }: { size?: number }) {
  const points: string[] = [];
  const steps = 72;
  for (let i = 0; i < steps; i++) {
    const a = (i / steps) * Math.PI * 2;
    const r = 12.5 + 1.1 * Math.sin(a * 10);
    points.push(`${(15 + r * Math.cos(a)).toFixed(2)},${(15 + r * Math.sin(a)).toFixed(2)}`);
  }
  return (
    <svg width={size} height={size} viewBox="0 0 30 30" aria-hidden="true">
      <polygon points={points.join(' ')} fill="var(--chartreuse)" stroke="var(--ink)" strokeWidth="1.25" strokeLinejoin="round" />
      <path d="M9 11c2-2 4-2 6 0M15 9c2 1 3 3 3 5M11 17c2 2 5 2 7 0M20 16c1 1 1 3 0 4M8 15c1 1 1 2 0 3" fill="none" stroke="var(--ink)" strokeWidth="1" strokeLinecap="round" />
    </svg>
  );
}

/** Line-drawn frost crystal, shown while counting down to last frost. */
export function FrostCrystal({ size = 50 }: { size?: number }) {
  const cx = 25;
  const cy = 25;
  const lines: string[] = [];
  for (const deg of [90, 30, 150]) {
    const a = (deg * Math.PI) / 180;
    const dx = Math.cos(a);
    const dy = Math.sin(a);
    lines.push(`M${cx - dx * 22},${cy - dy * 22}L${cx + dx * 22},${cy + dy * 22}`);
    for (const sign of [1, -1]) {
      for (const t of [0.45, 0.75]) {
        const bx = cx + sign * dx * 22 * t;
        const by = cy + sign * dy * 22 * t;
        for (const off of [40, -40]) {
          const b = a + (sign === 1 ? Math.PI : 0) + (off * Math.PI) / 180;
          const len = 22 * (t === 0.45 ? 0.3 : 0.2);
          lines.push(`M${bx.toFixed(2)},${by.toFixed(2)}L${(bx + Math.cos(b) * len).toFixed(2)},${(by + Math.sin(b) * len).toFixed(2)}`);
        }
      }
    }
  }
  return (
    <svg width={size} height={size} viewBox="0 0 50 50" aria-hidden="true">
      <path d={lines.join('')} fill="none" stroke="var(--ink)" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}

/** Line-drawn sun, shown while counting down to first frost. */
export function Sun({ size = 50 }: { size?: number }) {
  const rays: string[] = [];
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    rays.push(`M${(25 + Math.cos(a) * 15).toFixed(2)},${(25 + Math.sin(a) * 15).toFixed(2)}L${(25 + Math.cos(a) * 22).toFixed(2)},${(25 + Math.sin(a) * 22).toFixed(2)}`);
  }
  return (
    <svg width={size} height={size} viewBox="0 0 50 50" aria-hidden="true">
      <circle cx="25" cy="25" r="10" fill="var(--chartreuse)" stroke="var(--ink)" strokeWidth="1.5" />
      <path d={rays.join('')} fill="none" stroke="var(--ink)" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}
