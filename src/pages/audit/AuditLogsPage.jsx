import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { portalService } from '../../services/portalService';
import OfficerActivityLog from '../../components/hr/OfficerActivityLog';
import RoleBadge from '../../components/common/RoleBadge';

const AuditLogsPage = () => {
  const { role } = useAuth();
  const [logs, setLogs] = useState([]);

  useEffect(() => {
    setLogs(portalService.getActivityLogs());
  }, []);

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <div className="flex flex-wrap items-center gap-2 mb-1">
            <span className="text-xs font-mono uppercase tracking-wider text-blue-700 bg-blue-50 px-2.5 py-0.5 rounded-full border border-blue-200 font-bold">
              Governance • Immutable Trail
            </span>
            <RoleBadge role={role} size="xs" />
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 font-display tracking-tight">
            System Audit Logs
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1 max-w-2xl">
            Complete history of officer approvals, account changes, dues verifications, and attendance events.
          </p>
        </div>
      </div>

      <OfficerActivityLog logs={logs} />
    </div>
  );
};

export default AuditLogsPage;
