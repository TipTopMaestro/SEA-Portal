import React from 'react';

const StatStrip = ({ stats = [], singleRow = false }) => (
  <div className={`glass grid min-w-0 rounded-2xl p-3 stat-strip sm:p-5 ${singleRow ? 'grid-cols-3' : `grid-cols-2 gap-y-5 ${stats.length >= 4 ? 'lg:grid-cols-4' : 'lg:grid-cols-3'}`}`}>
    {stats.map(({ label, value, unit, icon: Icon }) => (
      <div key={label} className={`flex min-w-0 flex-col items-center text-center ${singleRow ? 'min-h-24 justify-center px-1 sm:min-h-0 sm:px-4' : 'px-2 sm:px-4'}`}>
        {Icon && <Icon className={`hidden shrink-0 text-blue-700 sm:block ${singleRow ? 'mb-1 h-4 w-4 sm:mb-2 sm:h-5 sm:w-5' : 'mb-2 h-5 w-5'}`} />}
        <span className={`text-slate-500 ${singleRow ? 'flex min-h-8 items-center justify-center text-[11px] font-semibold leading-tight sm:min-h-0 sm:text-xs' : 'font-mono text-[11px] uppercase tracking-wide sm:text-xs'}`}>{label}</span>
        <span className={`mt-1 font-bold text-white tabular-nums ${singleRow ? 'text-2xl leading-none sm:text-3xl' : 'text-3xl'}`}>{value}</span>
        {unit && <span className={`text-slate-500 ${singleRow ? 'mt-1 min-h-3 text-[10px] leading-tight sm:text-[11px]' : 'text-[11px]'}`}>{unit}</span>}
      </div>
    ))}
  </div>
);

export default StatStrip;