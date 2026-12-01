import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { portalService } from '../services/portalService';
import RoleBadge from '../components/common/RoleBadge';
import seaLogo from '../assets/SEALOGO.jpg';
import {
  Menu,
  X,
  ChevronDown,
  Bell,
  CheckCheck,
  Sun,
  Moon,
} from 'lucide-react';

const Navbar = ({ toggleMobileSidebar, isMobileOpen }) => {
  const { user, role, switchRole, ROLES } = useAuth();
  const { theme, setTheme } = useTheme();
  const [roleMenuOpen, setRoleMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const loadNotifications = useCallback(() => {
    setNotifications(portalService.getNotificationsForUser(user));
  }, [user]);

  useEffect(() => {
    loadNotifications();
    window.addEventListener('nexus_notifications_updated', loadNotifications);
    return () => window.removeEventListener('nexus_notifications_updated', loadNotifications);
  }, [loadNotifications]);

  const unreadCount = notifications.filter((n) => !n.read).length;

  const roleOptions = [
    { role: ROLES.ADMIN, label: 'Administrator', desc: 'Account approvals, edits, deactivation, roles' },
    { role: ROLES.EXECUTIVE, label: 'Executive Officer', desc: 'HR oversight, final sign-offs, org audits' },
    { role: ROLES.GAME_MANAGER, label: 'Game Manager', desc: 'Tryout scoring, attendance QR scan' },
    { role: ROLES.EVALUATOR, label: 'Assigned Evaluator', desc: 'Evaluate applicants and sessions assigned to you' },
    { role: ROLES.FINANCE_OFFICER, label: 'Finance Officer', desc: 'Dues verification, inflows, disbursements' },
    { role: ROLES.MEMBER, label: 'Academy Member', desc: 'Student QR pass, dues status, apply' },
  ];

  return (
    <header className="app-header sticky top-0 z-30 flex h-16 items-center justify-between gap-2 border-b border-slate-200 bg-white/95 px-2 shadow-xs backdrop-blur-md sm:px-6">
      {/* Left: Mobile hamburger & Brand */}
      <div className="flex items-center gap-1.5 sm:gap-3">
        <button
          onClick={toggleMobileSidebar}
          className="lg:hidden shrink-0 p-1.5 sm:p-2 rounded-lg text-slate-500 hover:text-slate-800 hover:bg-slate-100 focus:outline-none"
          aria-label="Toggle Navigation"
        >
          {isMobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>

        <Link to="/dashboard" className="flex items-center gap-1.5 sm:gap-2.5 group">
          <div className="hidden min-[380px]:flex shrink-0 w-9 h-9 rounded-lg bg-white border border-slate-200 p-0 shadow-xs group-hover:border-blue-300 group-hover:shadow-blue-500/10 transition-all items-center justify-center overflow-hidden">
            <img src={seaLogo} alt="DNSC Logo" className="w-full h-full object-contain group-hover:scale-105 transition-transform rounded-lg" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-extrabold text-sm sm:text-lg text-slate-900 font-display tracking-wider">
                <span className="text-blue-600">SEA</span>Portal
              </span>
              <span className="hidden md:inline-block text-[10px] uppercase font-mono px-1.5 py-0.5 rounded bg-blue-50 text-blue-700 border border-blue-200 font-bold">
                DNSC ESPORTS
              </span>
            </div>
            <p className="text-[10px] text-slate-500 tracking-tight hidden md:block">
              DNSC Student Esports Academy Portal
            </p>
          </div>
        </Link>
      </div>

      {/* Right: Notifications + Quick Role Switcher + User Info + Logout */}
      <div className="flex items-center gap-1.5 sm:gap-3">
        <button
          type="button"
          onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
          className="rounded-xl border border-slate-200 bg-slate-50 p-2 text-slate-600 transition-colors hover:bg-slate-100"
          aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
          title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
        >
          {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
        </button>

        {/* In-App Notifications Bell */}
        <div className="sm:relative">
          <button
            onClick={() => setNotifOpen(!notifOpen)}
            className="relative p-2 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-600 transition-all cursor-pointer"
            title="Notifications"
          >
            <Bell className="w-4 h-4" />
            {unreadCount > 0 && (
              <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-rose-600 text-white text-[10px] font-bold flex items-center justify-center">
                {unreadCount}
              </span>
            )}
          </button>

          {notifOpen && (
            <>
              <div className="fixed inset-0 z-40" onClick={() => setNotifOpen(false)} />
              <div className="ui-popover absolute inset-x-2 top-full z-50 mt-2 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl sm:left-auto sm:right-0 sm:w-80">
                <div className="px-4 py-2.5 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2 bg-slate-50">
                  <span className="text-xs font-bold text-slate-800 font-display uppercase tracking-wider">
                    Notifications ({unreadCount} unread)
                  </span>
                  {unreadCount > 0 && (
                    <button
                      onClick={() => portalService.markAllNotificationsRead(user)}
                      className="text-[11px] text-blue-600 hover:text-blue-700 font-semibold inline-flex items-center gap-1 cursor-pointer"
                    >
                      <CheckCheck className="w-3.5 h-3.5" />
                      <span>Mark all read</span>
                    </button>
                  )}
                </div>
                <div className="max-h-[min(18rem,calc(100dvh-9rem))] overflow-y-auto divide-y divide-slate-100">
                  {notifications.length === 0 ? (
                    <div className="p-5 text-center text-xs text-slate-400">
                      No notifications yet.
                    </div>
                  ) : (
                    notifications.slice(0, 12).map((n) => (
                      <button
                        key={n.id}
                        onClick={() => portalService.markNotificationRead(n.id)}
                        className={`w-full text-left px-4 py-3 hover:bg-slate-50 transition-colors cursor-pointer ${
                          !n.read ? 'bg-blue-50/50' : ''
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold text-slate-900 font-display">
                            {n.title}
                          </span>
                          {!n.read && <span className="w-2 h-2 rounded-full bg-blue-600 shrink-0" />}
                        </div>
                        <p className="text-[11px] text-slate-600 mt-0.5 leading-snug">
                          {n.message}
                        </p>
                        <span className="text-[10px] font-mono text-slate-400 block mt-1">
                          {n.timestamp}
                        </span>
                      </button>
                    ))
                  )}
                </div>
              </div>
            </>
          )}
        </div>

        {/* Fast Role Switcher */}
        <div className="sm:relative">
          <button
            onClick={() => setRoleMenuOpen(!roleMenuOpen)}
            className="flex items-center gap-1 px-1.5 py-1.5 sm:gap-2 sm:px-3 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200 text-xs text-slate-700 transition-all focus:outline-none focus:ring-2 focus:ring-blue-500/30 shadow-xs cursor-pointer"
            title="Switch RBAC Role to test different permissions"
          >
            <div className="flex items-center gap-1.5">
              <span className="hidden sm:inline text-slate-500 font-medium text-[11px]">Clearance:</span>
              <RoleBadge role={role} size="xs" showIcon={false} />
            </div>
            <ChevronDown className="w-3.5 h-3.5 shrink-0 text-slate-400" />
          </button>

          {roleMenuOpen && (
            <>
              <div
                className="fixed inset-0 z-40"
                onClick={() => setRoleMenuOpen(false)}
              />
              <div className="ui-popover absolute inset-x-2 top-full z-50 mt-2 max-h-[calc(100dvh-5rem)] overflow-y-auto rounded-2xl border border-slate-200 bg-white p-2 shadow-xl sm:left-auto sm:right-0 sm:w-72 animate-in fade-in zoom-in-95">
                <div className="px-3 py-2 border-b border-slate-100">
                  <p className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider font-display">
                    Switch Active RBAC Role
                  </p>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    Test how views, restrictions, and action controls adapt dynamically.
                  </p>
                </div>
                <div className="py-1 space-y-1">
                  {roleOptions.map((opt) => {
                    const isCurrent = opt.role === role;
                    return (
                      <button
                        key={opt.role}
                        onClick={() => {
                          switchRole(opt.role);
                          setRoleMenuOpen(false);
                        }}
                        className={`w-full text-left px-3 py-2 rounded-xl transition-all flex items-start justify-between text-xs cursor-pointer ${
                          isCurrent
                            ? 'bg-blue-50 border border-blue-200 text-blue-900 font-semibold'
                            : 'hover:bg-slate-50 text-slate-700'
                        }`}
                      >
                        <div>
                          <div className={`font-semibold font-display ${isCurrent ? 'text-blue-700' : 'text-slate-800'}`}>
                            {opt.label}
                          </div>
                          <div className="text-[11px] text-slate-500">
                            {opt.desc}
                          </div>
                        </div>
                        {isCurrent && (
                          <span className="w-2 h-2 rounded-full bg-blue-600 mt-1 shadow-xs shadow-blue-400" />
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            </>
          )}
        </div>

        {/* User Card & Logout */}
        {user && (
          <div className="flex items-center gap-1.5 sm:gap-3 sm:pl-2 sm:border-l sm:border-slate-200">
            <div className="hidden lg:flex min-w-0 max-w-48 flex-col text-right">
              <span className="text-xs font-bold text-slate-900 leading-tight font-display">
                {user.ign ? `${user.ign} (${user.name})` : user.name}
              </span>
              <span className="text-[10px] text-slate-500 font-mono">
                {user.studentId}
              </span>
            </div>

            <Link
              to="/profile"
              aria-label="Open my profile"
              title="My Profile"
              className="shrink-0 rounded-full focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
            >
              <img
                src={user.avatar || `https://api.dicebear.com/7.x/bottts/svg?seed=${user.ign}`}
                alt=""
                className="block h-8 w-8 rounded-full border border-slate-200 bg-slate-100 object-cover"
              />
            </Link>

          </div>
        )}
      </div>
    </header>
  );
};

export default Navbar;
