import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useNotification } from '../../context/NotificationContext';
import { portalService } from '../../services/portalService';
import RoleBadge from '../../components/common/RoleBadge';
import StatusBadge from '../../components/common/StatusBadge';
import RoleAssignModal from '../../components/hr/RoleAssignModal';
import AccountEditModal from '../../components/hr/AccountEditModal';
import MemberHistoryModal from '../../components/hr/MemberHistoryModal';
import OfficerActivityLog from '../../components/hr/OfficerActivityLog';
import ExportButton from '../../components/common/ExportButton';
import PageHeader from '../../components/common/PageHeader';
import Modal from '../../components/common/Modal';
import {
  UserCheck,
  ShieldAlert,
  Search,
  UserCog,
  CheckCircle,
  HelpCircle,
  Edit3,
  Power,
  History,
  Check,
  X
} from 'lucide-react';

const HRManagementPage = () => {
  const { user: currentUser, role, ROLES, PERMISSIONS, can } = useAuth();
  const { showToast } = useNotification();
  const [users, setUsers] = useState([]);
  const [activityLogs, setActivityLogs] = useState([]);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');
  const [accountStatusFilter, setAccountStatusFilter] = useState('all');
  const [selectedUser, setSelectedUser] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);
  const [rejectTarget, setRejectTarget] = useState(null);
  const [rejectReason, setRejectReason] = useState('');

  const canApproveAccounts = can(PERMISSIONS.APPROVE_ACCOUNTS);
  const canEditAccounts = can(PERMISSIONS.EDIT_ACCOUNTS);
  const canDeactivateAccounts = can(PERMISSIONS.DEACTIVATE_ACCOUNTS);
  const canAssignAnyRole = can(PERMISSIONS.ASSIGN_ANY_ROLE);
  const canAssignOfficerRoles = can(PERMISSIONS.ASSIGN_OFFICER_ROLES);
  const canManageAccounts = canApproveAccounts || canEditAccounts || canAssignOfficerRoles;

  const loadData = () => {
    setUsers(portalService.getUsers());
    setActivityLogs(portalService.getActivityLogs());
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleOpenAssignModal = (targetUser) => {
    if (!canAssignOfficerRoles) return;
    if (targetUser.role === ROLES.ADMIN && !canAssignAnyRole) return;
    setSelectedUser(targetUser);
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (targetUser) => {
    if (!canEditAccounts) return;
    setSelectedUser(targetUser);
    setIsEditOpen(true);
  };

  const handleOpenHistoryModal = (targetUser) => {
    setSelectedUser(targetUser);
    setIsHistoryOpen(true);
  };

  const handleApproveAccount = (targetUser) => {
    if (!window.confirm(`Approve registration for ${targetUser.name} (${targetUser.studentId})?`)) return;
    try {
      portalService.approveUserAccount(targetUser.id, currentUser);
      showToast(`Approved ${targetUser.name}'s account.`, 'success');
      loadData();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleConfirmReject = (e) => {
    e.preventDefault();
    if (!rejectTarget) return;
    try {
      portalService.rejectUserAccount(rejectTarget.id, rejectReason, currentUser);
      showToast(`Rejected ${rejectTarget.name}'s registration.`, 'info');
      setRejectTarget(null);
      setRejectReason('');
      loadData();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleToggleActivation = (targetUser) => {
    const isDeactivated = targetUser.accountStatus === 'deactivated';
    const actionLabel = isDeactivated ? 'reactivate' : 'deactivate';
    if (!window.confirm(`Are you sure you want to ${actionLabel} ${targetUser.name}'s account?`)) return;
    try {
      portalService.toggleUserActivation(targetUser.id, currentUser);
      showToast(
        `${isDeactivated ? 'Reactivated' : 'Deactivated'} ${targetUser.name}'s account.`,
        'success'
      );
      loadData();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const pendingAccountsCount = users.filter((u) => (u.accountStatus || 'approved') === 'pending').length;

  const filteredUsers = users.filter((u) => {
    const status = u.accountStatus || 'approved';
    const matchesRole = roleFilter === 'all' || u.role === roleFilter;
    const matchesStatus = accountStatusFilter === 'all' || status === accountStatusFilter;
    const matchesSearch =
      u.name.toLowerCase().includes(search.toLowerCase()) ||
      u.ign.toLowerCase().includes(search.toLowerCase()) ||
      u.studentId.toLowerCase().includes(search.toLowerCase());
    return matchesRole && matchesStatus && matchesSearch;
  });

  const renderUserActions = (user, mobile = false) => {
    const status = user.accountStatus || 'approved';
    const isPending = status === 'pending';
    const isDeactivated = status === 'deactivated';
    const buttonLayout = mobile
      ? 'w-full justify-center px-2.5 py-2'
      : 'px-2.5 py-1.5';

    return (
      <div className={mobile ? 'mt-3 grid grid-cols-2 gap-2' : 'inline-flex flex-wrap items-center justify-end gap-1.5'}>
        {isPending && canApproveAccounts && (
          <>
            <button
              onClick={() => handleApproveAccount(user)}
              title="Approve Account"
              className={`inline-flex items-center gap-1 rounded-lg bg-emerald-600 text-[11px] font-semibold uppercase text-white hover:bg-emerald-500 cursor-pointer ${buttonLayout}`}
            >
              <Check className="w-3 h-3" />
              <span>Approve</span>
            </button>
            <button
              onClick={() => {
                setRejectTarget(user);
                setRejectReason('');
              }}
              title="Reject Registration"
              className={`inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 text-[11px] font-semibold uppercase text-rose-700 hover:bg-rose-100 cursor-pointer ${buttonLayout}`}
            >
              <X className="w-3 h-3" />
              <span>Reject</span>
            </button>
          </>
        )}

        <button
          onClick={() => handleOpenHistoryModal(user)}
          title="View Member Activity History"
          className={`inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-100 text-[11px] font-semibold uppercase text-slate-700 hover:bg-slate-200 cursor-pointer ${buttonLayout}`}
        >
          <History className="w-3 h-3" />
          <span>History</span>
        </button>

        {canEditAccounts && (
          <button
            onClick={() => handleOpenEditModal(user)}
            title="Edit Account Details"
            className={`inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white text-[11px] font-semibold uppercase text-slate-700 hover:bg-slate-50 cursor-pointer ${buttonLayout}`}
          >
            <Edit3 className="w-3 h-3" />
            <span>Edit</span>
          </button>
        )}

        {canAssignOfficerRoles && (user.role !== ROLES.ADMIN || canAssignAnyRole) && (
          <button
            onClick={() => handleOpenAssignModal(user)}
            title="Assign Role & Permissions"
            className={`inline-flex items-center gap-1 rounded-lg border border-blue-200 bg-blue-50 text-[11px] font-semibold uppercase text-blue-700 hover:bg-blue-100 cursor-pointer ${buttonLayout}`}
          >
            <UserCog className="w-3 h-3" />
            <span>Role</span>
          </button>
        )}

        {canDeactivateAccounts &&
          status !== 'pending' &&
          status !== 'rejected' &&
          user.id !== currentUser?.id && (
            <button
              onClick={() => handleToggleActivation(user)}
              title={isDeactivated ? 'Reactivate Account' : 'Deactivate Account'}
              className={`inline-flex items-center gap-1 rounded-lg border text-[11px] font-semibold uppercase cursor-pointer ${
                isDeactivated
                  ? 'bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border-emerald-200'
                  : 'bg-rose-50 hover:bg-rose-100 text-rose-700 border-rose-200'
              } ${buttonLayout}`}
            >
              <Power className="w-3 h-3" />
              <span>{isDeactivated ? 'Activate' : 'Deactivate'}</span>
            </button>
          )}
      </div>
    );
  };

  return (
    <div className="space-y-6">
      <PageHeader
        role={role}
        title="HR Management & Role-Based Access Control"
        description="Authorize officer clearances, assign administrative portfolios, and monitor the immutable organization audit log."
        actions={<ExportButton data={users} filename="dnsc_esports_personnel" label="Export Personnel" />}
      />

      {/* Role Restriction Banner if Not Admin/Executive */}
      {!canManageAccounts && (
        <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 flex items-start gap-3 text-amber-800 shadow-2xs">
          <ShieldAlert className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
          <div className="text-xs">
            <span className="font-bold font-display uppercase tracking-wider block mb-0.5 text-amber-900">
              Read-Only Clearance Notice
            </span>
            You are logged in as a{' '}
            <span className="font-bold uppercase text-slate-900">{role}</span>.
            Account approvals, edits, and officer appointments require Administrator or Executive Officer authorization.
          </div>
        </div>
      )}

      {/* Pending Approvals Alert (Admin only) */}
      {canApproveAccounts && pendingAccountsCount > 0 && (
        <div className="p-4 rounded-2xl bg-blue-50 border border-blue-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="text-xs text-blue-900">
            <span className="font-bold font-display uppercase tracking-wider block">
              {pendingAccountsCount} Student Registration{pendingAccountsCount > 1 ? 's' : ''} Awaiting Approval
            </span>
            Review new DNSC student registrations before granting portal sign-in access.
          </div>
          <button
            onClick={() => setAccountStatusFilter(accountStatusFilter === 'pending' ? 'all' : 'pending')}
            className="px-3.5 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold font-display uppercase tracking-wider cursor-pointer shrink-0"
          >
            {accountStatusFilter === 'pending' ? 'Show All Accounts' : 'Filter Pending Approvals'}
          </button>
        </div>
      )}

      {/* Personnel Roster & Role Assignment Table */}
      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
        <div className="p-4 sm:p-5 border-b border-slate-100 flex flex-col md:flex-row md:items-center justify-between gap-3 bg-slate-50/70">
          <div>
            <h3 className="text-base font-bold text-slate-900 font-display flex items-center gap-2">
              <UserCheck className="w-4 h-4 text-blue-600" />
              <span>Academy Personnel & Officer Directory</span>
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Select any member or officer to elevate or update their RBAC credentials.
            </p>
          </div>

          <div className="grid w-full grid-cols-1 gap-2 sm:flex sm:w-auto sm:flex-wrap sm:items-center sm:gap-2.5">
            <div className="relative w-full sm:w-auto">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search personnel..."
                className="w-full rounded-xl border border-slate-300 bg-white py-2 pl-8 pr-3 text-xs text-slate-800 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-500/20 sm:w-52 sm:py-1.5"
              />
            </div>

            <select
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
              className="w-full cursor-pointer rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-slate-700 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-500/20 sm:w-auto sm:py-1.5"
            >
              <option value="all">All Roles</option>
              <option value="admin">Administrators</option>
              <option value="executive">Executive Officers</option>
              <option value="game_manager">Game Managers</option>
              <option value="evaluator">Assigned Evaluators</option>
              <option value="finance_officer">Finance Officers</option>
              <option value="member">General Members</option>
            </select>

            <select
              value={accountStatusFilter}
              onChange={(e) => setAccountStatusFilter(e.target.value)}
              className="w-full cursor-pointer rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-slate-700 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-500/20 sm:w-auto sm:py-1.5"
            >
              <option value="all">All Statuses</option>
              <option value="pending">Pending Approval</option>
              <option value="approved">Approved / Active</option>
              <option value="rejected">Rejected</option>
              <option value="deactivated">Deactivated</option>
            </select>
          </div>
        </div>

        <div className="space-y-3 p-3 lg:hidden">
          {filteredUsers.length === 0 ? (
            <p className="rounded-xl bg-slate-50 p-5 text-center text-xs text-slate-500">
              No personnel match your search or filters.
            </p>
          ) : (
            filteredUsers.map((u) => {
              const status = u.accountStatus || 'approved';
              return (
                <article
                  key={u.id}
                  className="rounded-2xl border border-slate-200 bg-white p-3.5 shadow-2xs"
                >
                  <div className="flex items-start gap-3">
                    <img
                      src={u.avatar}
                      alt=""
                      className="h-11 w-11 shrink-0 rounded-full border border-slate-200 bg-slate-100 object-cover"
                    />
                    <div className="min-w-0 flex-1">
                      <h4 className="break-words text-sm font-bold text-slate-900">
                        {u.name}
                      </h4>
                      <p className="mt-0.5 truncate text-xs text-blue-600">[{u.ign}]</p>
                      <p className="mt-1 break-all text-[11px] text-slate-500">{u.email}</p>
                    </div>
                  </div>

                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                    <RoleBadge role={u.role} size="xs" />
                    <StatusBadge status={status} />
                  </div>

                  <dl className="mt-3 grid grid-cols-2 gap-3 rounded-xl bg-slate-50 p-3 text-xs">
                    <div className="min-w-0">
                      <dt className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                        Student ID
                      </dt>
                      <dd className="mt-0.5 break-words font-mono text-slate-700">{u.studentId}</dd>
                    </div>
                    <div className="min-w-0">
                      <dt className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                        Program / Year
                      </dt>
                      <dd className="mt-0.5 break-words text-slate-700">
                        {u.program} · {u.yearLevel}
                      </dd>
                    </div>
                    <div className="col-span-2 min-w-0">
                      <dt className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                        Academy Title
                      </dt>
                      <dd className="mt-0.5 break-words text-slate-700">
                        {u.title || 'General Member'}
                      </dd>
                    </div>
                  </dl>

                  {renderUserActions(u, true)}
                </article>
              );
            })
          )}
        </div>

        {/* Table View */}
        <div className="hidden overflow-x-auto lg:block">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 text-slate-500 font-display uppercase tracking-wider text-[11px]">
                <th className="py-3 px-4 font-bold">Officer / Student</th>
                <th className="py-3 px-4 font-bold">Student ID & Program</th>
                <th className="py-3 px-4 font-bold">Role Clearance</th>
                <th className="py-3 px-4 font-bold">Account Status</th>
                <th className="py-3 px-4 font-bold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredUsers.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-xs text-slate-500">
                    No personnel match your search or filters.
                  </td>
                </tr>
              ) : filteredUsers.map((u) => {
                const status = u.accountStatus || 'approved';
                return (
                  <tr key={u.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-3">
                        <img
                          src={u.avatar}
                          alt={u.name}
                          className="w-9 h-9 rounded-full border border-slate-200 object-cover bg-slate-100"
                        />
                        <div>
                          <div className="font-bold text-slate-900 font-display">
                            {u.name}{' '}
                            <span className="text-blue-600 font-normal">[{u.ign}]</span>
                          </div>
                          <div className="text-[11px] text-slate-500">{u.email}</div>
                        </div>
                      </div>
                    </td>

                    <td className="py-3.5 px-4">
                      <div className="font-mono text-slate-700 font-medium">{u.studentId}</div>
                      <div className="text-[11px] text-slate-500">
                        {u.program} • {u.yearLevel}
                      </div>
                    </td>

                    <td className="py-3.5 px-4">
                      <div className="space-y-1">
                        <RoleBadge role={u.role} size="xs" />
                        <div className="text-[11px] text-slate-500">{u.title || 'General Member'}</div>
                      </div>
                    </td>

                    <td className="py-3.5 px-4">
                      <StatusBadge status={status} />
                    </td>

                    <td className="py-3.5 px-4 text-right">{renderUserActions(u)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* RBAC Permission Matrix Reference
      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
        <h3 className="text-sm font-bold text-slate-900 font-display mb-1 flex items-center gap-2">
          <HelpCircle className="w-4 h-4 text-blue-600" />
          <span>DNSC Esports Academy RBAC Matrix Reference</span>
        </h3>
        <p className="text-xs text-slate-500 mb-4">
          Hierarchical privilege matrix enforced across frontend routes and Django REST backend endpoints.
        </p>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-3 text-xs">
          <div className="p-3.5 rounded-xl bg-purple-50/60 border border-purple-200">
            <div className="flex items-center gap-1.5 mb-2">
              <RoleBadge role={ROLES.EXECUTIVE} size="xs" />
            </div>
            <ul className="space-y-1.5 text-slate-700 text-[11px]">
              <li className="flex items-center gap-1.5">
                <CheckCircle className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                <span>Full HR & Role Promotions</span>
              </li>
              <li className="flex items-center gap-1.5">
                <CheckCircle className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                <span>Executive Disbursement Sign-Off</span>
              </li>
              <li className="flex items-center gap-1.5">
                <CheckCircle className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                <span>Global Audit Logs & Overrides</span>
              </li>
            </ul>
          </div>

          <div className="p-3.5 rounded-xl bg-blue-50/60 border border-blue-200">
            <div className="flex items-center gap-1.5 mb-2">
              <RoleBadge role={ROLES.GAME_MANAGER} size="xs" />
            </div>
            <ul className="space-y-1.5 text-slate-700 text-[11px]">
              <li className="flex items-center gap-1.5">
                <CheckCircle className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                <span>Tryout Applicant Scoring & Queue</span>
              </li>
              <li className="flex items-center gap-1.5">
                <CheckCircle className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                <span>Host Scrimmage QR Attendance</span>
              </li>
              <li className="flex items-center gap-1.5">
                <CheckCircle className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                <span>Request Gear Disbursements</span>
              </li>
            </ul>
          </div>

          <div className="p-3.5 rounded-xl bg-emerald-50/60 border border-emerald-200">
            <div className="flex items-center gap-1.5 mb-2">
              <RoleBadge role={ROLES.FINANCE_OFFICER} size="xs" />
            </div>
            <ul className="space-y-1.5 text-slate-700 text-[11px]">
              <li className="flex items-center gap-1.5">
                <CheckCircle className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                <span>Verify Dues & Cash Inflows</span>
              </li>
              <li className="flex items-center gap-1.5">
                <CheckCircle className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                <span>First-Tier Disbursement Audit</span>
              </li>
              <li className="flex items-center gap-1.5">
                <CheckCircle className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                <span>Export Financial Statements</span>
              </li>
            </ul>
          </div>

          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
            <div className="flex items-center gap-1.5 mb-2">
              <RoleBadge role={ROLES.MEMBER} size="xs" />
            </div>
            <ul className="space-y-1.5 text-slate-700 text-[11px]">
              <li className="flex items-center gap-1.5">
                <CheckCircle className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                <span>Digital Academy Student Card</span>
              </li>
              <li className="flex items-center gap-1.5">
                <CheckCircle className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                <span>Submit Tryout Applications</span>
              </li>
              <li className="flex items-center gap-1.5">
                <CheckCircle className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                <span>Mobile QR Attendance Check-In</span>
              </li>
            </ul>
          </div>
        </div>
      </div> */}

      {/* Activity Log Section */}
      <OfficerActivityLog logs={activityLogs} />

      {/* Role Assignment Modal */}
      <RoleAssignModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        targetUser={selectedUser}
        onUpdated={loadData}
      />

      {/* Account Edit Modal */}
      <AccountEditModal
        isOpen={isEditOpen}
        onClose={() => setIsEditOpen(false)}
        targetUser={selectedUser}
        onUpdated={loadData}
      />

      {/* Member Activity History Modal */}
      <MemberHistoryModal
        isOpen={isHistoryOpen}
        onClose={() => setIsHistoryOpen(false)}
        targetUser={selectedUser}
      />

      {/* Reject Registration Modal */}
      <Modal
        isOpen={!!rejectTarget}
        onClose={() => setRejectTarget(null)}
        title="Reject Student Registration"
        subtitle={`Provide a reason for rejecting ${rejectTarget?.name || ''}`}
        maxWidth="max-w-md"
      >
        <form onSubmit={handleConfirmReject} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 font-display mb-1">
              Rejection Reason *
            </label>
            <textarea
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              required
              rows={3}
              placeholder="e.g. Student ID could not be verified with DNSC registrar..."
              className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-300 text-slate-900 text-xs focus:outline-none focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500"
            />
          </div>
          <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-end gap-3">
            <button
              type="button"
              onClick={() => setRejectTarget(null)}
              className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-500 hover:text-slate-800 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-semibold font-display uppercase tracking-wider text-xs cursor-pointer"
            >
              Confirm Rejection
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default HRManagementPage;
