import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { portalService } from '../../services/portalService';
import { useNotification } from '../../context/NotificationContext';
import TryoutApplicationModal from '../../components/tryouts/TryoutApplicationModal';
import EvaluationModal from '../../components/tryouts/EvaluationModal';
import TryoutEventModal from '../../components/tryouts/TryoutEventModal';
import TryoutOperations from '../../components/tryouts/TryoutOperations';
import StatusBadge from '../../components/common/StatusBadge';
import PageHeader from '../../components/common/PageHeader';
import StatCard from '../../components/common/StatCard';
import ExportButton from '../../components/common/ExportButton';
import EmptyState from '../../components/common/EmptyState';
import { INITIAL_GAMES } from '../../services/mockData';
import { getNextTryoutStatuses, getTryoutScore, TRYOUT_STATUSES } from '../../services/tryoutConfig';
import {
  Swords,
  Search,
  UserPlus,
  Star,
  Trophy,
  ExternalLink,
  AlertCircle,
  SlidersHorizontal,
  CalendarDays,
  ClipboardCheck,
  ShieldCheck,
  UserRoundCheck,
} from 'lucide-react';

const isSameGame = (game, assignedGames) => assignedGames.some((assigned) => {
  const gameName = String(game || '').toLowerCase();
  const assignedName = String(assigned || '').toLowerCase();
  return gameName === assignedName || gameName.includes(assignedName) || assignedName.includes(gameName);
});

const formatTryoutSchedule = (value) => value
  ? new Date(value).toLocaleString(undefined, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })
  : 'Pending';

