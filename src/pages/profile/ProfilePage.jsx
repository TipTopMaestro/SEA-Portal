import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import RoleBadge from '../../components/common/RoleBadge';
import StatusBadge from '../../components/common/StatusBadge';
import { LogOut } from 'lucide-react';

const ProfilePage = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  if (!user) return null;

  const handleLogout = () => {
    logout();
    navigate('/login', { replace: true });
  };

  const details = [
    { label: 'Email', value: user.email },
    { label: 'Student ID', value: user.studentId },
    { label: 'Program', value: user.program },
    { label: 'Year level', value: user.yearLevel },
    { label: 'Academy title', value: user.title },
    { label: 'Discord', value: user.discord },
    { label: 'Primary game', value: user.primaryGame },
    { label: 'Member since', value: user.joinedDate },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 font-display tracking-tight">
          My Profile
        </h1>
        <p className="mt-1 text-xs sm:text-sm text-slate-500">
          View your account and academy information.
        </p>
      </div>

      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
        <div className="flex flex-col gap-4 border-b border-slate-100 pb-5 sm:flex-row sm:items-center">
          <img
            src={user.avatar || `https://api.dicebear.com/7.x/bottts/svg?seed=${user.ign}`}
            alt=""
            className="h-20 w-20 rounded-2xl border border-slate-200 bg-slate-100 object-cover"
          />
          <div className="min-w-0 flex-1">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              {user.ign ? `In-game name: ${user.ign}` : 'Academy account'}
            </p>
            <h2 className="mt-1 break-words text-xl font-bold text-slate-900 font-display">
              {user.name}
            </h2>
            <div className="mt-2">
              <RoleBadge role={user.role} size="sm" />
            </div>
          </div>
        </div>

        <dl className="grid grid-cols-1 gap-x-8 gap-y-5 pt-5 sm:grid-cols-2">
          {details.map(({ label, value }) => (
            <div key={label} className="min-w-0">
              <dt className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                {label}
              </dt>
              <dd className="mt-1 break-words text-sm font-medium text-slate-800">
                {value || 'Not provided'}
              </dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="text-sm font-bold uppercase tracking-wider text-slate-800 font-display">
              Account Status
            </h2>
            <div className="mt-4 flex flex-wrap gap-3">
              <div className="space-y-1">
                <span className="block text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                  Account
                </span>
                <StatusBadge status={user.accountStatus || 'approved'} />
              </div>
              <div className="space-y-1">
                <span className="block text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                  Membership dues
                </span>
                <StatusBadge status={user.duesStatus || 'unpaid'} />
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-semibold uppercase tracking-wider text-rose-700 transition-colors hover:bg-rose-100"
          >
            <LogOut className="h-4 w-4" />
            Sign Out
          </button>
        </div>
      </section>
    </div>
  );
};

export default ProfilePage;
