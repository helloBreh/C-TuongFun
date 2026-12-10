'use client';

import React from 'react';

/**
 * Tạo đường dẫn SVG cho hình Scalloped Cookie 12 cánh đặc trưng của thư viện
 * 35 hình khối Material 3 Expressive (dùng có chủ đích cho ấn triện, huy hiệu thắng và loader).
 */
function buildScallopedCookiePath(
  cx: number,
  cy: number,
  outerR: number,
  innerR: number,
  lobes: number,
): string {
  const totalPoints = lobes * 2;
  const pts: Array<{ readonly x: number; readonly y: number }> = [];
  for (let i = 0; i < totalPoints; i += 1) {
    const angle = (i * Math.PI) / lobes - Math.PI / 2;
    const r = i % 2 === 0 ? outerR : innerR;
    pts.push({
      x: cx + Math.cos(angle) * r,
      y: cy + Math.sin(angle) * r,
    });
  }

  let d = '';
  for (let i = 0; i < totalPoints; i += 1) {
    const curr = pts[i]!;
    const next = pts[(i + 1) % totalPoints]!;
    const midX = (curr.x + next.x) / 2;
    const midY = (curr.y + next.y) / 2;
    if (i === 0) {
      const prev = pts[totalPoints - 1]!;
      const startX = (prev.x + curr.x) / 2;
      const startY = (prev.y + curr.y) / 2;
      d += `M ${startX.toFixed(2)} ${startY.toFixed(2)} `;
    }
    d += `Q ${curr.x.toFixed(2)} ${curr.y.toFixed(2)} ${midX.toFixed(2)} ${midY.toFixed(2)} `;
  }
  return `${d}Z`;
}

const COOKIE_12_PATH = buildScallopedCookiePath(50, 50, 48, 41, 12);
const COOKIE_8_PATH = buildScallopedCookiePath(50, 50, 47, 37, 8);

/** Huy hiệu Scalloped Cookie 12 cánh M3 Expressive */
export function ScallopedCookieBadge({
  children,
  className = 'h-11 w-11',
  fillClass = 'fill-primary',
}: {
  readonly children: React.ReactNode;
  readonly className?: string;
  readonly fillClass?: string;
}) {
  return (
    <div className={`relative inline-flex items-center justify-center ${className}`}>
      <svg viewBox="0 0 100 100" className="absolute inset-0 h-full w-full" aria-hidden="true">
        <path d={COOKIE_12_PATH} className={fillClass} />
      </svg>
      <span className="relative z-10 flex items-center justify-center">{children}</span>
    </div>
  );
}

/** Biểu tượng tải xoay biến hình đặc trưng Material 3 Expressive */
export function ExpressiveLoader({
  className = 'h-5 w-5',
  label = 'Đang xử lý…',
}: {
  readonly className?: string;
  readonly label?: string;
}) {
  return (
    <span className={`inline-flex items-center justify-center ${className}`} role="status" aria-label={label}>
      <svg
        viewBox="0 0 100 100"
        className="h-full w-full animate-expressive-spin"
        aria-hidden="true"
      >
        <path d={COOKIE_8_PATH} className="fill-tertiary" />
        <circle cx="50" cy="50" r="16" className="fill-surface-container-high" />
      </svg>
    </span>
  );
}

export type AppIconName =
  | 'board'
  | 'match'
  | 'chat'
  | 'palette'
  | 'rules'
  | 'hint'
  | 'undo'
  | 'flip'
  | 'sun'
  | 'moon'
  | 'plus'
  | 'chevronDown'
  | 'menu'
  | 'menuOpen'
  | 'close'
  | 'send'
  | 'check'
  | 'mystery'
  | 'volumeOn'
  | 'volumeOff'
  | 'focus'
  | 'skipStart'
  | 'stepBack'
  | 'stepForward'
  | 'skipEnd'
  | 'trophy';

