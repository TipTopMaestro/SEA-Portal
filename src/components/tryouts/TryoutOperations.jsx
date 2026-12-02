import React, { useCallback, useEffect, useMemo, useState } from 'react';
import StatusBadge from '../common/StatusBadge';
import { useNotification } from '../../context/NotificationContext';
import { portalService } from '../../services/portalService';
import { getRosterSelectionKey, getTryoutScore, TRYOUT_GAME_CONFIG } from '../../services/tryoutConfig';
import { CalendarDays, Check, LockKeyhole, Pencil, Send, ShieldCheck, Users } from 'lucide-react';

const cardClass = 'rounded-2xl border border-slate-200 bg-white p-4 shadow-xs';
const buttonClass = 'rounded-lg px-3 py-1.5 text-[11px] font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50';
const dateLabel = (value) => value
  ? new Date(value).toLocaleString(undefined, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })
  : 'Not scheduled';

const TryoutOperations = ({
  events,
  proposals,
  tryouts,
  publicTryouts,
  currentUser,
  canManage,
  canApprove,
  isEvaluator,
  isMember,
  onApply,
  onEditEvent,
  onRefresh,
}) => {
  const { showToast } = useNotification();
  const [selectedEventId, setSelectedEventId] = useState('');
  const [draftId, setDraftId] = useState('');
  const [teamName, setTeamName] = useState('');
  const [starters, setStarters] = useState([]);
  const [substitutes, setSubstitutes] = useState([]);
  const [captainApplicationId, setCaptainApplicationId] = useState('');
  const [captainMemberName, setCaptainMemberName] = useState('');
  const [synergyNotes, setSynergyNotes] = useState('');
  const [working, setWorking] = useState(false);

  const selectedEvent = events.find((event) => event.id === selectedEventId);
  const candidates = useMemo(() => tryouts
    .filter((tryout) =>
      tryout.eventId === selectedEventId &&
      tryout.status === 'Shortlisted'
    )
    .flatMap((tryout) => tryout.type === 'team'
      ? String(tryout.teamMembers || '').split(',').map((memberName) => memberName.trim()).filter(Boolean).map((memberName) => ({
        ...tryout,
        memberName,
        selectionKey: getRosterSelectionKey({ applicationId: tryout.id, memberName }),
      }))
      : [{
        ...tryout,
        memberName: '',
        selectionKey: getRosterSelectionKey({ applicationId: tryout.id }),
      }]
    )
    .sort((a, b) => Number(getTryoutScore(b) || 0) - Number(getTryoutScore(a) || 0)),
  [tryouts, selectedEventId]);

  const starterRoleOptions = useMemo(() => {
    if (!selectedEvent) return [];
    const roles = TRYOUT_GAME_CONFIG[selectedEvent.game]?.roles || [];
    const extras = Array.from(
      { length: Math.max(0, Number(selectedEvent.startingPlayers) - roles.length) },
      (_, index) => `Additional slot ${index + 1}`
    );
    return [...roles, ...extras];
  }, [selectedEvent]);

  const resetDraft = useCallback((eventId) => {
    const event = events.find((item) => item.id === eventId);
    setDraftId('');
    setTeamName(event ? `${event.game} Roster` : '');
    setStarters(Array.from({ length: Number(event?.startingPlayers || 0) }, (_, index) => ({
      role: TRYOUT_GAME_CONFIG[event?.game]?.roles[index] || `Additional slot ${index + 1}`,
      applicationId: '',
    })));
    setSubstitutes(Array.from({ length: Number(event?.substituteSlots || 0) }, () => ({
      role: '',
      applicationId: '',
    })));
    setCaptainApplicationId('');
    setCaptainMemberName('');
    setSynergyNotes('');
  }, [events]);

  useEffect(() => {
    if (!events.some((event) => event.id === selectedEventId)) {
      const firstEvent = events[0];
      setSelectedEventId(firstEvent?.id || '');
      if (firstEvent) resetDraft(firstEvent.id);
    }
  }, [events, resetDraft, selectedEventId]);

  const updateEventStatus = (event, status) => {
    try {
      portalService.updateTryoutEvent(event.id, { status }, currentUser);
      onRefresh();
    } catch (error) {
      showToast(error.message, 'error');
    }
  };

  const assignCandidate = (index, selectionKey, setter) => {
    const candidate = candidates.find((item) => item.selectionKey === selectionKey);
    setter(index, 'applicationId', candidate?.id || '');
    setter(index, 'memberName', candidate?.memberName || '');
  };

  const setStarter = (index, key, value) => {
    setStarters((previous) => previous.map((entry, entryIndex) =>
      entryIndex === index ? { ...entry, [key]: value } : entry
    ));
  };

  const setSubstitute = (index, key, value) => {
    setSubstitutes((previous) => previous.map((entry, entryIndex) =>
      entryIndex === index ? { ...entry, [key]: value } : entry
    ));
  };

  const rosterData = () => ({
    eventId: selectedEventId,
    teamName,
    starters: starters.filter((entry) => entry.applicationId),
    substitutes: substitutes.filter((entry) => entry.applicationId),
    captainApplicationId,
    captainMemberName,
    synergyNotes,
  });

  const saveDraft = () => {
    const data = rosterData();
    if (!draftId && !canManage) {
      throw new Error('Only Game Managers can create roster drafts.');
    }
    const saved = draftId
      ? portalService.updateRosterDraft(draftId, data, currentUser)
      : portalService.createRosterProposal(data, currentUser);
    setDraftId(saved.id);
    onRefresh();
    return saved.id;
  };

  const handleSaveDraft = () => {
    setWorking(true);
    try {
      saveDraft();
      showToast('Roster draft saved.', 'success');
    } catch (error) {
      showToast(error.message, 'error');
    } finally {
      setWorking(false);
    }
  };

  const handleSubmitRoster = () => {
    setWorking(true);
    try {
      const id = saveDraft();
      portalService.submitRosterProposal(id, currentUser);
      setDraftId('');
      resetDraft(selectedEventId);
      onRefresh();
      showToast('Roster submitted for executive approval.', 'success');
    } catch (error) {
      showToast(error.message, 'error');
    } finally {
      setWorking(false);
    }
  };

  const handleSubmitDraft = (rosterId) => {
    setWorking(true);
    try {
      portalService.submitRosterProposal(rosterId, currentUser);
      onRefresh();
      showToast('Roster submitted for executive approval.', 'success');
    } catch (error) {
      showToast(error.message, 'error');
    } finally {
      setWorking(false);
    }
  };

  const editDraft = (roster) => {
    setSelectedEventId(roster.eventId);
    setDraftId(roster.id);
    setTeamName(roster.teamName);
    const event = events.find((item) => item.id === roster.eventId);
    const requiredSlots = Number(event?.startingPlayers || roster.starters.length);
    setStarters([
      ...roster.starters,
      ...Array.from({ length: Math.max(0, requiredSlots - roster.starters.length) }, (_, index) => ({
        role: TRYOUT_GAME_CONFIG[event?.game]?.roles[roster.starters.length + index] || `Additional slot ${index + 1}`,
        applicationId: '',
      })),
    ]);
    setSubstitutes([
      ...roster.substitutes,
      ...Array.from({ length: Math.max(0, Number(event?.substituteSlots || 0) - roster.substitutes.length) }, () => ({
        role: '',
        applicationId: '',
      })),
    ]);
    setCaptainApplicationId(roster.captainApplicationId || '');
    setCaptainMemberName(roster.captainMemberName || '');
    setSynergyNotes(roster.synergyNotes || '');
  };

  const rosterPlayers = isMember ? publicTryouts : tryouts;
  const getApplication = (id) => rosterPlayers.find((tryout) => tryout.id === id);
  const displayApplicant = (entry) => {
    const applicant = getApplication(entry.applicationId);
    const name = entry.memberName || applicant?.ign;
    return applicant ? `${name} · ${applicant.primaryRole}` : name || 'Applicant';
  };
  const publishedProposals = proposals.filter((proposal) => ['Published', 'Locked'].includes(proposal.status));

  return (
    <div className="space-y-5">
      {(canManage || canApprove || isEvaluator || isMember) && (
        <section className={cardClass}>
          <div className="mb-3 flex flex-wrap items-start justify-between gap-2">
            <div>
              <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900">
                <CalendarDays className="h-4 w-4 text-blue-600" />
                {isMember ? 'Available Tryouts' : 'Tryout Events'}
              </h3>
              <p className="mt-0.5 text-[11px] text-slate-500">
                {isMember ? 'Open events and deadlines.' : 'Schedules, stages, and application windows.'}
              </p>
            </div>
          </div>
          {events.length === 0 ? (
            <p className="rounded-xl bg-slate-50 p-4 text-xs text-slate-500">No tryout events are available in your scope.</p>
          ) : (
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              {events.map((event) => {
                const eventApplicants = tryouts.filter((tryout) => tryout.eventId === event.id);
                const hasCustomRequirements = event.eligibilityRequirements &&
                  event.eligibilityRequirements !== 'Eligibility requirements are set by the assigned Game Manager.';
                return (
                  <article key={event.id} className="rounded-xl border border-slate-200 bg-slate-50 p-3 sm:p-3.5">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="text-[9px] font-semibold uppercase tracking-wide text-blue-700 sm:text-[10px]">{event.game} · {event.division}</div>
                        <h4 className="mt-0.5 break-words text-[13px] font-bold leading-snug text-slate-900 sm:text-sm">{event.title}</h4>
                      </div>
                      <StatusBadge status={event.status} />
                    </div>
                    <div className="mt-2 grid grid-cols-2 gap-x-2 gap-y-1 text-[10px] leading-snug text-slate-600 sm:text-[11px]">
                      <span className="min-w-0"><strong className="font-medium text-slate-500">Tryout</strong> {dateLabel(event.startsAt)}</span>
                      <span className="min-w-0"><strong className="font-medium text-slate-500">Deadline</strong> {dateLabel(event.applicationDeadline)}</span>
                      <span className="min-w-0 truncate"><strong className="font-medium text-slate-500">Format</strong> {event.format}</span>
                      <span className="min-w-0 truncate"><strong className="font-medium text-slate-500">Roster</strong> {event.startingPlayers} starters · {event.substituteSlots} subs</span>
                    </div>
                    {hasCustomRequirements && (
                      <p className="mt-2 break-words text-[10px] leading-snug text-slate-500 sm:text-[11px]">Requirements: {event.eligibilityRequirements}</p>
                    )}
                    {!isMember && event.stages?.length > 0 && (
                      <div className="mt-2 flex flex-wrap gap-1">
                        {event.stages.map((stage) => <span key={stage} className="rounded-full bg-white px-2 py-0.5 text-[10px] text-slate-600">{stage}</span>)}
                      </div>
                    )}
                    <div className="mt-2 flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 pt-2">
                      {!isMember && <span className="text-[11px] text-slate-500">{eventApplicants.length} applicants</span>}
                      {isMember && event.status === 'open' && new Date(event.applicationDeadline) > new Date() && (
                        <button onClick={() => onApply(event.id)} className={`${buttonClass} w-full bg-blue-600 text-white hover:bg-blue-500 sm:w-auto`}>Apply</button>
                      )}
                      {canManage && (
                        <div className="flex flex-wrap gap-1.5">
                          <button
                            onClick={() => onEditEvent(event)}
                            className={`${buttonClass} inline-flex items-center gap-1 bg-white text-slate-700 ring-1 ring-slate-200`}
                          >
                            <Pencil className="h-3 w-3" /> Edit
                          </button>
                          <button
                            onClick={() => updateEventStatus(event, event.status === 'open' ? 'closed' : 'open')}
                            className={`${buttonClass} ${event.status === 'open' ? 'bg-rose-50 text-rose-700' : 'bg-emerald-50 text-emerald-700'}`}
                          >
                            {event.status === 'open' ? 'Close applications' : event.status === 'draft' ? 'Open applications' : 'Reopen applications'}
                          </button>
                        </div>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      )}

      {canManage && (
        <section className={cardClass}>
          <div className="mb-4">
            <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900">
              <Users className="h-4 w-4 text-indigo-600" />
              Competitive Roster Builder
            </h3>
            <p className="mt-1 text-xs text-slate-500">Choose shortlisted applicants, assign roles and captaincy, then submit the proposal for executive approval. Rankings are advisory.</p>
          </div>
          {events.length === 0 ? (
            <p className="rounded-xl bg-slate-50 p-4 text-xs text-slate-500">Create an event before building a roster.</p>
          ) : (
            <div className="space-y-4">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <label>
                  <span className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-slate-600">Tryout event</span>
                  <select
                    value={selectedEventId}
                    onChange={(event) => {
                      setSelectedEventId(event.target.value);
                      resetDraft(event.target.value);
                    }}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs"
                  >
                    {events.map((event) => <option key={event.id} value={event.id}>{event.title}</option>)}
                  </select>
                </label>
                <label>
                  <span className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-slate-600">Roster name</span>
                  <input value={teamName} onChange={(event) => setTeamName(event.target.value)} className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs" />
                </label>
              </div>

              {selectedEvent && (
                <>
                  {candidates.length === 0 && (
                    <p className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">
                      There are no shortlisted applicants for this event yet.
                    </p>
                  )}
                  {candidates.length > 0 && (
                    <div className="overflow-x-auto rounded-xl border border-slate-200">
                      <table className="w-full min-w-[560px] text-left text-[11px]">
                        <thead className="bg-slate-100 text-slate-500">
                          <tr>
                            <th className="px-3 py-2">Rank</th>
                            <th className="px-3 py-2">Player</th>
                            <th className="px-3 py-2">Preferred role</th>
                            <th className="px-3 py-2">Weighted score</th>
                            <th className="px-3 py-2">Evaluation criteria</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {candidates.map((candidate, index) => (
                            <tr key={candidate.id} className="bg-white">
                              <td className="px-3 py-2 font-mono text-slate-500">#{index + 1}</td>
                              <td className="px-3 py-2 font-semibold text-slate-800">{candidate.memberName || candidate.ign}</td>
                              <td className="px-3 py-2 text-slate-600">{candidate.primaryRole}</td>
                              <td className="px-3 py-2 font-bold text-blue-700">{getTryoutScore(candidate) ?? '—'}/10</td>
                              <td className="px-3 py-2">
                                <details>
                                  <summary className="cursor-pointer font-semibold text-blue-700">Compare</summary>
                                  <div className="mt-1 space-y-0.5">
                                    {(TRYOUT_GAME_CONFIG[candidate.game]?.criteria || []).map((criterion) => (
                                      <div key={criterion.key} className="flex justify-between gap-2 text-slate-600">
                                        <span>{criterion.label}</span>
                                        <strong>{candidate.scores?.[criterion.key] ?? '—'}</strong>
                                      </div>
                                    ))}
                                  </div>
                                </details>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                  <div className="space-y-2">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700">Starting players</h4>
                    {starters.map((entry, index) => (
                      <div key={`starter-${index}`} className="grid grid-cols-1 gap-2 rounded-xl border border-slate-200 bg-slate-50 p-2 sm:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
                        <select value={entry.role} onChange={(event) => setStarter(index, 'role', event.target.value)} className="rounded-lg border border-slate-300 bg-white px-2 py-2 text-xs">
                          {starterRoleOptions.map((role) => <option key={role}>{role}</option>)}
                        </select>
                        <select value={entry.applicationId ? getRosterSelectionKey(entry) : ''} onChange={(event) => assignCandidate(index, event.target.value, setStarter)} className="rounded-lg border border-slate-300 bg-white px-2 py-2 text-xs">
                          <option value="">Select a shortlisted player</option>
                          {candidates.map((candidate) => (
                            <option key={candidate.selectionKey} value={candidate.selectionKey}>
                              {candidate.memberName ? `${candidate.memberName} (${candidate.ign})` : candidate.ign} · {candidate.primaryRole} · {candidate.rank} · score {getTryoutScore(candidate) ?? '—'}
                            </option>
                          ))}
                        </select>
                      </div>
                    ))}
                  </div>

                  {substitutes.length > 0 && (
                    <div className="space-y-2">
                      <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700">Substitutes (up to {selectedEvent.substituteSlots})</h4>
                      {substitutes.map((entry, index) => (
                        <div key={`substitute-${index}`} className="grid grid-cols-1 gap-2 rounded-xl border border-slate-200 bg-slate-50 p-2 sm:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
                          <select value={entry.role} onChange={(event) => setSubstitute(index, 'role', event.target.value)} className="rounded-lg border border-slate-300 bg-white px-2 py-2 text-xs">
                            <option value="">Choose role</option>
                            {starterRoleOptions.map((role) => <option key={role}>{role}</option>)}
                          </select>
                          <select value={entry.applicationId ? getRosterSelectionKey(entry) : ''} onChange={(event) => assignCandidate(index, event.target.value, setSubstitute)} className="rounded-lg border border-slate-300 bg-white px-2 py-2 text-xs">
                            <option value="">Optional substitute</option>
                            {candidates.map((candidate) => (
                              <option key={candidate.selectionKey} value={candidate.selectionKey}>
                                {candidate.memberName ? `${candidate.memberName} (${candidate.ign})` : candidate.ign} · {candidate.primaryRole} · score {getTryoutScore(candidate) ?? '—'}
                              </option>
                            ))}
                          </select>
                        </div>
                      ))}
                    </div>
                  )}

                  <label className="block">
                    <span className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-slate-600">Team captain</span>
                    <select
                      value={captainApplicationId ? getRosterSelectionKey({ applicationId: captainApplicationId, memberName: captainMemberName }) : ''}
                      onChange={(event) => {
                        const candidate = candidates.find((item) => item.selectionKey === event.target.value);
                        setCaptainApplicationId(candidate?.id || '');
                        setCaptainMemberName(candidate?.memberName || '');
                      }}
                      className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs"
                    >
                      <option value="">Select a starter as captain</option>
                      {starters.filter((entry) => entry.applicationId).map((entry) => {
                        const candidate = candidates.find((item) => item.selectionKey === getRosterSelectionKey(entry));
                        return candidate ? <option key={candidate.selectionKey} value={candidate.selectionKey}>{candidate.memberName || candidate.ign} · {entry.role}</option> : null;
                      })}
                    </select>
                  </label>
                  <label className="block">
                    <span className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-slate-600">Team composition and synergy notes</span>
                    <textarea
                      rows={2}
                      value={synergyNotes}
                      onChange={(event) => setSynergyNotes(event.target.value)}
                      className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs"
                      placeholder="Record qualitative considerations for executive review."
                    />
                  </label>

                  <div className="flex flex-wrap justify-end gap-2">
                    <button disabled={working} onClick={handleSaveDraft} className={`${buttonClass} border border-slate-300 bg-white text-slate-700`}>
                      {working ? 'Saving...' : 'Save draft'}
                    </button>
                    {canManage && (
                      <button disabled={working} onClick={handleSubmitRoster} className={`${buttonClass} inline-flex items-center gap-1 bg-indigo-600 text-white hover:bg-indigo-500`}>
                        <Send className="h-3 w-3" /> Submit for approval
                      </button>
                    )}
                  </div>
                </>
              )}
            </div>
          )}
          {proposals.filter((proposal) => proposal.status === 'Draft').map((proposal) => (
            <div key={proposal.id} className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 p-3 text-xs">
              <span><strong>{proposal.teamName}</strong> · {proposal.game} · Draft</span>
              <div className="flex flex-wrap gap-2">
                <button onClick={() => editDraft(proposal)} className={`${buttonClass} bg-slate-100 text-slate-700`}>Edit draft</button>
                <button
                  disabled={working}
                  onClick={() => handleSubmitDraft(proposal.id)}
                  className={`${buttonClass} bg-indigo-600 text-white hover:bg-indigo-500`}
                >
                  {working ? 'Submitting...' : 'Submit for approval'}
                </button>
              </div>
            </div>
          ))}
        </section>
      )}

      {(canApprove || canManage || isMember) && (
        <section className={cardClass}>
          <div className="mb-3">
            <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900">
              <ShieldCheck className="h-4 w-4 text-emerald-600" />
              {isMember ? 'Published Competitive Rosters' : canApprove ? 'Roster Approval & Publication' : 'Roster Proposals'}
            </h3>
          </div>
          {proposals.length === 0 ? (
            <p className="rounded-xl bg-slate-50 p-4 text-xs text-slate-500">No roster proposals yet.</p>
          ) : (
            <div className="space-y-3">
              {(isMember ? publishedProposals : proposals).map((proposal) => (
                <article key={proposal.id} className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <h4 className="text-sm font-bold text-slate-900">{proposal.teamName}</h4>
                      <p className="text-[11px] text-slate-500">{proposal.game} · {proposal.division} · {events.find((event) => event.id === proposal.eventId)?.format || ''}</p>
                    </div>
                    <StatusBadge status={proposal.status} />
                  </div>
                  <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <h5 className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Starters</h5>
                      {proposal.starters.map((entry) => (
                        <p key={`${entry.applicationId}-${entry.role}`} className="mt-1 text-xs text-slate-700">
                          <strong>{displayApplicant(entry)}</strong> · {entry.role}
                          {proposal.captainApplicationId === entry.applicationId && (proposal.captainMemberName || '') === (entry.memberName || '') ? ' · Captain' : ''}
                        </p>
                      ))}
                    </div>
                    {proposal.synergyNotes && <p className="mt-3 rounded-lg bg-white p-2 text-[11px] text-slate-600">{proposal.synergyNotes}</p>}
                    <div>
                      <h5 className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Substitutes</h5>
                      {proposal.substitutes.length ? proposal.substitutes.map((entry) => (
                        <p key={`${entry.applicationId}-${entry.role}`} className="mt-1 text-xs text-slate-700">
                          <strong>{displayApplicant(entry)}</strong> · {entry.role || 'Substitute'}
                        </p>
                      )) : <p className="mt-1 text-xs text-slate-400">None assigned</p>}
                    </div>
                  </div>
                  {canApprove && (
                    <div className="mt-3 flex flex-wrap justify-end gap-2 border-t border-slate-200 pt-2">
                      {proposal.status === 'Pending Approval' && (
                        <button onClick={() => {
                          try {
                            portalService.approveRosterProposal(proposal.id, currentUser);
                            onRefresh();
                          } catch (error) {
                            showToast(error.message, 'error');
                          }
                        }} className={`${buttonClass} inline-flex items-center gap-1 bg-emerald-600 text-white`}>
                          <Check className="h-3 w-3" /> Approve
                        </button>
                      )}
                      {proposal.status === 'Approved' && (
                        <button onClick={() => {
                          try {
                            portalService.publishRosterProposal(proposal.id, currentUser);
                            onRefresh();
                          } catch (error) {
                            showToast(error.message, 'error');
                          }
                        }} className={`${buttonClass} bg-blue-600 text-white`}>Publish</button>
                      )}
                      {proposal.status === 'Published' && (
                        <button onClick={() => {
                          try {
                            portalService.lockRosterProposal(proposal.id, currentUser);
                            onRefresh();
                          } catch (error) {
                            showToast(error.message, 'error');
                          }
                        }} className={`${buttonClass} inline-flex items-center gap-1 bg-slate-800 text-white`}>
                          <LockKeyhole className="h-3 w-3" /> Lock roster
                        </button>
                      )}
                    </div>
                  )}
                  <details className="mt-3 border-t border-slate-200 pt-2">
                    <summary className="cursor-pointer text-[11px] font-semibold text-slate-500">Revision history ({proposal.revisions?.length || 0})</summary>
                    <div className="mt-2 space-y-1">
                      {(proposal.revisions || []).map((revision) => (
                        <p key={revision.id} className="text-[10px] text-slate-500">
                          {revision.changedAt} · {revision.changedBy} · {revision.snapshot.status} · {revision.snapshot.starters.length} starter(s)
                        </p>
                      ))}
                    </div>
                  </details>
                </article>
              ))}
              {isMember && publishedProposals.length === 0 && <p className="text-xs text-slate-500">No rosters have been published yet.</p>}
            </div>
          )}
        </section>
      )}
    </div>
  );
};

export default TryoutOperations;
