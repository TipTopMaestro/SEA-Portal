import React from 'react';

const StatStrip = ({ stats = [] }) => (
  <div className={`glass grid min-w-0 grid-cols-2 gap-y-5 rounded-2xl p-4 stat-strip sm:p-5 ${stats.length >= 4 ? 'lg:grid-cols-4' : 'lg:grid-cols-3'}`}>
    {stats.map(({ label, value, unit, icon: Icon }) => (
      <div key={label} className="flex min-w-0 flex-col items-center px-2 text-center sm:px-4">
        {Icon && <Icon className="w-5 h-5 text-blue-700 mb-2" />}
        <span className="text-[10px] font-mono uppercase tracking-wider text-slate-500">{label}</span>
        <span className="text-3xl font-bold text-white mt-1 tabular-nums">{value}</span>
        {unit && <span className="text-[11px] text-slate-500">{unit}</span>}
      </div>
    ))}
  </div>
);

export default StatStrip;