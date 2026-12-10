'use client';

import React, { useCallback, useState } from 'react';

interface RippleInstance {
  readonly id: number;
  readonly x: number;
  readonly y: number;
  readonly size: number;
}

let rippleCounter = 0;

/**
 * Hook tạo sóng Ink Ripple chuẩn Material 3 lan tỏa đúng từ tọa độ con trỏ/ngón tay.
 */
export function useM3Ripple() {
  const [ripples, setRipples] = useState<readonly RippleInstance[]>([]);

  const triggerRipple = useCallback((event: React.PointerEvent<HTMLElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    const size = Math.max(rect.width, rect.height) * 2.2;
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;
    rippleCounter += 1;
    const id = rippleCounter;

    setRipples((prev) => [...prev.slice(-3), { id, x, y, size }]);
    window.setTimeout(() => {
      setRipples((prev) => prev.filter((r) => r.id !== id));
    }, 540);
  }, []);

  const rippleLayer = ripples.map((r) => (
    <span
      key={r.id}
      className="m3-ripple-wave"
      style={{
        left: `${r.x}px`,
        top: `${r.y}px`,
        width: `${r.size}px`,
        height: `${r.size}px`,
      }}
      aria-hidden="true"
    />
  ));

  return { triggerRipple, rippleLayer };
}

export type M3ButtonVariant =
  | 'filled'
  | 'tonal'
  | 'tertiary'
  | 'surface'
  | 'ghost';

export interface M3ButtonProps
  extends Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, 'type'> {
  readonly type?: 'button' | 'submit' | 'reset';
  readonly variant?: M3ButtonVariant;
}

const VARIANT_CLASSES: Readonly<Record<M3ButtonVariant, string>> = {
  filled:
    'bg-primary text-on-primary shadow-m3-fab hover:brightness-105',
  tonal:
    'bg-primary-container text-on-primary-container hover:brightness-105',
  tertiary:
    'bg-tertiary-container text-on-tertiary-container hover:brightness-105',
  surface:
    'bg-surface-container text-on-surface hover:bg-surface-container-highest',
  ghost:
    'bg-transparent text-on-surface-variant hover:bg-surface-container-high hover:text-on-surface',
};

/**
 * Nút bấm chuẩn Material 3 Expressive:
 * State Layer + Radial Ink Ripple từ điểm chạm + Spring Shape Morph khi nhấn.
 */
export const M3Button = React.forwardRef<HTMLButtonElement, M3ButtonProps>(
  function M3Button(
    {
      type = 'button',
      variant = 'surface',
      className = '',
      children,
      onPointerDown,
      disabled,
      ...rest
    },
    ref,
  ) {
    const { triggerRipple, rippleLayer } = useM3Ripple();

    const handlePointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
      if (!disabled) triggerRipple(e);
      onPointerDown?.(e);
    };

    return (
      <button
        ref={ref}
        type={type}
        disabled={disabled}
        onPointerDown={handlePointerDown}
        className={`m3-press-morph inline-flex items-center justify-center focus:outline-none focus-visible:ring-2 focus-visible:ring-tertiary disabled:cursor-not-allowed disabled:opacity-40 ${VARIANT_CLASSES[variant]} ${className}`}
        {...rest}
      >
        {rippleLayer}
        {children}
      </button>
    );
  },
);
