import React, { useEffect, useMemo, useState } from 'react';
import Modal from '../common/Modal';
import { useAuth } from '../../context/AuthContext';
import { useNotification } from '../../context/NotificationContext';
import { portalService } from '../../services/portalService';
import { INITIAL_GAMES } from '../../services/mockData';
import { TOURNAMENT_FORMATS, TRYOUT_DIVISIONS, TRYOUT_GAME_CONFIG } from '../../services/tryoutConfig';

const toLocalDateTime = (date) => {
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
  return local.toISOString().slice(0, 16);
};

const getDefaults = (game, manager) => {
  const now = new Date();
  const deadline = new Date(now.getTime() + 5 * 24 * 60 * 60 * 1000);
  const startsAt = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
  return {
    title: `${game} Tryout`,
    game,
    division: TRYOUT_DIVISIONS[0],
    format: TOURNAMENT_FORMATS[0],
    customFormat: '',
    status: 'draft',
    startsAt: toLocalDateTime(startsAt),
    applicationDeadline: toLocalDateTime(deadline),
    startingPlayers: TRYOUT_GAME_CONFIG[game]?.startingPlayers || 1,
    substituteSlots: 2,
    eligibilityRequirements: '',
    stages: 'Screening, Tryout Session, Final Evaluation',
    assignedEvaluatorIds: manager?.role === 'game_manager' || manager?.role === 'evaluator' ? [manager.id] : [],
  };
};

const getEventForm = (event) => ({
  ...event,
  format: TOURNAMENT_FORMATS.includes(event.format) ? event.format : 'Custom',
  customFormat: TOURNAMENT_FORMATS.includes(event.format) ? '' : event.format,
  startsAt: toLocalDateTime(new Date(event.startsAt)),
  applicationDeadline: toLocalDateTime(new Date(event.applicationDeadline)),
  stages: Array.isArray(event.stages) ? event.stages.join(', ') : String(event.stages || ''),
  assignedEvaluatorIds: event.assignedEvaluatorIds || [],
});

const inputClass = 'w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-xs text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-500/20';
const labelClass = 'mb-1 block text-xs font-semibold uppercase tracking-wider text-slate-700';

