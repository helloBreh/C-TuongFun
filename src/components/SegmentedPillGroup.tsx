'use client';

import React from 'react';
import { AppIcon } from './ExpressiveShapes';
import { useM3Ripple } from './M3Button';

export interface SegmentedOption<T extends string> {
  readonly value: T;
  readonly label: string;
  readonly testId?: string;
}

export interface SegmentedPillGroupProps<T extends string> {
  readonly options: readonly SegmentedOption<T>[];
  readonly value: T;
  readonly onChange: (value: T) => void;
  readonly ariaLabel: string;
  readonly tone?: 'primary' | 'secondary' | 'tertiary';
  readonly size?: 'sm' | 'md';
}

const TONE_PILL_CLASSES: Readonly<Record<'primary' | 'secondary' | 'tertiary', string>> = {
  primary: 'bg-primary-container text-on-primary-container',
  secondary: 'bg-secondary-container text-on-secondary-container',
  tertiary: 'bg-tertiary-container text-on-tertiary-container',
};

const TONE_TEXT_CLASSES: Readonly<Record<'primary' | 'secondary' | 'tertiary', string>> = {
  primary: 'text-on-primary-container',
  secondary: 'text-on-secondary-container',
  tertiary: 'text-on-tertiary-container',
};

/**
 * Connected Button Group chuẩn Material 3 Expressive:
 * Viên thuốc nền active (Sliding Indicator) trượt vật lý bằng GPU translate3d theo spring!
 */
export function SegmentedPillGroup<T extends string>({
  options,
  value,
  onChange,
  ariaLabel,
  tone = 'secondary',
  size = 'md',
}: SegmentedPillGroupProps<T>) {
  const activeIndex = Math.max(
    0,
    options.findIndex((o) => o.value === value),
  );
  const count = Math.max(1, options.length);

  return (
    <div
      role="group"
      aria-label={ariaLabel}
      className="relative grid rounded-full bg-surface-container-high p-1 ring-1 ring-outline-variant/35"
      style={{ gridTemplateColumns: `repeat(${count}, minmax(0, 1fr))` }}
    >
      {/* Viên thuốc trượt mượt bằng GPU transform */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute bottom-1 top-1 rounded-full shadow-sm transition-transform duration-300 ease-spring-default ${TONE_PILL_CLASSES[tone]}`}
        style={{
          left: '4px',
          width: `calc((100% - 8px) / ${count})`,
          transform: `translate3d(${activeIndex * 100}%, 0, 0)`,
        }}
      />

      {options.map((option) => {
        const active = option.value === value;
        return (
          <SegmentedPillButton
            key={option.value}
            label={option.label}
            active={active}
            activeTextClass={TONE_TEXT_CLASSES[tone]}
            size={size}
            testId={option.testId}
            onClick={() => onChange(option.value)}
          />
        );
      })}
    </div>
  );
}

function SegmentedPillButton({
  label,
  active,
  activeTextClass,
  size,
  testId,
  onClick,
}: {
  readonly label: string;
  readonly active: boolean;
  readonly activeTextClass: string;
  readonly size: 'sm' | 'md';
  readonly testId?: string;
  readonly onClick: () => void;
}) {
  const { triggerRipple, rippleLayer } = useM3Ripple();
  return (
    <button
      type="button"
      data-testid={testId}
      aria-pressed={active}
      onPointerDown={triggerRipple}
      onClick={onClick}
      className={`relative z-10 overflow-hidden rounded-full font-bold transition-colors duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-tertiary ${
        size === 'sm' ? 'px-2.5 py-1 text-[11px]' : 'px-3 py-1.5 text-xs'
      } ${active ? activeTextClass : 'text-on-surface-variant hover:text-on-surface'}`}
    >
      {rippleLayer}
      <span className="relative z-10 truncate">{label}</span>
    </button>
  );
}

/**
 * Công tắc M3 Expressive Switch trượt spring kèm biểu tượng dấu tích bên trong nút trượt.
 */
export function M3Switch({
  checked,
  onChange,
  label,
}: {
  readonly checked: boolean;
  readonly onChange: (checked: boolean) => void;
  readonly label: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className="m3-press-morph flex w-full items-center justify-between gap-3 rounded-2xl bg-surface-container-low px-3.5 py-2.5 text-left text-xs font-medium text-on-surface-variant hover:bg-surface-container-highest/60 focus:outline-none focus-visible:ring-2 focus-visible:ring-tertiary"
    >
      <span>{label}</span>
      <span
        aria-hidden="true"
        className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full p-0.5 transition-colors duration-200 ${
          checked
            ? 'bg-primary'
            : 'bg-surface-container-highest ring-1 ring-outline/60'
        }`}
      >
        <span
          className={`flex h-5 w-5 items-center justify-center rounded-full shadow-sm transition-transform duration-300 ease-spring-fast ${
            checked
              ? 'translate-x-[22px] scale-110 bg-on-primary text-primary'
              : 'translate-x-0.5 bg-outline text-surface'
          }`}
        >
          {checked && <AppIcon name="check" className="h-3 w-3" />}
        </span>
      </span>
    </button>
  );
}
