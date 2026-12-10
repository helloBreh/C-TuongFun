'use client';

import React from 'react';
import { VI } from '@/i18n/vi';
import { AppIcon, ScallopedCookieBadge } from './ExpressiveShapes';

export interface RulesModalProps {
  readonly open: boolean;
  readonly onClose: () => void;
}

export function RulesModal({ open, onClose }: RulesModalProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4 backdrop-blur-md m3-medium:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="rules-modal-title"
    >
      <div className="m3-scroll max-h-[85vh] w-full max-w-2xl animate-expressive-pop overflow-y-auto rounded-[28px] bg-surface-container-high p-6 shadow-m3-toolbar m3-medium:p-7">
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

          <button
            type="button"
            onClick={onClose}
            className="m3-press-morph rounded-full bg-primary px-5 py-2 text-xs font-bold text-on-primary shadow-sm hover:brightness-105"
          >
            {VI.rulesModal.close}
          </button>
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