const TryoutEventModal = ({ isOpen, onClose, onSaved, tryoutEvent, assignedGames = [] }) => {
  const { user } = useAuth();
  const { showToast } = useNotification();
  const isEditing = Boolean(tryoutEvent);
  const permittedGames = useMemo(() => INITIAL_GAMES.filter((game) =>
    user?.role === 'admin' || assignedGames.some((assigned) =>
      game.name.toLowerCase().includes(assigned.toLowerCase()) ||
      assigned.toLowerCase().includes(game.name.toLowerCase())
    )
  ), [assignedGames, user?.role]);
  const [form, setForm] = useState(() => getDefaults(permittedGames[0]?.name || 'Valorant', user));
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (isOpen && permittedGames.length) {
      setForm(tryoutEvent ? getEventForm(tryoutEvent) : getDefaults(permittedGames[0].name, user));
    }
  }, [isOpen, permittedGames, tryoutEvent, user]);

  const eligibleEvaluators = useMemo(() => portalService.getUsers().filter((candidate) =>
    ['admin', 'game_manager', 'evaluator'].includes(candidate.role) &&
    (candidate.role === 'admin' || candidate.assignedGames?.some((game) =>
      game.toLowerCase() === form.game.toLowerCase()
    ))
  ), [form.game]);

  const changeGame = (game) => setForm((previous) => ({
    ...previous,
    ...getDefaults(game, user),
    division: previous.division,
    assignedEvaluatorIds: user?.role === 'game_manager' ? [user.id] : [],
  }));

  const handleSubmit = (submitEvent) => {
    submitEvent.preventDefault();
    setSubmitting(true);
    try {
      const data = {
        ...form,
        format: form.format === 'Custom' ? form.customFormat : form.format,
        stages: form.stages.split(','),
      };
      if (isEditing) {
        delete data.status;
        portalService.updateTryoutEvent(tryoutEvent.id, data, user);
        showToast('Tryout event updated.', 'success');
      } else {
        portalService.createTryoutEvent(data, user);
        showToast('Tryout event created as a draft.', 'success');
      }
      onSaved();
      onClose();
    } catch (error) {
      showToast(error.message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const toggleEvaluator = (id) => setForm((previous) => ({
    ...previous,
    assignedEvaluatorIds: previous.assignedEvaluatorIds.includes(id)
      ? previous.assignedEvaluatorIds.filter((assignedId) => assignedId !== id)
      : [...previous.assignedEvaluatorIds, id],
  }));

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={isEditing ? 'Edit Tryout Event' : 'Create Tryout Event'} subtitle="Configure the tryout schedule, roster size, format, requirements, and evaluators." maxWidth="max-w-2xl">
      {permittedGames.length === 0 ? (
        <p className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">No games are assigned to your account.</p>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label>
              <span className={labelClass}>Event title</span>
              <input required value={form.title} onChange={(event) => setForm((p) => ({ ...p, title: event.target.value }))} className={inputClass} />
            </label>
            <label>
              <span className={labelClass}>Game</span>
              <select disabled={isEditing} value={form.game} onChange={(event) => changeGame(event.target.value)} className={`${inputClass} disabled:cursor-not-allowed disabled:opacity-60`}>
                {permittedGames.map((game) => <option key={game.id}>{game.name}</option>)}
              </select>
              {isEditing && <span className="mt-1 block text-[10px] text-slate-500">The game is fixed after an event is created.</span>}
            </label>
            <label>
              <span className={labelClass}>Division</span>
              <select value={form.division} onChange={(event) => setForm((p) => ({ ...p, division: event.target.value }))} className={inputClass}>
                {TRYOUT_DIVISIONS.map((division) => <option key={division}>{division}</option>)}
              </select>
            </label>
            <label>
              <span className={labelClass}>Tournament format</span>
              <select value={form.format} onChange={(event) => setForm((p) => ({ ...p, format: event.target.value }))} className={inputClass}>
                {TOURNAMENT_FORMATS.map((format) => <option key={format}>{format}</option>)}
              </select>
            </label>
            {form.format === 'Custom' && (
              <label className="sm:col-span-2">
                <span className={labelClass}>Custom format</span>
                <input required value={form.customFormat} onChange={(event) => setForm((p) => ({ ...p, customFormat: event.target.value }))} className={inputClass} />
              </label>
            )}
            <label>
              <span className={labelClass}>Tryout date and time</span>
              <input type="datetime-local" required value={form.startsAt} onChange={(event) => setForm((p) => ({ ...p, startsAt: event.target.value }))} className={inputClass} />
            </label>
            <label>
              <span className={labelClass}>Application deadline</span>
              <input type="datetime-local" required value={form.applicationDeadline} onChange={(event) => setForm((p) => ({ ...p, applicationDeadline: event.target.value }))} className={inputClass} />
            </label>
            <label>
              <span className={labelClass}>Starting roster size</span>
              <input type="number" min="1" required value={form.startingPlayers} onChange={(event) => setForm((p) => ({ ...p, startingPlayers: event.target.value }))} className={inputClass} />
            </label>
            <label>
              <span className={labelClass}>Substitute slots</span>
              <input type="number" min="0" required value={form.substituteSlots} onChange={(event) => setForm((p) => ({ ...p, substituteSlots: event.target.value }))} className={inputClass} />
            </label>
            <label className="sm:col-span-2">
              <span className={labelClass}>Eligibility requirements</span>
              <textarea rows={2} value={form.eligibilityRequirements} onChange={(event) => setForm((p) => ({ ...p, eligibilityRequirements: event.target.value }))} placeholder="Set requirements for this event; no eligibility rules are assumed by the portal." className={inputClass} />
            </label>
            <label className="sm:col-span-2">
              <span className={labelClass}>Tryout stages (comma-separated)</span>
              <input value={form.stages} onChange={(event) => setForm((p) => ({ ...p, stages: event.target.value }))} className={inputClass} />
            </label>
          </div>

          <fieldset className="rounded-xl border border-slate-200 p-3">
            <legend className="px-1 text-xs font-semibold uppercase tracking-wider text-slate-700">Assigned evaluators</legend>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {eligibleEvaluators.map((candidate) => (
                <label key={candidate.id} className="flex items-center gap-2 text-xs text-slate-700">
                  <input
                    type="checkbox"
                    checked={form.assignedEvaluatorIds.includes(candidate.id)}
                    onChange={() => toggleEvaluator(candidate.id)}
                  />
                  {candidate.name}
                </label>
              ))}
              {eligibleEvaluators.length === 0 && <span className="text-xs text-slate-500">No evaluator accounts are assigned to this game yet.</span>}
            </div>
          </fieldset>

          <div className="flex flex-col-reverse justify-end gap-2 border-t border-slate-100 pt-3 sm:flex-row">
            <button type="button" onClick={onClose} className="rounded-xl px-4 py-2 text-xs font-semibold text-slate-500">Cancel</button>
            <button type="submit" disabled={submitting} className="rounded-xl bg-blue-600 px-5 py-2.5 text-xs font-semibold uppercase tracking-wider text-white disabled:opacity-50">
              {submitting ? 'Saving...' : isEditing ? 'Save Changes' : 'Create Draft Event'}
            </button>
          </div>
        </form>
      )}
    </Modal>
  );
};

export default TryoutEventModal;
