'use client';

import React from 'react';
import { X } from 'lucide-react';

export function MobileSheet({
  open,
  onClose,
  title,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
}) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-end md:items-center justify-center bg-black/45 p-0 md:p-4">
      <div className="fixed inset-0" onClick={onClose} />
      <div className="relative z-10 w-full max-w-md bg-surface-container border-t md:border border-outline rounded-t-2xl md:rounded-md p-5 flex flex-col gap-4 max-h-[85vh] overflow-y-auto">
        <div className="flex items-center justify-between gap-3 pb-2 border-b border-outline">
          <h3 className="font-semibold text-base text-on-surface truncate">{title}</h3>
          <button
            type="button"
            aria-label="Close"
            onClick={onClose}
            className="inline-flex items-center justify-center w-9 h-9 rounded-full border border-outline text-on-surface shrink-0"
          >
            <X size={16} />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}
