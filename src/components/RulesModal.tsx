'use client';

import React from 'react';
import { VI } from '@/i18n/vi';

export interface RulesModalProps {
  readonly open: boolean;
  readonly onClose: () => void;
}

export function RulesModal({ open, onClose }: RulesModalProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="rules-modal-title"
    >
      <div className="max-h-[85vh] w-full max-w-xl overflow-y-auto rounded-lg border border-border bg-surface p-6 shadow-2xl">
        <div className="mb-4 flex items-center justify-between border-b border-border pb-3">
          <h2 id="rules-modal-title" className="font-display text-xl font-bold text-on-surface">
            {VI.rulesModal.title}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-md bg-surface-alt px-3 py-1.5 text-sm font-medium text-on-surface hover:opacity-85"
          >
            {VI.rulesModal.close}
          </button>
        </div>

        <div className="space-y-4">
          {VI.rulesModal.sections.map((section) => (
            <div key={section.heading} className="rounded-md border border-border bg-surface-alt/70 p-3.5">
              <h3 className="text-sm font-bold text-accent">{section.heading}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-on-surface">{section.body}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
