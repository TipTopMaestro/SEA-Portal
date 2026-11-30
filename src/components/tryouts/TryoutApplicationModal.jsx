import React, { useEffect, useMemo, useState } from 'react';
import Modal from '../common/Modal';
import { useAuth } from '../../context/AuthContext';
import { useNotification } from '../../context/NotificationContext';
import { portalService } from '../../services/portalService';
import { INITIAL_GAMES } from '../../services/mockData';
import { TRYOUT_DIVISIONS, TRYOUT_GAME_CONFIG } from '../../services/tryoutConfig';
import { Send, Users, User } from 'lucide-react';

const initialForm = (user) => ({
  type: 'individual',
  applicantName: user?.name || '',
  ign: user?.ign || '',
  studentId: user?.studentId || '',
  email: user?.email || '',
  discord: user?.discord || '',
  eventId: '',
  game: 'Valorant',
  division: TRYOUT_DIVISIONS[0],
  playerId: '',
  currentRank: '',
  peakRank: '',
  primaryRole: TRYOUT_GAME_CONFIG.Valorant.roles[0],
  secondaryRole: '',
  gameMode: 'Multiplayer',
  preferredCharacter: '',
  availability: '',
  competitiveExperience: '',
  trackerUrl: '',
  evidenceName: '',
  evidenceDataUrl: '',
  teamMembers: '',
  notes: '',
});

const inputClass = 'w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-xs text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-500/20';
const labelClass = 'mb-1 block text-xs font-semibold uppercase tracking-wider text-slate-700 font-display';

