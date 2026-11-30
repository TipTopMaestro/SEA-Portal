import React from 'react';
import { Inbox } from 'lucide-react';

const EmptyState = ({
  icon: _icon = Inbox,
  title = 'No records found',
  description = 'There are no active entries matching your current filters or criteria.',
  actionLabel,
  onAction,
}) => {
  const Icon = _icon;
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white p-6 text-center shadow-2xs sm:p-10">
      <div className="mb-4 rounded-full border border-slate-200 bg-slate-50 p-3 text-slate-400 sm:p-4">
        <Icon className="h-7 w-7 sm:h-8 sm:w-8" />
      </div>
      <h4 className="text-base font-semibold text-slate-800 font-display">
        {title}
      </h4>
      <p className="mt-1 mb-5 max-w-sm text-sm text-slate-500">
        {description}
      </p>
      {actionLabel && onAction && (
        <button
          onClick={onAction}
          className="inline-flex min-h-10 items-center justify-center rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 px-4 py-2 text-xs font-semibold uppercase tracking-wider text-white shadow-sm shadow-blue-500/20 transition-all hover:from-blue-500 hover:to-indigo-500 cursor-pointer"
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
};

export default EmptyState;
