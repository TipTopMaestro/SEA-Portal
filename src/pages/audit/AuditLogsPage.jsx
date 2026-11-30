import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { portalService } from '../../services/portalService';
import OfficerActivityLog from '../../components/hr/OfficerActivityLog';
import PageHeader from '../../components/common/PageHeader';

const AuditLogsPage = () => {
  const { role } = useAuth();
  const [logs, setLogs] = useState([]);

  useEffect(() => {
    setLogs(portalService.getActivityLogs());
  }, []);

  return (
    <div className="space-y-6">
      <PageHeader
        role={role}
        title="System Audit Logs"
        description="Complete history of officer approvals, account changes, dues verifications, and attendance events."
      />

      <OfficerActivityLog logs={logs} />
    </div>
  );
};

export default AuditLogsPage;
