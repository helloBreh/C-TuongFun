'use client';

import React, { useEffect, useState } from 'react';
import { VI } from '@/i18n/vi';
import { AppIcon, ScallopedCookieBadge } from './ExpressiveShapes';
import { M3Button } from './M3Button';

export interface RulesModalProps {
  readonly open: boolean;
  readonly onClose: () => void;
}

export function RulesModal({ open, onClose }: RulesModalProps) {
  const [rendered, setRendered] = useState(open);

  useEffect(() => {
    if (open) {
      setRendered(true);
      return;
    }
    const timer = window.setTimeout(() => setRendered(false), 190);
    return () => window.clearTimeout(timer);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!rendered) return null;

  return (
    <div
      className={`fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4 backdrop-blur-md m3-medium:p-6 ${
        open ? 'animate-backdrop-in' : 'animate-backdrop-out pointer-events-none'
      }`}
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="rules-modal-title"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={`m3-scroll max-h-[85vh] w-full max-w-2xl overflow-y-auto rounded-[28px] bg-surface-container-high p-6 shadow-m3-toolbar m3-medium:p-7 ${
          open ? 'animate-expressive-pop' : 'animate-expressive-pop-out'
        }`}
      >
        <div className="mb-5 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <ScallopedCookieBadge
              className="h-11 w-11 shrink-0"
              fillClass="fill-tertiary-container"
            >
              <AppIcon name="rules" className="h-5 w-5 text-on-tertiary-container" />
            </ScallopedCookieBadge>
            <h2
              id="rules-modal-title"
              className="font-display text-xl font-bold tracking-tight text-on-surface m3-medium:text-2xl"
            >
              {VI.rulesModal.title}
            </h2>
          </div>

          <M3Button
            variant="filled"
            onClick={onClose}
            className="rounded-full px-5 py-2 text-xs font-bold"
          >
            {VI.rulesModal.close}
          </M3Button>
        </div>

        <div className="grid grid-cols-1 gap-3.5 m3-medium:grid-cols-2">
          {VI.rulesModal.sections.map((section) => (
            <div
              key={section.heading}
              className="rounded-[22px] bg-surface-container p-4"
            >
              <h3 className="font-display text-sm font-bold text-tertiary">
                {section.heading}
              </h3>
              <p className="mt-2 text-[13px] leading-relaxed text-on-surface-variant">
                {section.body}
              </p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
