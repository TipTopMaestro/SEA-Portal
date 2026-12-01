import React from 'react';
import RoleBadge from './RoleBadge';

const PageHeader = ({ title, description, role, actions }) => (
  <div className="flex min-w-0 flex-col gap-3 border-b border-slate-200 pb-4 md:flex-row md:items-end md:justify-between md:gap-4">
    <div className="min-w-0 flex-1">
      {role && (
        <div className="mb-1">
          <RoleBadge role={role} size="xs" />
        </div>
      )}
      <h1 className="break-words text-2xl font-extrabold tracking-tight text-slate-900 font-display sm:text-3xl">
        {title}
      </h1>
      {description && (
        <p className="mt-1 max-w-2xl text-sm text-slate-500">
          {description}
        </p>
      )}
    </div>
    {actions && (
      <div className="page-header-actions flex w-full min-w-0 flex-1 flex-wrap items-center gap-2 md:justify-end">
        {actions}
      </div>
    )}
  </div>
);

export default PageHeader;