export function AppIcon({
  name,
  className = 'h-5 w-5',
}: {
  readonly name: AppIconName;
  readonly className?: string;
}) {
  const common = {
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.9,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    className,
    'aria-hidden': true as const,
  };

  switch (name) {
    case 'board':
      return (
        <svg {...common}>
          <rect x="3" y="3" width="18" height="18" rx="4" />
          <line x1="9" y1="3" x2="9" y2="21" />
          <line x1="15" y1="3" x2="15" y2="21" />
          <line x1="3" y1="12" x2="21" y2="12" />
        </svg>
      );
    case 'match':
      return (
        <svg {...common}>
          <path d="M8 6h13M8 12h13M8 18h13" />
          <circle cx="4" cy="6" r="1.2" fill="currentColor" stroke="none" />
          <circle cx="4" cy="12" r="1.2" fill="currentColor" stroke="none" />
          <circle cx="4" cy="18" r="1.2" fill="currentColor" stroke="none" />
        </svg>
      );
    case 'chat':
      return (
        <svg {...common}>
          <path d="M5 18.5V7a3 3 0 0 1 3-3h8a3 3 0 0 1 3 3v6a3 3 0 0 1-3 3H9.5L5 19.5z" />
          <line x1="8.5" y1="8.5" x2="15.5" y2="8.5" />
          <line x1="8.5" y1="12" x2="13" y2="12" />
        </svg>
      );
    case 'palette':
      return (
        <svg {...common}>
          <path d="M12 3a9 9 0 1 0 0 18h1.5a2.5 2.5 0 0 0 0-5H13a2 2 0 0 1-2-2v-.2A2.2 2.2 0 0 1 13.2 11.5H16a5 5 0 0 0 5-5A3.5 3.5 0 0 0 17.5 3z" />
          <circle cx="7.5" cy="10.5" r="1" fill="currentColor" stroke="none" />
          <circle cx="10.5" cy="7.5" r="1" fill="currentColor" stroke="none" />
          <circle cx="15" cy="7.5" r="1" fill="currentColor" stroke="none" />
        </svg>
      );
    case 'rules':
      return (
        <svg {...common}>
          <path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v16.5H6.5A2.5 2.5 0 0 0 4 22z" />
          <path d="M4 5.5V20" />
          <line x1="8.5" y1="8" x2="16" y2="8" />
          <line x1="8.5" y1="12" x2="14" y2="12" />
        </svg>
      );
    case 'hint':
      return (
        <svg {...common}>
          <path d="M12 3l1.8 4.8L18.5 9.5l-4.7 1.7L12 16l-1.8-4.8-4.7-1.7 4.7-1.7L12 3z" />
          <path d="M18.5 15.5l.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8.8-2.2z" />
        </svg>
      );
    case 'undo':
      return (
        <svg {...common}>
          <path d="M9 14L4 9l5-5" />
          <path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11" />
        </svg>
      );
    case 'flip':
      return (
        <svg {...common}>
          <path d="M7 4v16M7 4l-3 3M7 4l3 3" />
          <path d="M17 20V4M17 20l-3-3M17 20l3-3" />
        </svg>
      );
    case 'sun':
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="4" />
          <path d="M12 2v2.5M12 19.5V22M4.9 4.9l1.8 1.8M17.3 17.3l1.8 1.8M2 12h2.5M19.5 12H22M4.9 19.1l1.8-1.8M17.3 6.7l1.8-1.8" />
        </svg>
      );
    case 'moon':
      return (
        <svg {...common}>
          <path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z" />
        </svg>
      );
    case 'plus':
      return (
        <svg {...common}>
          <path d="M12 5v14M5 12h14" />
        </svg>
      );
    case 'chevronDown':
      return (
        <svg {...common}>
          <path d="M6 9l6 6 6-6" />
        </svg>
      );
    case 'menu':
      return (
        <svg {...common}>
          <path d="M4 7h16M4 12h16M4 17h16" />
        </svg>
      );
    case 'menuOpen':
      return (
        <svg {...common}>
          <path d="M4 7h10M4 12h10M4 17h10" />
          <path d="M18 9l-3 3 3 3" />
        </svg>
      );
    case 'close':
      return (
        <svg {...common}>
          <path d="M6 6l12 12M18 6L6 18" />
        </svg>
      );
    case 'send':
      return (
        <svg {...common}>
          <path d="M4 12l16-7-4 15-4.5-5.5L4 12z" />
          <path d="M11.5 14.5L20 5" />
        </svg>
      );
    case 'check':
      return (
        <svg {...common}>
          <path d="M5 12.5l4.2 4.2L19 7" />
        </svg>
      );
    case 'mystery':
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="9" />
          <path d="M9.6 9.4a2.5 2.5 0 0 1 4.6 1.3c0 1.6-2.2 2-2.2 3.3" />
          <circle cx="12" cy="17.2" r="0.8" fill="currentColor" stroke="none" />
        </svg>
      );
    case 'volumeOn':
      return (
        <svg {...common}>
          <path d="M11 5L6 9H3v6h3l5 4V5z" />
          <path d="M15.5 8.5a5 5 0 0 1 0 7" />
          <path d="M18.5 6a8.5 8.5 0 0 1 0 12" />
        </svg>
      );
    case 'volumeOff':
      return (
        <svg {...common}>
          <path d="M11 5L6 9H3v6h3l5 4V5z" />
          <line x1="21" y1="9" x2="15" y2="15" />
          <line x1="15" y1="9" x2="21" y2="15" />
        </svg>
      );
    case 'focus':
      return (
        <svg {...common}>
          <path d="M4 9V5a1 1 0 0 1 1-1h4M20 9V5a1 1 0 0 0-1-1h-4M4 15v4a1 1 0 0 0 1 1h4M20 15v4a1 1 0 0 1-1 1h-4" />
        </svg>
      );
    case 'skipStart':
      return (
        <svg {...common}>
          <path d="M6 6v12" />
          <path d="M18 6l-8 6 8 6V6z" />
        </svg>
      );
    case 'stepBack':
      return (
        <svg {...common}>
          <path d="M15 6l-6 6 6 6" />
        </svg>
      );
    case 'stepForward':
      return (
        <svg {...common}>
          <path d="M9 6l6 6-6 6" />
        </svg>
      );
    case 'skipEnd':
      return (
        <svg {...common}>
          <path d="M18 6v12" />
          <path d="M6 6l8 6-8 6V6z" />
        </svg>
      );
    case 'trophy':
      return (
        <svg {...common}>
          <path d="M8 4h8v5a4 4 0 0 1-8 0V4z" />
          <path d="M8 6H5a2 2 0 0 0 0 4h3M16 6h3a2 2 0 0 1 0 4h-3" />
          <path d="M12 13v4M8 20h8M10 17h4" />
        </svg>
      );
  }
}