const TryoutsPage = () => {
  const { user: currentUser, role, ROLES, PERMISSIONS, can, assignedGames } = useAuth();
  const { showToast } = useNotification();
  const [allTryouts, setAllTryouts] = useState([]);
  const [events, setEvents] = useState([]);
  const [rosterProposals, setRosterProposals] = useState([]);
  const [selectedGame, setSelectedGame] = useState('all');
  const [selectedDivision, setSelectedDivision] = useState('all');
  const [selectedStatus, setSelectedStatus] = useState('all');
  const [search, setSearch] = useState('');
  const [queueAssignments, setQueueAssignments] = useState({});
  const [myNotifications, setMyNotifications] = useState([]);

  const [isApplyModalOpen, setIsApplyModalOpen] = useState(false);
  const [applicationEventId, setApplicationEventId] = useState('');
  const [isEvalModalOpen, setIsEvalModalOpen] = useState(false);
  const [isEventModalOpen, setIsEventModalOpen] = useState(false);
  const [eventBeingEdited, setEventBeingEdited] = useState(null);
  const [activeTryoutForEval, setActiveTryoutForEval] = useState(null);

  const canViewAllTryouts = can(PERMISSIONS.VIEW_ALL_TRYOUTS);
  const canViewAssignedTryouts = can(PERMISSIONS.VIEW_ASSIGNED_TRYOUTS);
  const canManageTryouts = can(PERMISSIONS.MANAGE_TRYOUTS);
  const canEvaluateAssigned = can(PERMISSIONS.EVALUATE_ASSIGNED_TRYOUTS);
  const canApproveRosters = can(PERMISSIONS.APPROVE_ROSTERS);
  const canExportTryouts = can(PERMISSIONS.EXPORT_TRYOUTS);
  const isEvaluator = role === ROLES.EVALUATOR;
  const isMember = role === ROLES.MEMBER;

  const loadData = useCallback(() => {
    setAllTryouts(portalService.getTryouts());
    setEvents(portalService.getTryoutEvents());
    setRosterProposals(portalService.getRosterProposals());
    setMyNotifications(
      portalService
        .getNotificationsForUser(currentUser)
        .filter((notification) => notification.type === 'tryouts' && !notification.read)
    );
  }, [currentUser]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const scopedTryouts = useMemo(() => allTryouts.filter((tryout) => {
    if (canViewAllTryouts) return true;
    if (canViewAssignedTryouts) {
      if (!isSameGame(tryout.game, assignedGames)) return false;
      if (!isEvaluator) return true;
      return events.some((event) =>
        event.id === tryout.eventId && event.assignedEvaluatorIds?.includes(currentUser?.id)
      );
    }
    return (
      tryout.userId === currentUser?.id ||
      tryout.studentId === currentUser?.studentId ||
      tryout.email?.toLowerCase() === currentUser?.email?.toLowerCase()
    );
  }), [allTryouts, assignedGames, canViewAllTryouts, canViewAssignedTryouts, currentUser, events, isEvaluator]);

  const scopedEvents = useMemo(() => {
    if (canViewAllTryouts) return events;
    if (canViewAssignedTryouts) {
      return events.filter((event) =>
        isSameGame(event.game, assignedGames) &&
        (!isEvaluator || event.assignedEvaluatorIds?.includes(currentUser?.id))
      );
    }
    if (isMember) {
      return events.filter((event) =>
        event.status === 'open' && new Date(event.applicationDeadline) > new Date()
      );
    }
    return [];
  }, [assignedGames, canViewAllTryouts, canViewAssignedTryouts, currentUser, events, isEvaluator, isMember]);

  const visibleProposals = useMemo(() => {
    if (isMember) return rosterProposals.filter((proposal) => ['Published', 'Locked'].includes(proposal.status));
    if (canViewAllTryouts) return rosterProposals;
    if (canManageTryouts) return rosterProposals.filter((proposal) => isSameGame(proposal.game, assignedGames));
    return [];
  }, [assignedGames, canManageTryouts, canViewAllTryouts, isMember, rosterProposals]);

  const publishedIds = useMemo(() => new Set(visibleProposals
    .filter((proposal) => ['Published', 'Locked'].includes(proposal.status))
    .flatMap((proposal) => [
      ...proposal.starters.map((entry) => entry.applicationId),
      ...proposal.substitutes.map((entry) => entry.applicationId),
    ])), [visibleProposals]);
  const publicTryouts = useMemo(() => allTryouts
    .filter((tryout) => publishedIds.has(tryout.id))
    .map((tryout) => ({
      id: tryout.id,
      ign: tryout.ign,
      applicantName: tryout.applicantName,
      primaryRole: tryout.primaryRole,
    })), [allTryouts, publishedIds]);

  const visibleGames = INITIAL_GAMES;
  const pendingCount = scopedTryouts.filter((tryout) =>
    ['Submitted', 'Under Review', 'Qualified', 'Scheduled', 'Under Evaluation'].includes(tryout.status)
  ).length;
  const evaluatedCount = scopedTryouts.filter((tryout) => getTryoutScore(tryout) !== null).length;
  const shortlistedCount = scopedTryouts.filter((tryout) => tryout.status === 'Shortlisted').length;
  const upcomingEventCount = scopedEvents.filter((event) =>
    event.status !== 'closed' && new Date(event.startsAt) >= new Date()
  ).length;
  const publishedRosters = visibleProposals.filter((proposal) => ['Published', 'Locked'].includes(proposal.status));
  const pendingApprovals = visibleProposals.filter((proposal) => proposal.status === 'Pending Approval').length;
  const selectedRosterSlots = publishedRosters.reduce(
    (total, proposal) => total + proposal.starters.length + proposal.substitutes.length,
    0
  );

  const filteredTryouts = scopedTryouts.filter((item) => {
    const matchesGame = selectedGame === 'all' || item.game.toLowerCase().includes(selectedGame.toLowerCase());
    const matchesDivision = selectedDivision === 'all' || item.division === selectedDivision;
    const matchesStatus = selectedStatus === 'all' || item.status === selectedStatus;
    const searchText = [item.applicantName, item.ign, item.rank, item.primaryRole]
      .filter(Boolean)
      .join(' ')
      .toLowerCase();
    return matchesGame && matchesDivision && matchesStatus && searchText.includes(search.toLowerCase());
  });

  const handleOpenEvaluation = (tryout) => {
    setActiveTryoutForEval(tryout);
    setIsEvalModalOpen(true);
  };

  const handleQuickStatusChange = (tryoutId, newStatus) => {
    try {
      portalService.updateTryoutStatus(tryoutId, newStatus, currentUser);
      showToast(`Application moved to "${newStatus}".`, 'success');
      loadData();
    } catch (error) {
      showToast(error.message, 'error');
    }
  };

  const handleAttendance = (tryoutId, attendance) => {
    try {
      portalService.recordTryoutAttendance(tryoutId, attendance, currentUser);
      showToast(`Attendance recorded as ${attendance}.`, 'success');
      loadData();
    } catch (error) {
      showToast(error.message, 'error');
    }
  };

  const handleAssignBatch = (tryoutId) => {
    const assignment = queueAssignments[tryoutId] || {};
    try {
      portalService.assignTryoutBatch(tryoutId, assignment.batchName, assignment.matchName, currentUser);
      showToast('Queue assignment saved.', 'success');
      loadData();
    } catch (error) {
      showToast(error.message, 'error');
    }
  };

  const openApplication = (eventId = '') => {
    setApplicationEventId(eventId);
    setIsApplyModalOpen(true);
  };

  return (
    <div className={isMember ? 'space-y-4' : 'space-y-6'}>
      <PageHeader
        role={role}
        title={isMember ? 'My Tryout Applications' : 'Tryout Management'}
        description={isEvaluator
          ? 'Assigned evaluation sessions and applicants only.'
          : role === ROLES.GAME_MANAGER
            ? `Assigned game scope: ${assignedGames.join(', ') || 'None'}`
            : isMember
              ? 'Browse open tryouts, apply, and track your schedule and results.'
              : 'Manage tryout events, applicant evaluations, and competitive roster approvals.'}
        actions={(
          <>
            {isMember && (
              <button onClick={() => openApplication()} className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 px-4 py-2.5 text-xs font-semibold uppercase tracking-wider text-white shadow-md shadow-blue-500/20">
                <UserPlus className="h-4 w-4" /> Apply for Tryouts
              </button>
            )}
            {canManageTryouts && (
              <button onClick={() => { setEventBeingEdited(null); setIsEventModalOpen(true); }} className="inline-flex items-center gap-2 rounded-xl border border-blue-200 bg-blue-50 px-4 py-2.5 text-xs font-semibold uppercase tracking-wider text-blue-800">
                <CalendarDays className="h-4 w-4" /> Create Event
              </button>
            )}
            {canExportTryouts && <ExportButton data={scopedTryouts} filename="tryouts_recruitment_queue" label="Export Queue" />}
          </>
        )}
      />

      <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-1.5 text-[10px] leading-snug text-amber-800">
        Prototype: tryout data stays in this browser; access restrictions are not server-enforced.
      </p>

      {myNotifications.length > 0 && (
        <div className="space-y-2 rounded-2xl border border-blue-200 bg-blue-50 p-4">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold uppercase tracking-wider text-blue-900">Tryout Updates ({myNotifications.length})</span>
            <button
              onClick={() => {
                myNotifications.forEach((notification) => portalService.markNotificationRead(notification.id));
                loadData();
              }}
              className="text-[11px] font-semibold text-blue-700 hover:underline"
            >
              Dismiss
            </button>
          </div>
          {myNotifications.slice(0, 3).map((notification) => (
            <p key={notification.id} className="text-xs text-blue-800">
              <strong>{notification.title}:</strong> {notification.message}
            </p>
          ))}
        </div>
      )}

      {isMember ? (
        <div aria-label="Tryout overview" className="grid grid-cols-3 divide-x divide-slate-200 rounded-xl border border-slate-200 bg-white py-2.5 shadow-xs">
          {[
            { label: 'My Apps', value: scopedTryouts.length },
            { label: 'Upcoming', value: upcomingEventCount },
            { label: 'Shortlisted', value: shortlistedCount },
          ].map((stat) => (
            <div key={stat.label} className="min-w-0 px-1.5 text-center sm:px-3">
              <span className="block truncate text-[9px] font-semibold uppercase tracking-wide text-slate-500 sm:text-[10px]">{stat.label}</span>
              <span className="mt-0.5 block text-lg font-bold leading-none text-slate-900 tabular-nums sm:text-xl">{stat.value}</span>
            </div>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <StatCard title="Total Applicants" value={scopedTryouts.length} subtitle="In visible scope" icon={Swords} color="blue" />
          <StatCard title="Pending Applications" value={pendingCount} subtitle="Active workflow stages" icon={AlertCircle} color="amber" />
          <StatCard title="Upcoming Tryouts" value={upcomingEventCount} subtitle="Scheduled events" icon={CalendarDays} color="purple" />
          <StatCard title="Evaluated Players" value={evaluatedCount} subtitle="Weighted scores recorded" icon={ClipboardCheck} color="cyan" />
          <StatCard title="Shortlisted" value={shortlistedCount} subtitle="Selection candidates" icon={Star} color="purple" />
          <StatCard title="Published Roster Slots" value={selectedRosterSlots} subtitle="Starters and substitutes" icon={Trophy} color="emerald" />
          <StatCard title="Pending Approvals" value={pendingApprovals} subtitle="Awaiting executive review" icon={ShieldCheck} color="amber" />
          <StatCard title="Published Rosters" value={publishedRosters.length} subtitle="Approved announcements" icon={UserRoundCheck} color="blue" />
        </div>
      )}

      <TryoutOperations
        events={scopedEvents}
        proposals={visibleProposals}
        tryouts={scopedTryouts}
        publicTryouts={publicTryouts}
        currentUser={currentUser}
        canManage={canManageTryouts}
        canApprove={canApproveRosters}
        isEvaluator={isEvaluator}
        isMember={isMember}
        onApply={openApplication}
        onEditEvent={(event) => {
          setEventBeingEdited(event);
          setIsEventModalOpen(true);
        }}
        onRefresh={loadData}
      />

      <div
        role="tablist"
        aria-label="Filter applications by game title"
        tabIndex={0}
        className="flex min-w-0 snap-x snap-mandatory touch-pan-x items-center gap-2 overflow-x-auto overscroll-x-contain scroll-smooth px-1 pb-2 scrollbar-none"
      >
        <button
          role="tab"
          aria-selected={selectedGame === 'all'}
          onClick={() => setSelectedGame('all')}
          className={`shrink-0 snap-start rounded-xl border px-4 py-2 text-xs font-semibold uppercase tracking-wider transition-all ${
            selectedGame === 'all' ? 'border-blue-600 bg-blue-600 text-white' : 'border-slate-200 bg-white text-slate-600'
          }`}
        >
          All Titles ({scopedTryouts.length})
        </button>
        {visibleGames.map((game) => {
          const count = scopedTryouts.filter((tryout) => tryout.game.toLowerCase().includes(game.name.toLowerCase())).length;
          const selected = selectedGame === game.name;
          return (
            <button
              key={game.id}
              role="tab"
              aria-selected={selected}
              onClick={() => setSelectedGame(game.name)}
              className={`flex shrink-0 snap-start items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold transition-all ${
                selected ? 'border-blue-600 bg-blue-600 text-white' : 'border-slate-200 bg-white text-slate-600'
              }`}
            >
              {game.name}<span className={`rounded px-1.5 py-0.5 text-[10px] ${selected ? 'bg-blue-700' : 'bg-slate-100'}`}>{count}</span>
            </button>
          );
        })}
      </div>

      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
        <div className="flex flex-col gap-3 border-b border-slate-100 bg-slate-50/70 p-4 sm:p-5 md:flex-row md:items-center md:justify-between">
          <div>
            <h3 className="flex items-center gap-2 text-base font-bold text-slate-900">
              <SlidersHorizontal className="h-4 w-4 text-blue-600" />
              {isMember ? 'My Applications' : isEvaluator ? 'Assigned Evaluation Queue' : 'Applicant Queue'}
            </h3>
            <p className="mt-0.5 text-xs text-slate-500">
              {isMember ? 'Scores and internal evaluator notes are private.' : 'Search, organize applicants, and advance them through the tryout workflow.'}
            </p>
          </div>
          <div className="grid w-full grid-cols-2 gap-1.5 sm:flex sm:w-auto sm:flex-wrap sm:items-center sm:gap-2">
            <div className="relative col-span-2 w-full sm:col-span-1 sm:w-auto">
              <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-slate-400" />
              <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search applicants..." aria-label="Search applicants" className="h-9 w-full rounded-lg border border-slate-300 bg-white py-2 pl-8 pr-2.5 text-xs sm:w-52" />
            </div>
            <select value={selectedDivision} onChange={(event) => setSelectedDivision(event.target.value)} className="h-9 min-w-0 rounded-lg border border-slate-300 bg-white px-2 text-[11px] sm:px-3 sm:text-xs">
              <option value="all">All Divisions</option>
              <option value="Division 1 (Varsity)">Division 1 (Varsity)</option>
              <option value="Division 2 (Academy)">Division 2 (Academy)</option>
            </select>
            <select value={selectedStatus} onChange={(event) => setSelectedStatus(event.target.value)} className="h-9 min-w-0 rounded-lg border border-slate-300 bg-white px-2 text-[11px] sm:px-3 sm:text-xs">
              <option value="all">All Stages</option>
              {TRYOUT_STATUSES.map((status) => <option key={status}>{status}</option>)}
            </select>
          </div>
        </div>

        <div className="bg-slate-50/40 p-3 sm:p-5">
          {filteredTryouts.length === 0 ? (
            <EmptyState
              icon={Swords}
              title={isMember ? 'No Applications Yet' : 'No Applicants in this Queue'}
              description={isMember ? 'Apply to an open event to track your schedule and results here.' : 'No tryout applications match the selected game or status filters.'}
              actionLabel={isMember ? 'Apply Now' : undefined}
              onAction={isMember ? () => openApplication() : undefined}
            />
          ) : (
            <div className="grid min-w-0 grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
              {filteredTryouts.map((applicant) => {
                const score = getTryoutScore(applicant);
                const hasScore = score !== null;
                const nextStatuses = getNextTryoutStatuses(applicant.status)
                  .filter((status) => !['Selected', 'Reserve'].includes(status));
                const event = events.find((item) => item.id === applicant.eventId) ||
                  portalService.getTryoutEvents().find((item) => item.id === applicant.eventId);
                const queue = queueAssignments[applicant.id] || {};
                const maySeeScore = !isMember && (canManageTryouts || canViewAllTryouts || canEvaluateAssigned);
                const mayEvaluate = (canManageTryouts || canEvaluateAssigned) &&
                  ['Under Evaluation', 'Shortlisted'].includes(applicant.status);
                return (
                  <article key={applicant.id} className={`flex min-w-0 flex-col justify-between overflow-hidden rounded-2xl border border-slate-200 bg-white transition-all hover:border-blue-300 hover:shadow-md ${isMember ? 'p-3 sm:p-4' : 'p-4 sm:p-5'}`}>
                    <div className="min-w-0">
                      <div className="mb-1.5 flex min-w-0 items-center justify-between gap-2">
                        <span className="min-w-0 truncate text-[10px] font-bold uppercase tracking-wider text-blue-600">{applicant.game}</span>
                        <StatusBadge status={applicant.status} />
                      </div>
                      <h4 className="break-words text-sm font-bold leading-snug text-slate-900 sm:text-base">{applicant.applicantName}</h4>
                      <span className="block min-w-0 truncate text-[11px] text-slate-500">
                        IGN: <strong className="text-slate-800" title={applicant.ign}>{applicant.ign}</strong>
                      </span>

                      <div className="mb-2 mt-2 flex flex-wrap gap-1">
                        <span className="rounded border border-slate-200 bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-700">{applicant.division}</span>
                        <span className="rounded border border-purple-200 bg-purple-50 px-2 py-0.5 text-[10px] font-semibold text-purple-700">{applicant.type}</span>
                      </div>

                      <div className={`mb-2 rounded-lg border border-slate-200 bg-slate-50 ${isMember ? 'space-y-0.5 p-2 text-[10px]' : 'space-y-1 p-2.5 text-xs'} text-slate-700`}>
                        <div className="grid grid-cols-[5.5rem_minmax(0,1fr)] items-start gap-2"><span className="whitespace-nowrap text-slate-500">Current rank</span><strong className="min-w-0 break-words text-right">{applicant.currentRank || applicant.rank}</strong></div>
                        <div className="grid grid-cols-[5.5rem_minmax(0,1fr)] items-start gap-2"><span className="whitespace-nowrap text-slate-500">Peak rank</span><strong className="min-w-0 break-words text-right text-amber-700">{applicant.peakRank || applicant.rank}</strong></div>
                        <div className="grid grid-cols-[5.5rem_minmax(0,1fr)] items-start gap-2"><span className="whitespace-nowrap text-slate-500">Preferred role</span><strong className="min-w-0 break-words text-right">{applicant.primaryRole}</strong></div>
                        {applicant.secondaryRole && <div className="grid grid-cols-[5.5rem_minmax(0,1fr)] items-start gap-2"><span className="whitespace-nowrap text-slate-500">Secondary role</span><strong className="min-w-0 break-words text-right">{applicant.secondaryRole}</strong></div>}
                        {applicant.type === 'team' && applicant.teamMembers && (
                          <div className="border-t border-slate-200 pt-1 text-[11px]">
                            <span className="text-slate-500">Team members: </span>{applicant.teamMembers}
                          </div>
                        )}
                      </div>

                      <div className={`mb-2 rounded-lg text-slate-600 ${isMember ? 'bg-slate-50 px-2 py-1.5 text-[10px]' : 'border border-slate-200 p-2.5 text-[11px]'}`}>
                        <div className="font-semibold text-slate-800">{event?.title || 'Tryout event'}</div>
                        <div className="mt-0.5">Schedule: {formatTryoutSchedule(event?.startsAt)}</div>
                        {applicant.availability && <div>Availability: {applicant.availability}</div>}
                        {applicant.matchName && <div>Batch / match: {applicant.batchName || 'Unassigned'} / {applicant.matchName}</div>}
                        {applicant.matchResults && <div>Match result: {applicant.matchResults}</div>}
                      </div>

                      {maySeeScore && (
                        <div className="mb-3 flex items-center justify-between gap-2 rounded-xl border border-blue-200 bg-blue-50/70 p-2.5">
                          <div className="min-w-0">
                            <span className="block text-[10px] font-bold uppercase text-blue-700">Internal weighted score</span>
                            <span className="line-clamp-2 text-[11px] text-slate-600">
                              {applicant.evaluationDetails?.remarks || applicant.evaluatorNotes || 'No internal remarks'}
                            </span>
                          </div>
                          <strong className="shrink-0 text-lg text-blue-700">{hasScore ? `${score}/10` : '—'}</strong>
                        </div>
                      )}

                      {isMember && applicant.attendance && (
                        <div className="mb-2 text-[10px] text-slate-600">Attendance: <strong className="capitalize">{applicant.attendance}</strong></div>
                      )}
                    </div>

                    {(!isMember || applicant.trackerUrl) && <div className="space-y-2 border-t border-slate-100 pt-2">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        {applicant.trackerUrl ? (
                          <a href={applicant.trackerUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-[11px] text-blue-600">
                            Player profile <ExternalLink className="h-3 w-3" />
                          </a>
                        ) : <span />}
                        {canManageTryouts && (
                          <div className="flex flex-wrap items-center justify-end gap-1.5">
                            {nextStatuses.length > 0 && (
                              <select
                                value=""
                                onChange={(event) => handleQuickStatusChange(applicant.id, event.target.value)}
                                className="max-w-40 rounded-lg border border-slate-300 bg-slate-50 px-2 py-1 text-[11px]"
                                aria-label={`Advance ${applicant.applicantName} status`}
                              >
                                <option value="">Advance stage...</option>
                                {nextStatuses.map((status) => <option key={status}>{status}</option>)}
                              </select>
                            )}
                            {mayEvaluate && (
                              <button onClick={() => handleOpenEvaluation(applicant)} className="inline-flex items-center gap-1 rounded-lg bg-blue-600 px-2.5 py-1 text-[11px] font-semibold text-white">
                                <Star className="h-3 w-3" /> Evaluate
                              </button>
                            )}
                          </div>
                        )}
                        {!canManageTryouts && mayEvaluate && (
                          <button onClick={() => handleOpenEvaluation(applicant)} className="inline-flex items-center gap-1 rounded-lg bg-blue-600 px-2.5 py-1 text-[11px] font-semibold text-white">
                            <Star className="h-3 w-3" /> Evaluate
                          </button>
                        )}
                      </div>

                      {canManageTryouts && ['Scheduled', 'Under Evaluation'].includes(applicant.status) && (
                        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-slate-50 p-2">
                          <span className="text-[10px] font-semibold uppercase text-slate-500">Attendance: {applicant.attendance || 'unrecorded'}</span>
                          <div className="flex gap-1.5">
                            <button onClick={() => handleAttendance(applicant.id, 'present')} className="rounded bg-emerald-100 px-2 py-1 text-[10px] font-semibold text-emerald-800">Present</button>
                            <button onClick={() => handleAttendance(applicant.id, 'absent')} className="rounded bg-rose-100 px-2 py-1 text-[10px] font-semibold text-rose-800">Absent</button>
                          </div>
                        </div>
                      )}

                      {canManageTryouts && (
                        <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-[1fr_1fr_auto]">
                          <input
                            value={queue.batchName ?? applicant.batchName ?? ''}
                            onChange={(event) => setQueueAssignments((previous) => ({
                              ...previous,
                              [applicant.id]: { ...previous[applicant.id], batchName: event.target.value },
                            }))}
                            placeholder="Batch / queue"
                            className="min-w-0 rounded-lg border border-slate-300 px-2 py-1.5 text-[10px]"
                          />
                          <input
                            value={queue.matchName ?? applicant.matchName ?? ''}
                            onChange={(event) => setQueueAssignments((previous) => ({
                              ...previous,
                              [applicant.id]: { ...previous[applicant.id], matchName: event.target.value },
                            }))}
                            placeholder="Match"
                            className="min-w-0 rounded-lg border border-slate-300 px-2 py-1.5 text-[10px]"
                          />
                          <button onClick={() => handleAssignBatch(applicant.id)} className="rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-[10px] font-semibold">Assign</button>
                        </div>
                      )}
                    </div>}
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </section>

      <TryoutApplicationModal
        isOpen={isApplyModalOpen}
        initialEventId={applicationEventId}
        onClose={() => setIsApplyModalOpen(false)}
        onCreated={loadData}
      />
      <EvaluationModal
        isOpen={isEvalModalOpen}
        onClose={() => setIsEvalModalOpen(false)}
        tryout={activeTryoutForEval}
        onEvaluated={loadData}
      />
      <TryoutEventModal
        isOpen={isEventModalOpen}
        tryoutEvent={eventBeingEdited}
        assignedGames={assignedGames}
        onClose={() => {
          setIsEventModalOpen(false);
          setEventBeingEdited(null);
        }}
        onSaved={loadData}
      />
    </div>
  );
};

export default TryoutsPage;
