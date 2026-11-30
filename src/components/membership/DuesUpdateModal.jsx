import React, { useState } from 'react';
import Modal from '../common/Modal';
import { useAuth } from '../../context/AuthContext';
import { useNotification } from '../../context/NotificationContext';
import { portalService } from '../../services/portalService';
import { Check } from 'lucide-react';

const DuesUpdateModal = ({ isOpen, onClose, targetUser, onUpdated }) => {
  const { user: currentOfficer } = useAuth();
  const { showToast } = useNotification();

  const [duesStatus, setDuesStatus] = useState(targetUser?.duesStatus || 'unpaid');
  const [paymentMethod, setPaymentMethod] = useState('GCash');
  const [refNumber, setRefNumber] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [paymentProof, setPaymentProof] = useState(null);

  React.useEffect(() => {
    if (isOpen && targetUser) {
      setDuesStatus(targetUser.duesStatus || 'unpaid');
      const latestPayment = portalService
        .getMembershipPayments()
        .find((p) => p.userId === targetUser.id || p.studentId === targetUser.studentId);
      setPaymentProof(latestPayment || null);
      setPaymentMethod(latestPayment?.paymentMethod || 'GCash');
      setRefNumber(latestPayment?.referenceNo || '');
    } else if (!targetUser) {
      setPaymentProof(null);
    }
  }, [isOpen, targetUser]);

  if (!targetUser) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      portalService.updateUserDuesStatus(targetUser.id, duesStatus, currentOfficer, {
        paymentMethod,
        referenceNo: refNumber,
        amount: 200,
      });

      showToast(`Updated dues status for ${targetUser.name} to ${duesStatus.toUpperCase()}`, 'success');
      onUpdated();
      onClose();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Update Membership Dues Status"
      subtitle={`Verify and update membership dues payment for ${targetUser.name}`}
      maxWidth="max-w-2xl"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 flex items-center justify-between text-xs">
          <div>
            <div className="font-bold text-slate-900 font-display">
              {targetUser.name} ({targetUser.ign})
            </div>
            <div className="text-slate-500 font-mono">
              Student ID: {targetUser.studentId}
            </div>
          </div>
          <div className="text-right">
            <span className="text-slate-400 block text-[10px] uppercase font-mono">
              Standard Fee
            </span>
            <span className="text-sm font-extrabold text-blue-600 font-display">
              ₱200.00
            </span>
          </div>
        </div>

        <div className="space-y-2 rounded-2xl border border-slate-200 bg-slate-50 p-3.5">
          {paymentProof ? (
            <>
              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                  Submitted Payment Proof
                </h4>
                <p className="mt-1 text-[11px] text-slate-500">
                  Compare the receipt amount and transaction number with the submitted details.
                </p>
                <p className="mt-1 text-[10px] text-slate-400">
                  {paymentProof.paymentMethod} · Submitted {paymentProof.submittedAt}
                </p>
              </div>
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div>
                  <span className="block text-[10px] uppercase text-slate-400">Reference</span>
                  <span className="font-mono font-semibold text-slate-800">
                    {paymentProof.referenceNo || 'Not provided'}
                  </span>
                </div>
                <div>
                  <span className="block text-[10px] uppercase text-slate-400">Amount</span>
                  <span className="font-semibold text-slate-800">
                    PHP {Number(paymentProof.amount || 0).toLocaleString()}
                  </span>
                </div>
              </div>
              {paymentProof.receiptUrl ? (
                <div className="rounded-xl border border-slate-200 bg-white p-2">
                  <img
                    src={paymentProof.receiptUrl}
                    alt={paymentProof.receiptName || 'Submitted payment receipt'}
                    className="max-h-[50vh] w-full rounded-lg object-contain"
                  />
                  <div className="mt-1 flex items-center justify-between gap-2 text-[10px] text-slate-500">
                    <span className="truncate">{paymentProof.receiptName || 'Receipt image'}</span>
                  </div>
                </div>
              ) : (
                <p className="rounded-lg bg-amber-50 p-2 text-[11px] text-amber-800">
                  No receipt image was attached to this payment.
                </p>
              )}
            </>
          ) : (
            <p className="text-xs text-slate-500">
              No payment proof has been submitted for this member.
            </p>
          )}
        </div>

        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 font-display mb-1.5">
            Dues Status *
          </label>
          <div className="grid grid-cols-3 gap-2">
            {[
              { id: 'paid', label: 'Paid', color: 'border-emerald-300 text-emerald-800 bg-emerald-50' },
              { id: 'pending', label: 'Pending', color: 'border-amber-300 text-amber-800 bg-amber-50' },
              { id: 'unpaid', label: 'Unpaid', color: 'border-rose-300 text-rose-800 bg-rose-50' },
            ].map((s) => (
              <button
                type="button"
                key={s.id}
                onClick={() => setDuesStatus(s.id)}
                className={`py-2 px-3 rounded-xl text-xs font-semibold uppercase tracking-wider font-display border transition-all cursor-pointer ${
                  duesStatus === s.id ? `${s.color} ring-2 ring-blue-500/30` : 'border-slate-200 bg-white text-slate-600'
                }`}
              >
                {s.label}
              </button>
            ))}
          </div>
        </div>

        {duesStatus === 'paid' && (
          <>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 font-display mb-1.5">
                Payment Channel
              </label>
              <select
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-300 text-slate-900 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
              >
                <option value="GCash">GCash Payment</option>
                <option value="Cash on Hand">Cash on Hand (Treasury Desk)</option>
                <option value="Bank Transfer">Bank Transfer / Maya</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 font-display mb-1.5">
                Reference / Receipt Number
              </label>
              <input
                type="text"
                value={refNumber}
                onChange={(e) => setRefNumber(e.target.value)}
                placeholder="e.g. 1092837192"
                className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-300 text-slate-900 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
              />
            </div>
          </>
        )}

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
            <Check className="w-4 h-4" />
            <span>{submitting ? 'Saving...' : 'Update Status'}</span>
          </button>
        </div>
      </form>
    </Modal>
  );
};

export default DuesUpdateModal;
