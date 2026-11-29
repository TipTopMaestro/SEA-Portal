import React from 'react';
import Modal from '../common/Modal';
import StatusBadge from '../common/StatusBadge';
import RoleBadge from '../common/RoleBadge';
import { portalService } from '../../services/portalService';
import { QrCode, Swords, CreditCard, History } from 'lucide-react';

const MemberHistoryModal = ({ isOpen, onClose, targetUser }) => {
  if (!isOpen || !targetUser) return null;

  const history = portalService.getMemberActivityHistory(targetUser);

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Member Activity History"
      subtitle={`${targetUser.name} (${targetUser.studentId}) • Consolidated portal timeline`}
      maxWidth="max-w-2xl"
    >
      <div className="space-y-5">
        {/* Member Header */}
        <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="text-sm font-bold text-slate-900 font-display">
              {targetUser.name} <span className="text-blue-600">[{targetUser.ign}]</span>
            </div>
            <div className="text-xs text-slate-500 font-mono">
              {targetUser.studentId} • {targetUser.program} ({targetUser.yearLevel})
            </div>
          </div>
          <div className="flex items-center gap-2">
            <RoleBadge role={targetUser.role} size="xs" />
            <StatusBadge status={targetUser.accountStatus || 'approved'} />
          </div>
        </div>

        {/* Summary Counters */}
        <div className="grid grid-cols-3 gap-3 text-center text-xs">
          <div className="p-3 rounded-xl bg-blue-50 border border-blue-200">
            <div className="text-lg font-black text-blue-700 font-display">{history.attendance.length}</div>
            <div className="text-[11px] text-slate-600 font-medium">Events Attended</div>
          </div>
          <div className="p-3 rounded-xl bg-purple-50 border border-purple-200">
            <div className="text-lg font-black text-purple-700 font-display">{history.tryouts.length}</div>
            <div className="text-[11px] text-slate-600 font-medium">Tryout Applications</div>
          </div>
          <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200">
            <div className="text-lg font-black text-emerald-700 font-display">{history.payments.length}</div>
            <div className="text-[11px] text-slate-600 font-medium">Dues Records</div>
          </div>
        </div>

        {/* Attendance Records */}
        <div>
          <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700 font-display flex items-center gap-1.5 mb-2">
            <QrCode className="w-3.5 h-3.5 text-blue-600" />
            <span>Attendance History ({history.attendance.length})</span>
          </h4>
          {history.attendance.length === 0 ? (
            <p className="text-xs text-slate-400 italic">No attendance records yet.</p>
          ) : (
            <div className="space-y-1.5 max-h-36 overflow-y-auto">
              {history.attendance.map((rec) => (
                <div key={rec.id} className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between text-xs">
                  <div>
                    <span className="font-semibold text-slate-800">{rec.eventTitle}</span>
                    <span className="text-[11px] text-slate-500 block font-mono">{rec.scanMethod}</span>
                  </div>
                  <span className="font-mono text-[11px] text-slate-500">{rec.scanTimestamp}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Tryout Applications */}
        <div>
          <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700 font-display flex items-center gap-1.5 mb-2">
            <Swords className="w-3.5 h-3.5 text-purple-600" />
            <span>Tryout Applications ({history.tryouts.length})</span>
          </h4>
          {history.tryouts.length === 0 ? (
            <p className="text-xs text-slate-400 italic">No tryout applications submitted.</p>
          ) : (
            <div className="space-y-1.5 max-h-36 overflow-y-auto">
              {history.tryouts.map((t) => (
                <div key={t.id} className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between text-xs">
                  <div>
                    <span className="font-semibold text-slate-800">{t.game} • {t.division}</span>
                    <span className="text-[11px] text-slate-500 block">Applied: {t.appliedDate}</span>
                  </div>
                  <StatusBadge status={t.status} />
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Dues & Payments */}
        <div>
          <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700 font-display flex items-center gap-1.5 mb-2">
            <CreditCard className="w-3.5 h-3.5 text-emerald-600" />
            <span>Membership Dues History ({history.payments.length})</span>
          </h4>
          {history.payments.length === 0 ? (
            <p className="text-xs text-slate-400 italic">No payment submissions recorded.</p>
          ) : (
            <div className="space-y-1.5 max-h-36 overflow-y-auto">
              {history.payments.map((p) => (
                <div key={p.id} className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between text-xs">
                  <div>
                    <span className="font-semibold text-slate-800">₱{p.amount} via {p.paymentMethod}</span>
                    <span className="text-[11px] text-slate-500 block font-mono">Ref: {p.referenceNo} • {p.submittedAt}</span>
                  </div>
                  <StatusBadge status={p.status} />
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Audit Trail involving Member */}
        <div>
          <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700 font-display flex items-center gap-1.5 mb-2">
            <History className="w-3.5 h-3.5 text-slate-600" />
            <span>Related Audit Trail ({history.logs.length})</span>
          </h4>
          {history.logs.length === 0 ? (
            <p className="text-xs text-slate-400 italic">No officer audit entries referencing this member.</p>
          ) : (
            <div className="space-y-1.5 max-h-40 overflow-y-auto">
              {history.logs.map((l) => (
                <div key={l.id} className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs">
                  <div className="flex items-center justify-between text-[11px] text-slate-500">
                    <span className="font-bold text-slate-800">{l.action}</span>
                    <span className="font-mono">{l.timestamp}</span>
                  </div>
                  <p className="text-[11px] text-slate-600 mt-0.5">{l.details}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </Modal>
  );
};

export default MemberHistoryModal;
