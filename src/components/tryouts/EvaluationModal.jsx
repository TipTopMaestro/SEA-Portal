import React, { useEffect, useMemo, useState } from 'react';
import Modal from '../common/Modal';
import { useAuth } from '../../context/AuthContext';
import { useNotification } from '../../context/NotificationContext';
import { portalService } from '../../services/portalService';
import { calculateWeightedScore, TRYOUT_GAME_CONFIG } from '../../services/tryoutConfig';
import { ExternalLink, Check } from 'lucide-react';

const EvaluationModal = ({ isOpen, onClose, tryout, onEvaluated }) => {
  const { user: evaluator } = useAuth();
  const { showToast } = useNotification();
  const criteria = useMemo(() => TRYOUT_GAME_CONFIG[tryout?.game]?.criteria || [], [tryout?.game]);
  const [scores, setScores] = useState({});
  const [details, setDetails] = useState({
    remarks: '',
    strengths: '',
    weaknesses: '',
    recommendation: '',
    matchResults: '',
  });
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!tryout) return;
    setScores(Object.fromEntries(criteria.map((criterion) => [
      criterion.key,
      tryout.scores?.[criterion.key] ?? 8,
    ])));
    setDetails({
      remarks: tryout.evaluationDetails?.remarks || tryout.evaluatorNotes || '',
      strengths: tryout.evaluationDetails?.strengths || '',
      weaknesses: tryout.evaluationDetails?.weaknesses || '',
      recommendation: tryout.evaluationDetails?.recommendation || '',
      matchResults: tryout.evaluationDetails?.matchResults || tryout.matchResults || '',
    });
  }, [tryout, criteria]);

  if (!tryout) return null;

  const weightedScore = calculateWeightedScore(tryout.game, scores);
  const handleSubmit = (event) => {
    event.preventDefault();
    setSubmitting(true);
    try {
      portalService.evaluateTryout(tryout.id, scores, details, evaluator);
      showToast(`Saved ${tryout.game} evaluation · ${weightedScore}/10`, 'success');
      onEvaluated();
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
      title="Player Evaluation"
      subtitle={`${tryout.applicantName} · ${tryout.game} · ${tryout.status}`}
      maxWidth="max-w-2xl"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-3.5">
          <div className="min-w-0">
            <div className="break-words text-sm font-bold text-slate-900">{tryout.applicantName} <span className="font-mono text-blue-600">[{tryout.ign}]</span></div>
            <div className="mt-1 text-xs text-slate-600">{tryout.division} · {tryout.primaryRole}</div>
            <div className="mt-1 text-[11px] text-slate-500">Current: {tryout.currentRank || tryout.rank} · Peak: {tryout.peakRank || tryout.rank}</div>
          </div>
          <div className="text-right">
            <span className="block text-[10px] uppercase text-slate-500">Weighted score</span>
            <strong className="text-2xl text-blue-700">{weightedScore}<span className="text-xs text-slate-400">/10</span></strong>
          </div>
        </div>

        {tryout.trackerUrl && (
          <a href={tryout.trackerUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 text-xs font-medium text-blue-600 hover:text-blue-700">
            Open player profile <ExternalLink className="h-3.5 w-3.5" />
          </a>
        )}
        {tryout.evidenceDataUrl && (
          <a href={tryout.evidenceDataUrl} target="_blank" rel="noreferrer" className="block text-xs font-medium text-blue-600 hover:text-blue-700">
            View supporting screenshot{tryout.evidenceName ? ` · ${tryout.evidenceName}` : ''}
          </a>
        )}

        <div className="space-y-3">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">Game-specific rubric · 1–10</h3>
          {criteria.map((criterion) => (
            <label key={criterion.key} className="block rounded-xl border border-slate-200 bg-slate-50 p-3">
              <span className="flex items-center justify-between gap-3 text-xs font-semibold text-slate-800">
                <span>{criterion.label} <span className="text-[10px] font-normal text-slate-500">({criterion.weight}%)</span></span>
                <span className="font-mono text-blue-700">{scores[criterion.key]}/10</span>
              </span>
              <input
                type="range"
                min="1"
                max="10"
                step="0.5"
                value={scores[criterion.key] ?? 8}
                onChange={(event) => setScores((previous) => ({
                  ...previous,
                  [criterion.key]: Number(event.target.value),
                }))}
                className="mt-2 w-full accent-blue-600"
                aria-label={criterion.label}
              />
            </label>
          ))}
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {[
            ['remarks', 'Evaluator remarks'],
            ['strengths', 'Strengths'],
            ['weaknesses', 'Areas to improve'],
            ['matchResults', 'Match results'],
          ].map(([key, label]) => (
            <label key={key} className="block">
              <span className="mb-1 block text-xs font-semibold uppercase tracking-wider text-slate-700">{label}</span>
              <textarea
                rows={2}
                value={details[key]}
                onChange={(event) => setDetails((previous) => ({ ...previous, [key]: event.target.value }))}
                className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-xs text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
              />
            </label>
          ))}
          <label className="block sm:col-span-2">
            <span className="mb-1 block text-xs font-semibold uppercase tracking-wider text-slate-700">Recommendation</span>
            <select
              value={details.recommendation}
              onChange={(event) => setDetails((previous) => ({ ...previous, recommendation: event.target.value }))}
              className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-xs text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
            >
              <option value="">No recommendation</option>
              <option value="advance">Recommend advance</option>
              <option value="hold">Recommend hold</option>
              <option value="decline">Recommend decline</option>
            </select>
          </label>
        </div>

        <p className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-[11px] text-amber-800">
          Evaluation scores and internal remarks are visible to authorized evaluators and managers only. Scores inform selection but do not choose a roster automatically.
        </p>

        <div className="flex flex-col-reverse justify-end gap-2 border-t border-slate-100 pt-3 sm:flex-row">
          <button type="button" onClick={onClose} className="rounded-xl px-4 py-2 text-xs font-semibold text-slate-500 hover:text-slate-800">Cancel</button>
          <button type="submit" disabled={submitting} className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 px-5 py-2.5 text-xs font-semibold uppercase tracking-wider text-white disabled:opacity-50">
            <Check className="h-4 w-4" />
            {submitting ? 'Saving...' : 'Save Evaluation'}
          </button>
        </div>
      </form>
    </Modal>
  );
};

export default EvaluationModal;
