import React from 'react';
import { Shield, ShieldCheck, Gamepad2, Coins, User } from 'lucide-react';

const RoleBadge = ({ role, size = 'sm', showIcon = true }) => {
  const configs = {
    admin: {
      label: 'Administrator',
      icon: ShieldCheck,
      classes: 'bg-rose-50 text-rose-700 border-rose-200',
      iconColor: 'text-rose-600',
    },
    executive: {
      label: 'Executive Officer',
      icon: Shield,
      classes: 'bg-purple-50 text-purple-700 border-purple-200',
      iconColor: 'text-purple-600',
    },
    game_manager: {
      label: 'Game Manager',
      icon: Gamepad2,
      classes: 'bg-blue-50 text-blue-700 border-blue-200',
      iconColor: 'text-blue-600',
    },
    evaluator: {
      label: 'Assigned Evaluator',
      icon: Gamepad2,
      classes: 'bg-cyan-50 text-cyan-700 border-cyan-200',
      iconColor: 'text-cyan-600',
    },
    finance_officer: {
      label: 'Finance Officer',
      icon: Coins,
      classes: 'bg-emerald-50 text-emerald-700 border-emerald-200',
      iconColor: 'text-emerald-600',
    },
    member: {
      label: 'Academy Member',
      icon: User,
      classes: 'bg-slate-100 text-slate-700 border-slate-200',
      iconColor: 'text-slate-500',
    },
  };

  const config = configs[role] || configs.member;
  const Icon = config.icon;

  const sizeClasses = {
    xs: 'text-[10px] px-2 py-0.5 gap-1',
    sm: 'text-xs px-2.5 py-1 gap-1.5',
    md: 'text-sm px-3 py-1.5 gap-2',
    lg: 'text-base px-4 py-2 gap-2.5 font-semibold',
  }[size];

  return (
    <span
      className={`inline-flex max-w-full items-center rounded-full border font-display font-semibold uppercase leading-tight tracking-wider shadow-xs ${config.classes} ${sizeClasses}`}
    >
      {showIcon && (
        <Icon className={`${size === 'xs' ? 'h-3 w-3' : 'h-3.5 w-3.5'} shrink-0 ${config.iconColor}`} />
      )}
      <span className="min-w-0 break-words">{config.label}</span>
    </span>
  );
};

export default RoleBadge;
