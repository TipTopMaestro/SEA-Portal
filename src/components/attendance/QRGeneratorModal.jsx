import React, { useState } from 'react';
import Modal from '../common/Modal';
import { useAuth } from '../../context/AuthContext';
import { useNotification } from '../../context/NotificationContext';
import { portalService } from '../../services/portalService';
import { CalendarPlus, CheckCircle2 } from 'lucide-react';

const QRGeneratorModal = ({ isOpen, onClose, onCreated }) => {
  const { user: currentOfficer } = useAuth();
  const { showToast } = useNotification();
  const [formData, setFormData] = useState({
    title: 'Tactical FPS Scrimmage: Session A',
    type: 'scrimmage',
    location: 'DNSC ICT Lab 3 / Discord SEA Server',
    durationMinutes: 60,
    expectedAttendees: 20,
  });
  const [submitting, setSubmitting] = useState(false);
  const [createdSession, setCreatedSession] = useState(null);

  const handleCreate = (e) => {
    e.preventDefault();
    if (!formData.title.trim()) {
      showToast('Event title is required', 'warning');
      return;
    }

    setSubmitting(true);
    try {
      const expiresAt = new Date(
        Date.now() + formData.durationMinutes * 60 * 1000
      ).toISOString();

      const newEvent = portalService.createAttendanceEvent(
        {
          ...formData,
          expiresAt,
        },
        currentOfficer
      );

      setCreatedSession(newEvent);
      onCreated();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleClose = () => {
    setCreatedSession(null);
    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleClose}
      title={createdSession ? 'Session Created' : 'Create Attendance Session'}
      subtitle={
        createdSession
          ? 'Your attendance session is ready.'
          : 'Set up an attendance session for scrimmages, booths, or assemblies.'
      }
      maxWidth="max-w-md"
    >
      <form
        onSubmit={handleCreate}
        className="space-y-4"
        hidden={Boolean(createdSession)}
      >
        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 font-display mb-1">
            Event Title *
          </label>
          <input
            type="text"
            value={formData.title}
            onChange={(e) => setFormData({ ...formData, title: e.target.value })}
            placeholder="e.g. Weekly Valorant Scrimmage Match"
            className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-300 text-slate-900 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 font-display mb-1">
            Session Type *
          </label>
          <div className="grid grid-cols-2 gap-2">
            {[
              { id: 'scrimmage', label: 'Scrimmage' },
              { id: 'booth', label: 'Campus Booth' },
              { id: 'assembly', label: 'General Assembly' },
              { id: 'tournament', label: 'Tournament' },
            ].map((type) => (
              <button
                type="button"
                key={type.id}
                onClick={() => setFormData({ ...formData, type: type.id })}
                className={`py-2 px-3 rounded-xl text-xs font-semibold uppercase tracking-wider font-display border transition-all cursor-pointer ${
                  formData.type === type.id
                    ? 'border-blue-500 bg-blue-50 text-blue-900 ring-2 ring-blue-500/20 font-bold'
                    : 'border-slate-200 bg-slate-50 text-slate-600'
                }`}
              >
                {type.label}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 font-display mb-1">
            Location / Arena
          </label>
          <input
            type="text"
            value={formData.location}
            onChange={(e) => setFormData({ ...formData, location: e.target.value })}
            placeholder="e.g. ICT Lab 3 or Audio-Visual Center"
            className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-300 text-slate-900 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
          />
        </div>

        <div className="grid grid-cols-1 min-[420px]:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 font-display mb-1">
              Session Duration
            </label>
            <select
              value={formData.durationMinutes}
              onChange={(e) =>
                setFormData({ ...formData, durationMinutes: Number(e.target.value) })
              }
              className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-300 text-slate-900 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
            >
              <option value={15}>15 Minutes</option>
              <option value={30}>30 Minutes</option>
              <option value={60}>60 Minutes (1 Hour)</option>
              <option value={120}>120 Minutes (2 Hours)</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 font-display mb-1">
              Expected Attendees
            </label>
            <input
              type="number"
              value={formData.expectedAttendees}
              onChange={(e) =>
                setFormData({ ...formData, expectedAttendees: e.target.value })
              }
              className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-300 text-slate-900 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
            />
          </div>
        </div>

        <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-500 hover:text-slate-800 cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 text-white font-semibold font-display tracking-wider uppercase text-xs shadow-md shadow-blue-500/20 transition-all flex items-center gap-2 cursor-pointer"
          >
            <CalendarPlus className="w-4 h-4" />
            <span>{submitting ? 'Creating...' : 'Create Session'}</span>
          </button>
        </div>
      </form>
      {createdSession && (
        <div className="flex flex-col items-center gap-3 py-2 text-center">
          <CheckCircle2 className="h-12 w-12 text-emerald-500" />
          <div>
            <h4 className="text-sm font-bold text-slate-900">
              {createdSession.title}
            </h4>
            <p className="mt-1 text-xs text-slate-500">
              The attendance session was created successfully.
            </p>
          </div>
          <button
            type="button"
            onClick={handleClose}
            className="mt-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-xs font-semibold uppercase tracking-wider text-white transition-colors hover:bg-emerald-500"
          >
            Done
          </button>
        </div>
      )}
    </Modal>
  );
};

export default QRGeneratorModal;