const TryoutApplicationModal = ({ isOpen, onClose, onCreated, initialEventId = '' }) => {
  const { user } = useAuth();
  const { showToast } = useNotification();
  const [formData, setFormData] = useState(() => initialForm(user));
  const [events, setEvents] = useState([]);
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    const openEvents = portalService.getTryoutEvents().filter((event) =>
      event.status === 'open' && new Date(event.applicationDeadline) > new Date()
    );
    setEvents(openEvents);
    setFormData((previous) => {
      const firstEvent = openEvents.find((event) => event.id === initialEventId) || openEvents.find((event) =>
        event.game === previous.game && event.division === previous.division
      ) || openEvents[0];
      return {
        ...initialForm(user),
        ...(firstEvent ? {
          eventId: firstEvent.id,
          game: firstEvent.game,
          division: firstEvent.division,
          primaryRole: TRYOUT_GAME_CONFIG[firstEvent.game]?.roles[0] || '',
        } : {}),
      };
    });
    setErrors({});
  }, [initialEventId, isOpen, user]);

  const availableEvents = useMemo(() => events.filter((event) =>
    event.game === formData.game && event.division === formData.division
  ), [events, formData.game, formData.division]);
  const gameConfig = TRYOUT_GAME_CONFIG[formData.game];
  const isIndividualOnly = formData.game === 'Tekken 8';

  const setEventForSelection = (game, division) => {
    const event = events.find((item) => item.game === game && item.division === division);
    setFormData((previous) => ({
      ...previous,
      game,
      division,
      eventId: event?.id || '',
      primaryRole: TRYOUT_GAME_CONFIG[game]?.roles[0] || '',
      secondaryRole: '',
      type: game === 'Tekken 8' ? 'individual' : previous.type,
    }));
  };

  const handleChange = (event) => {
    const { name, value } = event.target;
    setFormData((previous) => ({ ...previous, [name]: value }));
    if (errors[name]) setErrors((previous) => ({ ...previous, [name]: '' }));
  };

  const handleEvidence = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/') || file.size > 1024 * 1024) {
      showToast('Choose an image no larger than 1 MB.', 'warning');
      event.target.value = '';
      return;
    }
    const reader = new FileReader();
    reader.onload = () => setFormData((previous) => ({
      ...previous,
      evidenceName: file.name,
      evidenceDataUrl: String(reader.result || ''),
    }));
    reader.onerror = () => showToast('Unable to read the selected evidence file.', 'error');
    reader.readAsDataURL(file);
  };

  const validate = () => {
    const nextErrors = {};
    if (!formData.eventId) nextErrors.eventId = 'Select an open tryout event.';
    if (!formData.ign.trim()) nextErrors.ign = 'In-game name is required.';
    if (!formData.playerId.trim()) nextErrors.playerId = 'Player ID is required.';
    if (!formData.currentRank.trim()) nextErrors.currentRank = 'Current rank is required.';
    if (!formData.peakRank.trim()) nextErrors.peakRank = 'Peak rank is required.';
    if (!formData.primaryRole) nextErrors.primaryRole = 'Choose a preferred role.';
    if (!formData.availability.trim()) nextErrors.availability = 'Availability is required.';
    if (formData.type === 'team') {
      const players = formData.teamMembers.split(',').map((member) => member.trim()).filter(Boolean);
      const event = events.find((item) => item.id === formData.eventId);
      if (players.length < Number(event?.startingPlayers || 1)) {
        nextErrors.teamMembers = `List at least ${event?.startingPlayers || 1} team members, separated by commas.`;
      }
    }
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    if (!validate()) return;
    setSubmitting(true);
    try {
      portalService.createTryoutApplication(formData, user);
      showToast('Tryout application submitted. You can track its status on this page.', 'success');
      onCreated();
      onClose();
    } catch (error) {
      showToast(error.message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Tryout Application"
      subtitle="Choose an open event and provide the game-specific player details."
      maxWidth="max-w-3xl"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div>
            <label className={labelClass} htmlFor="tryout-game">Game</label>
            <select
              id="tryout-game"
              value={formData.game}
              onChange={(event) => setEventForSelection(event.target.value, formData.division)}
              className={inputClass}
            >
              {INITIAL_GAMES.map((game) => <option key={game.id}>{game.name}</option>)}
            </select>
          </div>
          <div>
            <label className={labelClass} htmlFor="tryout-division">Division</label>
            <select
              id="tryout-division"
              value={formData.division}
              onChange={(event) => setEventForSelection(formData.game, event.target.value)}
              className={inputClass}
            >
              {TRYOUT_DIVISIONS.map((division) => <option key={division}>{division}</option>)}
            </select>
          </div>
          <div>
            <label className={labelClass} htmlFor="tryout-event">Open tryout event</label>
            <select
              id="tryout-event"
              name="eventId"
              value={formData.eventId}
              onChange={(event) => setFormData((previous) => ({ ...previous, eventId: event.target.value }))}
              className={`${inputClass} ${errors.eventId ? 'border-rose-500' : ''}`}
            >
              <option value="">Select an event</option>
              {availableEvents.map((event) => (
                <option key={event.id} value={event.id}>
                  {event.title} · {new Date(event.startsAt).toLocaleString()}
                </option>
              ))}
            </select>
            {errors.eventId && <p className="mt-1 text-[11px] text-rose-600">{errors.eventId}</p>}
          </div>
        </div>

        {!availableEvents.length && (
          <p className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">
            No open event is available for this game and division. Try another selection or check back later.
          </p>
        )}

        {formData.eventId && (() => {
          const event = events.find((item) => item.id === formData.eventId);
          return (
            <div className="rounded-xl border border-blue-100 bg-blue-50/60 p-3 text-xs text-slate-700">
              <div className="font-semibold text-blue-900">{event?.title} · {event?.format}</div>
              <div className="mt-1">Application deadline: {new Date(event?.applicationDeadline).toLocaleString()}</div>
              <div>Eligibility requirements: {event?.eligibilityRequirements || 'Contact the Game Manager for details.'}</div>
            </div>
          );
        })()}

        {!isIndividualOnly && (
          <div className="grid grid-cols-1 gap-2 min-[420px]:grid-cols-2">
            {[
              { value: 'individual', label: 'Individual player', Icon: User },
              { value: 'team', label: 'Team entry', Icon: Users },
            ].map(({ value, label }) => (
              <button
                key={value}
                type="button"
                onClick={() => setFormData((previous) => ({ ...previous, type: value }))}
                className={`flex items-center gap-2 rounded-xl border p-3 text-left text-xs font-semibold transition-colors ${
                  formData.type === value ? 'border-blue-400 bg-blue-50 text-blue-900' : 'border-slate-200 bg-white text-slate-600'
                }`}
              >
                {value === 'team' ? <Users className="h-4 w-4" /> : <User className="h-4 w-4" />} {label}
              </button>
            ))}
          </div>
        )}

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label className={labelClass} htmlFor="tryout-ign">{formData.type === 'team' ? 'Team name' : 'In-game name'}</label>
            <input id="tryout-ign" name="ign" value={formData.ign} onChange={handleChange} className={`${inputClass} ${errors.ign ? 'border-rose-500' : ''}`} />
            {errors.ign && <p className="mt-1 text-[11px] text-rose-600">{errors.ign}</p>}
          </div>
          <div>
            <label className={labelClass} htmlFor="tryout-player-id">In-game player ID</label>
            <input id="tryout-player-id" name="playerId" value={formData.playerId} onChange={handleChange} className={`${inputClass} ${errors.playerId ? 'border-rose-500' : ''}`} />
            {errors.playerId && <p className="mt-1 text-[11px] text-rose-600">{errors.playerId}</p>}
          </div>
          <div>
            <label className={labelClass} htmlFor="tryout-current-rank">Current rank</label>
            <input id="tryout-current-rank" name="currentRank" value={formData.currentRank} onChange={handleChange} className={`${inputClass} ${errors.currentRank ? 'border-rose-500' : ''}`} />
            {errors.currentRank && <p className="mt-1 text-[11px] text-rose-600">{errors.currentRank}</p>}
          </div>
          <div>
            <label className={labelClass} htmlFor="tryout-peak-rank">Peak rank</label>
            <input id="tryout-peak-rank" name="peakRank" value={formData.peakRank} onChange={handleChange} className={`${inputClass} ${errors.peakRank ? 'border-rose-500' : ''}`} />
            {errors.peakRank && <p className="mt-1 text-[11px] text-rose-600">{errors.peakRank}</p>}
          </div>
          <div>
            <label className={labelClass} htmlFor="tryout-primary-role">Preferred role</label>
            <select id="tryout-primary-role" name="primaryRole" value={formData.primaryRole} onChange={handleChange} className={`${inputClass} ${errors.primaryRole ? 'border-rose-500' : ''}`}>
              {gameConfig?.roles.map((role) => <option key={role}>{role}</option>)}
            </select>
          </div>
          <div>
            <label className={labelClass} htmlFor="tryout-secondary-role">Secondary role</label>
            <select id="tryout-secondary-role" name="secondaryRole" value={formData.secondaryRole} onChange={handleChange} className={inputClass}>
              <option value="">None</option>
              {gameConfig?.roles.filter((role) => role !== formData.primaryRole).map((role) => <option key={role}>{role}</option>)}
            </select>
          </div>
          {formData.game === 'Call of Duty: Mobile' && (
            <div>
              <label className={labelClass} htmlFor="tryout-game-mode">Game mode</label>
              <select id="tryout-game-mode" name="gameMode" value={formData.gameMode} onChange={handleChange} className={inputClass}>
                <option>Multiplayer</option>
              </select>
            </div>
          )}
          {formData.game === 'Tekken 8' && (
            <div>
              <label className={labelClass} htmlFor="tryout-character">Preferred character</label>
              <input id="tryout-character" name="preferredCharacter" value={formData.preferredCharacter} onChange={handleChange} className={inputClass} />
            </div>
          )}
          <div>
            <label className={labelClass} htmlFor="tryout-availability">Availability</label>
            <input id="tryout-availability" name="availability" value={formData.availability} onChange={handleChange} placeholder="Days and times available" className={`${inputClass} ${errors.availability ? 'border-rose-500' : ''}`} />
            {errors.availability && <p className="mt-1 text-[11px] text-rose-600">{errors.availability}</p>}
          </div>
          <div>
            <label className={labelClass} htmlFor="tryout-profile-url">Player profile / tracker URL</label>
            <input id="tryout-profile-url" name="trackerUrl" type="url" value={formData.trackerUrl} onChange={handleChange} className={inputClass} />
          </div>
        </div>

        {formData.type === 'team' && (
          <div>
            <label className={labelClass} htmlFor="tryout-team-members">Team member IGNs</label>
            <textarea id="tryout-team-members" name="teamMembers" rows={2} value={formData.teamMembers} onChange={handleChange} placeholder="List each team member, separated by commas." className={`${inputClass} ${errors.teamMembers ? 'border-rose-500' : ''}`} />
            {errors.teamMembers && <p className="mt-1 text-[11px] text-rose-600">{errors.teamMembers}</p>}
          </div>
        )}

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label className={labelClass} htmlFor="tryout-experience">Competitive experience</label>
            <textarea id="tryout-experience" name="competitiveExperience" rows={2} value={formData.competitiveExperience} onChange={handleChange} className={inputClass} />
          </div>
          <div>
            <label className={labelClass} htmlFor="tryout-evidence">Supporting screenshot</label>
            <input id="tryout-evidence" type="file" accept="image/*" onChange={handleEvidence} className={`${inputClass} file:mr-2 file:rounded-lg file:border-0 file:bg-blue-50 file:px-2 file:py-1 file:text-[11px]`} />
            <p className="mt-1 text-[10px] text-slate-500">{formData.evidenceName || 'Optional image, up to 1 MB.'}</p>
          </div>
        </div>

        <div>
          <label className={labelClass} htmlFor="tryout-notes">Additional notes</label>
          <textarea id="tryout-notes" name="notes" rows={2} value={formData.notes} onChange={handleChange} className={inputClass} />
        </div>

        <div className="flex flex-col-reverse justify-end gap-2 border-t border-slate-100 pt-3 sm:flex-row">
          <button type="button" onClick={onClose} className="rounded-xl px-4 py-2 text-xs font-semibold text-slate-500 hover:text-slate-800">Cancel</button>
          <button type="submit" disabled={submitting || !availableEvents.length} className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 px-5 py-2.5 text-xs font-semibold uppercase tracking-wider text-white shadow-md shadow-blue-500/20 disabled:cursor-not-allowed disabled:opacity-50">
            <Send className="h-3.5 w-3.5" />
            {submitting ? 'Submitting...' : 'Submit Application'}
          </button>
        </div>
      </form>
    </Modal>
  );
};

export default TryoutApplicationModal;
