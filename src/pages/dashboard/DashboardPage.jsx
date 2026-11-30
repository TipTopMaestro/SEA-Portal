import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { portalService } from '../../services/portalService';
import PageHeader from '../../components/common/PageHeader';
import StatusBadge from '../../components/common/StatusBadge';
import StatCard from '../../components/common/StatCard';
import DigitalMemberCard from '../../components/membership/DigitalMemberCard';
import { INITIAL_GAMES } from '../../services/mockData';
import {
  Users,
  Coins,
  Swords,
  QrCode,
  Trophy,
  TrendingUp,
  AlertCircle,
  Clock,
  ArrowRight,
  ShieldCheck,
  Receipt,
  UserCheck,
  CalendarDays,
  ClipboardCheck,
  UserRoundCheck
} from 'lucide-react';

const isGameAssigned = (game, assignedGames) => assignedGames.some((assigned) => {
  const gameName = String(game || '').toLowerCase();
  const assignedName = String(assigned || '').toLowerCase();
  return gameName === assignedName || gameName.includes(assignedName) || assignedName.includes(gameName);
});

const DashboardPage = () => {
  const { user, role, ROLES, assignedGames } = useAuth();
  const [users, setUsers] = useState([]);
  const [tryouts, setTryouts] = useState([]);
  const [tryoutEvents, setTryoutEvents] = useState([]);
  const [rosterProposals, setRosterProposals] = useState([]);
  const [events, setEvents] = useState([]);
  const [records, setRecords] = useState([]);
  const [inflows, setInflows] = useState([]);
  const [disbursements, setDisbursements] = useState([]);
  const [ledger, setLedger] = useState([]);
  const [payments, setPayments] = useState([]);
  const [activityLogs, setActivityLogs] = useState([]);

  useEffect(() => {
    setUsers(portalService.getUsers());
    setTryouts(portalService.getTryouts());
    setTryoutEvents(portalService.getTryoutEvents());
    setRosterProposals(portalService.getRosterProposals());
    setEvents(portalService.getAttendanceEvents());
    setRecords(portalService.getAttendanceRecords());
    setInflows(portalService.getFinanceInflows());
    setDisbursements(portalService.getDisbursements());
    setLedger(portalService.getFinancialLedger());
    setPayments(portalService.getMembershipPayments());
    setActivityLogs(portalService.getActivityLogs());
  }, [role]);

  // Derived Calculations from shared portalService data
  const totalMembers = users.length;
  const approvedMembers = users.filter((u) => (u.accountStatus || 'approved') === 'approved');
  const pendingApprovalUsers = users.filter((u) => (u.accountStatus || 'approved') === 'pending');
  const paidDuesCount = users.filter((u) => u.duesStatus === 'paid').length;
  const unpaidDuesCount = users.filter((u) => u.duesStatus === 'unpaid').length;
  const pendingDuesCount = users.filter((u) => u.duesStatus === 'pending').length;

  const totalInflows = ledger
    .filter((e) => e.type === 'credit')
    .reduce((sum, item) => sum + Number(item.amount), 0);
  const totalDisbursed = ledger
    .filter((e) => e.type === 'debit')
    .reduce((sum, item) => sum + Number(item.amount), 0);
  const netTreasury = totalInflows - totalDisbursed;

  const duesCollectedAmount = inflows
    .filter((i) => i.category === 'Membership Dues')
    .reduce((sum, item) => sum + Number(item.amount), 0);
  const expectedDuesTotal = payments.reduce((sum, p) => sum + Number(p.amount || 0), 0) || totalMembers * 200;

  const pendingDisbursements = disbursements.filter(
    (d) => d.status === 'submitted' || d.status === 'finance_approved'
  );

  // Scope tryouts for Game Manager strictly to assignedGames
  const gmTryouts = tryouts.filter((t) =>
    isGameAssigned(t.game, assignedGames)
  );
  const gmGames = INITIAL_GAMES.filter((g) =>
    isGameAssigned(g.name, assignedGames)
  );
  const gmPendingTryouts = gmTryouts.filter(
    (t) => ['Submitted', 'Under Review', 'Qualified', 'Scheduled', 'Under Evaluation'].includes(t.status)
  );

  const pendingTryouts = tryouts.filter(
    (t) => ['Submitted', 'Under Review', 'Qualified', 'Scheduled', 'Under Evaluation'].includes(t.status)
  );

  const evaluatorEvents = tryoutEvents.filter((event) =>
    event.assignedEvaluatorIds?.includes(user?.id) &&
    isGameAssigned(event.game, assignedGames)
  );
  const scopedDashboardTryouts = role === ROLES.ADMIN || role === ROLES.EXECUTIVE
    ? tryouts
    : role === ROLES.GAME_MANAGER
      ? gmTryouts
      : role === ROLES.EVALUATOR
        ? tryouts.filter((tryout) => evaluatorEvents.some((event) => event.id === tryout.eventId))
        : [];
  const scopedDashboardEvents = role === ROLES.ADMIN || role === ROLES.EXECUTIVE
    ? tryoutEvents
    : role === ROLES.EVALUATOR
      ? evaluatorEvents
      : tryoutEvents.filter((event) => isGameAssigned(event.game, assignedGames));
  const scopedRosterProposals = role === ROLES.ADMIN || role === ROLES.EXECUTIVE
    ? rosterProposals
    : role === ROLES.GAME_MANAGER
      ? rosterProposals.filter((proposal) => isGameAssigned(proposal.game, assignedGames))
      : [];
  const upcomingTryoutCount = scopedDashboardEvents.filter((event) =>
    event.status !== 'closed' && new Date(event.startsAt) >= new Date()
  ).length;
  const evaluatedPlayerCount = scopedDashboardTryouts.filter((tryout) => tryout.scores).length;
  const shortlistedPlayerCount = scopedDashboardTryouts.filter((tryout) => tryout.status === 'Shortlisted').length;
  const pendingRosterApprovalCount = scopedRosterProposals.filter((proposal) => proposal.status === 'Pending Approval').length;
  const publishedRosterProposals = scopedRosterProposals.filter((proposal) => ['Published', 'Locked'].includes(proposal.status));
  const selectedRosterSlotCount = publishedRosterProposals.reduce(
    (count, proposal) => count + proposal.starters.length + proposal.substitutes.length,
    0
  );

  const activeEvents = events.filter((e) => !portalService.isEventExpired(e));
  const myAttendance = records.filter((r) => r.studentId === user?.studentId);
  const myTryouts = tryouts.filter(
    (t) => t.studentId === user?.studentId || t.email === user?.email
  );

  return (
    <div className="space-y-6">
      <PageHeader
        role={role}
        title={(
          <>
            Welcome, {user?.ign ? user.ign : user?.name}
            <span className="ml-2 text-lg font-mono text-blue-600" aria-hidden="true">⚡</span>
          </>
        )}
        description={
          role === ROLES.ADMIN
            ? 'System administration · Account approvals, RBAC, and portal governance'
            : role === ROLES.EXECUTIVE
            ? 'Executive overview · Academy growth and fiscal governance'
            : role === ROLES.GAME_MANAGER
            ? 'Game operations · Scrimmage coordination, roster scouting, and tryouts'
            : role === ROLES.EVALUATOR
            ? 'Assigned tryout evaluation sessions and applicant reviews'
            : role === ROLES.FINANCE_OFFICER
            ? 'Treasury overview · Inflow audits, dues verification, and disbursements'
            : 'Varsity candidate overview · Digital ID, dues status, and tryout progress'
        }
      />

      {[ROLES.ADMIN, ROLES.EXECUTIVE, ROLES.GAME_MANAGER, ROLES.EVALUATOR].includes(role) && (
        <section className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-bold uppercase tracking-wide text-slate-600 sm:text-base">
              Tryout & Competitive Roster Overview
            </h2>
            <Link
              to="/tryouts"
              className="text-xs font-semibold text-blue-600 hover:text-blue-700 sm:text-sm"
            >
              Open tryout workspace →
            </Link>
          </div>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <StatCard title="Total Applicants" value={scopedDashboardTryouts.length} subtitle="In authorized scope" icon={Swords} color="blue" />
            <StatCard title="Pending Applications" value={scopedDashboardTryouts.filter((tryout) => ['Submitted', 'Under Review', 'Qualified', 'Scheduled', 'Under Evaluation'].includes(tryout.status)).length} subtitle="Open workflow stages" icon={AlertCircle} color="amber" />
            <StatCard title="Upcoming Tryouts" value={upcomingTryoutCount} subtitle="Scheduled events" icon={CalendarDays} color="purple" />
            <StatCard title="Evaluated Players" value={evaluatedPlayerCount} subtitle="Scores recorded" icon={ClipboardCheck} color="cyan" />
            <StatCard title="Shortlisted" value={shortlistedPlayerCount} subtitle="Awaiting roster decisions" icon={Trophy} color="purple" />
            <StatCard title="Roster Slots" value={selectedRosterSlotCount} subtitle="Starters and substitutes" icon={UserRoundCheck} color="emerald" />
            <StatCard title="Pending Approvals" value={pendingRosterApprovalCount} subtitle="Executive action required" icon={ShieldCheck} color="amber" />
            <StatCard title="Published Rosters" value={publishedRosterProposals.length} subtitle="Published or locked" icon={Users} color="blue" />
          </div>
        </section>
      )}

      {/* =========================================================================
          VIEW 0: ADMINISTRATOR DASHBOARD
          ========================================================================= */}
      {role === ROLES.ADMIN && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
            <StatCard
              compact
              title="Registered Accounts"
              value={totalMembers}
              subtitle={`${approvedMembers.length} active • ${pendingApprovalUsers.length} pending`}
              icon={Users}
              color="blue"
            />
            <StatCard
              compact
              title="Pending Approvals"
              value={pendingApprovalUsers.length}
              subtitle="Awaiting admin review"
              icon={UserCheck}
              color="amber"
            />
            <StatCard
              compact
              title="Check-Ins"
              value={records.length}
              subtitle={`${activeEvents.length} active events`}
              icon={QrCode}
              color="purple"
            />
            <StatCard
              compact
              title="Treasury Balance"
              value={`₱${netTreasury.toLocaleString(undefined, { minimumFractionDigits: 0 })}`}
              subtitle={`${tryouts.length} tryout applicants`}
              icon={Coins}
              color="emerald"
            />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Pending Account Approvals Queue */}
            <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs sm:p-5">
              <div className="mb-4 flex flex-col gap-2 border-b border-slate-100 pb-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-2">
                  <UserCheck className="w-4 h-4 text-rose-600" />
                  <h3 className="text-xs font-bold leading-tight text-slate-900 font-display uppercase tracking-wide sm:text-sm">
                    Pending Account Approvals
                  </h3>
                </div>
                <Link to="/hr" className="whitespace-nowrap text-[11px] text-blue-600 hover:text-blue-700 font-mono font-medium sm:text-xs">
                  Manage Accounts →
                </Link>
              </div>
              {pendingApprovalUsers.length === 0 ? (
                <div className="p-6 text-center text-xs text-slate-400">
                  All student registrations have been processed.
                </div>
              ) : (
                <div className="space-y-2.5">
                  {pendingApprovalUsers.map((u) => (
                    <div key={u.id} className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between text-xs">
                      <div>
                        <div className="font-bold text-slate-900 font-display">
                          {u.name} <span className="text-blue-600">[{u.ign}]</span>
                        </div>
                        <div className="text-[11px] text-slate-500 font-mono">
                          {u.studentId} • {u.program}
                        </div>
                      </div>
                      <Link
                        to="/hr"
                        className="px-3 py-1 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold font-display"
                      >
                        Review
                      </Link>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Recent System Audit Logs */}
            <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs sm:p-5">
              <div className="mb-4 flex flex-col gap-2 border-b border-slate-100 pb-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-2">
                  <Clock className="w-4 h-4 text-blue-600" />
                  <h3 className="text-xs font-bold leading-tight text-slate-900 font-display uppercase tracking-wide sm:text-sm">
                    Recent Audit Trail
                  </h3>
                </div>
                <Link to="/audit" className="whitespace-nowrap text-[11px] text-blue-600 hover:text-blue-700 font-mono font-medium sm:text-xs">
                  Full Audit Log →
                </Link>
              </div>
              <div className="space-y-3">
                {activityLogs.slice(0, 4).map((log) => (
                  <div key={log.id} className="text-xs border-l-2 border-blue-600 pl-3 py-0.5">
                    <div className="flex items-center justify-between text-[11px] text-slate-500">
                      <span className="font-bold text-slate-900">{log.officerName}</span>
                      <span className="font-mono text-slate-400">{log.timestamp}</span>
                    </div>
                    <div className="text-blue-700 font-semibold">{log.action}</div>
                    <p className="text-[11px] text-slate-500 truncate">{log.details}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================================
          VIEW 1: EXECUTIVE OFFICER DASHBOARD
          ========================================================================= */}
      {role === ROLES.EXECUTIVE && (
        <div className="space-y-6">
          {/* Executive Top KPIs */}
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
            <StatCard
              title="Academy Enrolled Roster"
              value={totalMembers}
              subtitle={`${paidDuesCount} in good standing`}
              icon={Users}
              color="blue"
            />
            <StatCard
              title="Net Treasury Vault"
              value={`₱${netTreasury.toLocaleString(undefined, { minimumFractionDigits: 0 })}`}
              subtitle={`₱${totalInflows.toLocaleString()} lifetime inflow`}
              icon={Coins}
              color="emerald"
            />
            <StatCard
              title="Recruitment Pipeline"
              value={tryouts.length}
              subtitle={`${tryouts.filter(t => t.status === 'Selected').length} selected varsity`}
              icon={Swords}
              color="purple"
            />
            <StatCard
              title="Attendance Scans"
              value={records.length}
              subtitle={`${events.length} events logged`}
              icon={QrCode}
              color="amber"
            />
          </div>

          {/* Quick Actions Shortcuts */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            <Link
              to="/finance"
              className="p-3.5 rounded-2xl bg-white border border-slate-200 hover:border-emerald-300 hover:shadow-xs transition-all flex items-center justify-between group"
            >
              <div>
                <span className="text-[10px] uppercase font-mono text-slate-400 font-semibold">Authorize</span>
                <div className="text-xs font-bold text-slate-900 font-display group-hover:text-emerald-700">
                  Disbursements ({pendingDisbursements.length})
                </div>
              </div>
              <ArrowRight className="w-4 h-4 text-emerald-600 group-hover:translate-x-1 transition-transform" />
            </Link>

            <Link
              to="/tryouts"
              className="p-3.5 rounded-2xl bg-white border border-slate-200 hover:border-blue-300 hover:shadow-xs transition-all flex items-center justify-between group"
            >
              <div>
                <span className="text-[10px] uppercase font-mono text-slate-400 font-semibold">Review</span>
                <div className="text-xs font-bold text-slate-900 font-display group-hover:text-blue-700">
                  Tryout Queue ({pendingTryouts.length})
                </div>
              </div>
              <ArrowRight className="w-4 h-4 text-blue-600 group-hover:translate-x-1 transition-transform" />
            </Link>

            <Link
              to="/attendance"
              className="p-3.5 rounded-2xl bg-white border border-slate-200 hover:border-amber-300 hover:shadow-xs transition-all flex items-center justify-between group"
            >
              <div>
                <span className="text-[10px] uppercase font-mono text-slate-400 font-semibold">Launch</span>
                <div className="text-xs font-bold text-slate-900 font-display group-hover:text-amber-700">
                  Attendance Sessions
                </div>
              </div>
              <ArrowRight className="w-4 h-4 text-amber-600 group-hover:translate-x-1 transition-transform" />
            </Link>
          </div>

          {/* Pending Executive Sign-Off Queue & Activity Logs */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Disbursements Awaiting Sign-Off */}
            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-4">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-purple-600" />
                  <h3 className="text-sm font-bold text-slate-900 font-display uppercase tracking-wider">
                    Executive Sign-Off Queue
                  </h3>
                </div>
                <Link to="/finance" className="text-xs text-blue-600 hover:text-blue-700 font-mono font-medium">
                  View All ({disbursements.length}) →
                </Link>
              </div>

              {pendingDisbursements.length === 0 ? (
                <div className="p-6 text-center text-xs text-slate-400">
                  No disbursement requests pending executive review.
                </div>
              ) : (
                <div className="space-y-3">
                  {pendingDisbursements.slice(0, 3).map((d) => (
                    <div
                      key={d.id}
                      className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between"
                    >
                      <div>
                        <div className="text-xs font-bold text-slate-900 font-display truncate max-w-[220px]">
                          {d.title}
                        </div>
                        <div className="text-[11px] text-slate-500 font-mono">
                          ₱{Number(d.amount).toLocaleString()} • Requested by {d.requestedBy}
                        </div>
                      </div>
                      <Link
                        to="/finance"
                        className="px-2.5 py-1 rounded bg-purple-50 hover:bg-purple-100 text-purple-700 border border-purple-200 text-xs font-display font-semibold transition-colors"
                      >
                        Audit
                      </Link>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Live Officer Activity Trail */}
            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
              <div className="mb-4 flex items-center gap-2 border-b border-slate-100 pb-3">
                <div className="flex items-center gap-2">
                  <Clock className="w-4 h-4 text-blue-600" />
                  <h3 className="text-sm font-bold text-slate-900 font-display uppercase tracking-wider">
                    Recent Command Activity
                  </h3>
                </div>
              </div>

              <div className="space-y-3">
                {activityLogs.slice(0, 3).map((log) => (
                  <div key={log.id} className="text-xs border-l-2 border-blue-600 pl-3 py-0.5">
                    <div className="flex items-center justify-between text-[11px] text-slate-500">
                      <span className="font-bold text-slate-900">{log.officerName}</span>
                      <span className="font-mono text-slate-400">{log.timestamp}</span>
                    </div>
                    <div className="text-blue-700 font-semibold">{log.action}</div>
                    <p className="text-[11px] text-slate-500 truncate">{log.details}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================================
          VIEW 2: GAME MANAGER DASHBOARD
          ========================================================================= */}
      {role === ROLES.GAME_MANAGER && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
            <StatCard
              title="Assigned Applicants"
              value={gmTryouts.length}
              subtitle={assignedGames.join(', ') || 'No games assigned'}
              icon={Swords}
              color="blue"
            />
            <StatCard
              title="Awaiting Evaluation"
              value={gmPendingTryouts.length}
              subtitle="Requires rating"
              icon={AlertCircle}
              color="amber"
            />
            <StatCard
              title="Signed to Rosters"
              value={gmTryouts.filter(t => t.status === 'Selected').length}
              subtitle="Assigned divisions"
              icon={Trophy}
              color="emerald"
            />
            <StatCard
              title="Scrimmage Sessions"
              value={events.length}
              subtitle={`${records.length} attendances`}
              icon={QrCode}
              color="purple"
            />
          </div>

          {/* Game Titles Breakdown Cards */}
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
            <h3 className="text-sm font-bold text-slate-900 font-display uppercase tracking-wider mb-3">
              Assigned Games Scouting Pipeline ({assignedGames.join(', ')})
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {gmGames.map((game) => {
                const gameApplicants = gmTryouts.filter((t) =>
                  t.game.toLowerCase().includes(game.name.toLowerCase())
                );
                const signedCount = gameApplicants.filter((t) => t.status === 'Selected').length;

                return (
                  <div
                    key={game.id}
                    className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 flex flex-col justify-between"
                  >
                    <div>
                      <span className="text-[10px] uppercase font-mono text-blue-600 font-bold">
                        {game.genre}
                      </span>
                      <h4 className="text-xs font-bold text-slate-900 font-display mt-0.5 truncate">
                        {game.name}
                      </h4>
                    </div>

                    <div className="mt-3 pt-2 border-t border-slate-200 flex items-center justify-between text-xs">
                      <span className="text-slate-500">Total: <strong className="text-slate-800">{gameApplicants.length}</strong></span>
                      <span className="text-emerald-700 font-mono text-[11px] font-semibold">Signed: {signedCount}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Pending Reviews Queue Table */}
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-4">
              <div>
                <h3 className="text-sm font-bold text-slate-900 font-display uppercase tracking-wider">
                  Pending Tryout Review Queue
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Candidates in your assigned games waiting for evaluation.
                </p>
              </div>
              <Link to="/tryouts" className="text-xs text-blue-600 hover:text-blue-700 font-mono font-medium">
                Scouting Desk →
              </Link>
            </div>

            <div className="space-y-2.5">
              {gmPendingTryouts.length === 0 ? (
                <div className="p-4 text-center text-xs text-slate-400">
                  No pending tryouts in your assigned games.
                </div>
              ) : (
                gmPendingTryouts.slice(0, 4).map((t) => (
                  <div
                    key={t.id}
                    className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between"
                  >
                    <div>
                      <div className="text-xs font-bold text-slate-900 font-display">
                        {t.applicantName} <span className="text-blue-600">[{t.ign}]</span>
                      </div>
                      <div className="text-[11px] text-slate-500">
                        {t.game} • {t.rank} • Role: {t.primaryRole}
                      </div>
                    </div>

                    <Link
                      to="/tryouts"
                      className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold font-display uppercase tracking-wider transition-all shadow-2xs"
                    >
                      Evaluate
                    </Link>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* =========================================================================
          VIEW 3: FINANCE OFFICER DASHBOARD
          ========================================================================= */}
      {role === ROLES.FINANCE_OFFICER && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
            <StatCard
              title="Net Treasury Balance"
              value={`₱${netTreasury.toLocaleString(undefined, { minimumFractionDigits: 0 })}`}
              subtitle="Vault balance"
              icon={Coins}
              color="blue"
            />
            <StatCard
              title="Dues Collected"
              value={`₱${duesCollectedAmount.toLocaleString()}`}
              subtitle={`${paidDuesCount} paid • ${pendingDuesCount} pending • ${unpaidDuesCount} unpaid`}
              icon={TrendingUp}
              trend={`${Math.round((paidDuesCount / (totalMembers || 1)) * 100)}%`}
              color="emerald"
            />
            <StatCard
              title="Disbursements Released"
              value={`₱${totalDisbursed.toLocaleString(undefined, { minimumFractionDigits: 0 })}`}
              subtitle={`${disbursements.filter(d => d.status === 'disbursed').length} paid vouchers`}
              icon={Receipt}
              color="purple"
            />
            <StatCard
              title="Vouchers in Review"
              value={pendingDisbursements.length}
              subtitle="Pending multi-stage sign"
              icon={Clock}
              color="amber"
            />
          </div>

          {/* Dues Progress Bar */}
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-bold text-slate-800 font-display uppercase tracking-wider">
                Semester Membership Dues Collection Target
              </span>
              <span className="text-xs font-mono text-blue-600 font-bold">
                ₱{duesCollectedAmount.toLocaleString()} / ₱{expectedDuesTotal.toLocaleString()}
              </span>
            </div>

            <div className="w-full bg-slate-100 h-3 rounded-full overflow-hidden border border-slate-200">
              <div
                className="bg-gradient-to-r from-blue-600 to-indigo-600 h-full rounded-full transition-all duration-500"
                style={{
                  width: `${Math.min(100, (paidDuesCount / (totalMembers || 1)) * 100)}%`,
                }}
              />
            </div>

            <div className="flex justify-between items-center text-[11px] text-slate-500 mt-2 font-medium">
              <span>{paidDuesCount} Verified Paid</span>
              <span>{unpaidDuesCount} Outstanding Pending</span>
            </div>
          </div>

          {/* Pending Disbursement Review Table */}
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-4">
              <div>
                <h3 className="text-sm font-bold text-slate-900 font-display uppercase tracking-wider">
                  Disbursement Vouchers Awaiting Audit
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Verify receipts and documentation before advancing to Executive sign-off.
                </p>
              </div>
              <Link to="/finance" className="text-xs text-blue-600 hover:text-blue-700 font-mono font-medium">
                Full Treasury Ledger →
              </Link>
            </div>

            <div className="space-y-3">
              {pendingDisbursements.map((d) => (
                <div
                  key={d.id}
                  className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between"
                >
                  <div>
                    <div className="text-xs font-bold text-slate-900 font-display">
                      {d.title}
                    </div>
                    <div className="text-[11px] text-slate-500 font-mono">
                      ₱{Number(d.amount).toLocaleString()} • Requested by {d.requestedBy}
                    </div>
                  </div>
                  <Link
                    to="/finance"
                    className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold font-display uppercase tracking-wider transition-all shadow-xs"
                  >
                    Verify Voucher
                  </Link>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* =========================================================================
          VIEW 4: GENERAL MEMBER DASHBOARD
          ========================================================================= */}
      {role === ROLES.MEMBER && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
            {/* Member Digital ID Card */}
            <div className="lg:col-span-1 space-y-2">
              <span className="text-xs font-bold text-slate-500 uppercase font-display px-1">
                Your Academy Varsity Pass
              </span>
              <DigitalMemberCard user={user} />
            </div>

            {/* Member Status & Quick Actions */}
            <div className="lg:col-span-2 space-y-4">
              {/* Dues Alert Banner */}
              <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
                <div className="flex items-start justify-between pb-3 border-b border-slate-100 mb-3">
                  <div>
                    <span className="text-[10px] font-mono uppercase text-slate-400">
                      Membership Status
                    </span>
                    <h3 className="text-base font-bold text-slate-900 font-display mt-0.5">
                      Semester 1 Organization Dues
                    </h3>
                  </div>
                  <StatusBadge status={user?.duesStatus} />
                </div>

                {user?.duesStatus === 'paid' ? (
                  <p className="text-xs text-emerald-800 font-medium">
                    Your academy dues are fully cleared! You are qualified for varsity tryouts and official campus scrimmages.
                  </p>
                ) : (
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <p className="text-xs text-rose-700 font-medium">
                      Your semester fee (₱200.00) is pending. Settle your dues to activate official varsity eligibility.
                    </p>
                    <Link
                      to="/membership"
                      className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold uppercase tracking-wider font-display shrink-0 text-center shadow-xs"
                    >
                      Settle Dues
                    </Link>
                  </div>
                )}
              </div>

              {/* Member Personal Stats */}
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                <StatCard
                  title="Events Attended"
                  value={myAttendance.length}
                  subtitle={`${activeEvents.length} active sessions`}
                  icon={QrCode}
                  color="blue"
                />
                <StatCard
                  title="My Tryouts"
                  value={myTryouts.length}
                  subtitle={myTryouts[0]?.status || 'No applications'}
                  icon={Swords}
                  color="purple"
                />
                <StatCard
                  title="Dues Status"
                  value={(user?.duesStatus || 'unpaid').toUpperCase()}
                  subtitle="Semester 1"
                  icon={Coins}
                  color={user?.duesStatus === 'paid' ? 'emerald' : 'amber'}
                />
              </div>

              {/* Tryout Status & Attendance Shortcuts */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs flex flex-col justify-between">
                  <div>
                    <div className="flex items-center gap-2 mb-2">
                      <Swords className="w-4 h-4 text-blue-600" />
                      <h4 className="text-xs font-bold text-slate-900 font-display uppercase tracking-wider">
                        Varsity Tryout Sign-Up
                      </h4>
                    </div>
                    <p className="text-xs text-slate-500 leading-relaxed mb-3">
                      Register as a free agent or with your premade 5-man squad for Valorant, MLBB, LoL, or CODM.
                    </p>
                  </div>
                  <Link
                    to="/tryouts"
                    className="w-full py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold uppercase tracking-wider font-display text-center transition-all shadow-xs"
                  >
                    Open Tryout Form
                  </Link>
                </div>

                <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs flex flex-col justify-between">
                  <div>
                    <div className="flex items-center gap-2 mb-2">
                      <QrCode className="w-4 h-4 text-emerald-600" />
                      <h4 className="text-xs font-bold text-slate-900 font-display uppercase tracking-wider">
                        Mobile QR Check-In
                      </h4>
                    </div>
                    <p className="text-xs text-slate-500 leading-relaxed mb-3">
                      Scan time-bound session codes displayed during scrimmages, assemblies, and booth fairs.
                    </p>
                  </div>
                  <Link
                    to="/attendance"
                    className="w-full py-2 rounded-xl bg-slate-50 hover:bg-slate-100 text-slate-700 text-xs font-semibold uppercase tracking-wider font-display text-center transition-all border border-slate-200 shadow-2xs"
                  >
                    Open My Attendance QR
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};

export default DashboardPage;
