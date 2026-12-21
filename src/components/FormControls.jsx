import React from 'react';
import { IconX } from './CatIllustrations.jsx';

export function FieldFeedback({ state, message }) {
  if (!message) return null;
  const color =
    state === 'valid'
      ? 'text-[#059669] dark:text-[#34D399]'
      : 'text-[#B91C1C] dark:text-[#F87171]';
  return <p className={`text-[11px] font-bold mt-1 px-2 ${color}`}>{message}</p>;
}

export function inputBorderClass(hasValue, isValid) {
  if (!hasValue) {
    return 'border-[#14171F]/25 dark:border-[#F7EFE1]/20 focus:border-[#032B8D] dark:focus:border-[#F7EFE1]';
  }
  return isValid
    ? 'border-[#059669] dark:border-[#34D399] focus:border-[#059669]'
    : 'border-[#B91C1C] dark:border-[#F87171] focus:border-[#B91C1C]';
}

export function ModalShell({ title, subtitle, onClose, children }) {
  return (
    <div className="fixed inset-0 z-50 bg-[#14171F]/50 dark:bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-md rounded-3xl bg-[#F7EFE1] dark:bg-[#1A1A1E] border border-[#14171F]/25 dark:border-[#F7EFE1]/15 p-6 shadow-2xl space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h3 className="text-xl font-extrabold">{title}</h3>
            {subtitle && (
              <p className="text-xs text-[#14171F]/65 dark:text-[#F7EFE1]/65">{subtitle}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-full hover:bg-[#14171F]/10 dark:hover:bg-[#F7EFE1]/10"
            aria-label="Close modal"
          >
            <IconX className="w-5 h-5" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}
