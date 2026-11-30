import React, { useState, useMemo } from 'react';
import Modal from './Modal';
import { PDFDownloadLink } from '@react-pdf/renderer';
import FinancialReportPdf from '../finance/FinancePDFReport';
import { portalService } from '../../services/portalService';
import { useNotification } from '../../context/NotificationContext';
import dnscLogo from '../../assets/dnscLogo.png';
import { Download, FileSpreadsheet, FileText } from 'lucide-react';

const ReportsExportModal = ({
  isOpen,
  onClose,
  users = [],
  events = [],
  attendanceRecords = [],
  ledger = [],
  tryouts = [],
  allowedScopes = ['finance', 'attendance', 'membership', 'tryouts'],
}) => {
  const { showToast } = useNotification();

  const [scope, setScope] = useState(allowedScopes[0] || 'attendance');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [eventId, setEventId] = useState('all');
  const [memberId, setMemberId] = useState('all');
  const [transactionType, setTransactionType] = useState('all');

  const filteredData = useMemo(() => {
    const selectedUser = users.find((u) => u.id === memberId);
    const inDateRange = (rawDate) => {
      const d = String(rawDate || '').split(' ')[0];
      if (dateFrom && d < dateFrom) return false;
      if (dateTo && d > dateTo) return false;
      return true;
    };

    if (scope === 'finance') {
      const rows = ledger.filter((entry) => {
        if (!inDateRange(entry.date)) return false;
        if (eventId !== 'all' && entry.eventId !== eventId) return false;
        if (transactionType !== 'all' && entry.type !== transactionType) return false;
        if (
          selectedUser &&
          !`${entry.approvedBy} ${entry.title}`.toLowerCase().includes(selectedUser.name.toLowerCase()) &&
          !`${entry.title}`.includes(selectedUser.studentId)
        ) {
          return false;
        }
        return true;
      });
      return {
        title: 'FINANCIAL LEDGER REPORT',
        subtitle: `Filtered Transactions (${rows.length})`,
        columns: [
          { key: 'date', label: 'Date' },
          { key: 'particulars', label: 'Particulars' },
          { key: 'orNumber', label: 'Reference' },
          { key: 'quantity', label: 'Type' },
          { key: 'amount', label: 'Amount' },
        ],
        pdfItems: rows.map((r) => ({
          id: r.id,
          date: r.date,
          particulars: `${r.title} (${r.category})`,
          orNumber: r.referenceNo,
          quantity: r.type === 'credit' ? 'IN' : 'OUT',
          amount: Number(r.amount || 0),
        })),
        rows: rows.map((r) => ({
          date: r.date,
          particulars: `${r.title} (${r.eventTitle})`,
          orNumber: r.referenceNo,
          quantity: r.type.toUpperCase(),
          amount: Number(r.amount || 0).toFixed(2),
        })),
      };
    }

    if (scope === 'attendance') {
      const rows = attendanceRecords.filter((rec) => {
        if (!inDateRange(rec.eventDate || rec.scanTimestamp)) return false;
        if (eventId !== 'all' && rec.eventId !== eventId) return false;
        if (selectedUser && rec.studentId !== selectedUser.studentId) return false;
        return true;
      });
      return {
        title: 'ATTENDANCE SUMMARY REPORT',
        subtitle: `Verified Event Check-Ins (${rows.length})`,
        columns: [
          { key: 'date', label: 'Timestamp' },
          { key: 'particulars', label: 'Member & Event' },
          { key: 'orNumber', label: 'Student ID' },
          { key: 'quantity', label: 'Method' },
          { key: 'amount', label: 'Count' },
        ],
        pdfItems: rows.map((r) => ({
          id: r.id,
          date: (r.scanTimestamp || '').split(' ')[0],
          particulars: `${r.studentName} (${r.ign}) - ${r.eventTitle}`,
          orNumber: r.studentId,
          quantity: 1,
          amount: 1,
        })),
        rows: rows.map((r) => ({
          date: r.scanTimestamp,
          particulars: `${r.studentName} [${r.ign}] - ${r.eventTitle}`,
          orNumber: r.studentId,
          quantity: r.scanMethod,
          amount: 1,
        })),
      };
    }

    if (scope === 'membership') {
      const rows = users.filter((u) => {
        if (!inDateRange(u.joinedDate)) return false;
        if (selectedUser && u.id !== selectedUser.id) return false;
        if (transactionType !== 'all' && u.duesStatus !== transactionType) return false;
        return true;
      });
      return {
        title: 'MEMBERSHIP & DUES REPORT',
        subtitle: `Registered Student Members (${rows.length})`,
        columns: [
          { key: 'date', label: 'Joined' },
          { key: 'particulars', label: 'Student & Program' },
          { key: 'orNumber', label: 'Student ID' },
          { key: 'quantity', label: 'Dues' },
          { key: 'amount', label: 'Fee (PHP)' },
        ],
        pdfItems: rows.map((u) => ({
          id: u.id,
          date: u.joinedDate,
          particulars: `${u.name} (${u.ign}) - ${u.program}`,
          orNumber: u.studentId,
          quantity: u.duesStatus.toUpperCase(),
          amount: u.duesStatus === 'paid' ? 200 : 0,
        })),
        rows: rows.map((u) => ({
          date: u.joinedDate,
          particulars: `${u.name} [${u.ign}] (${u.role})`,
          orNumber: u.studentId,
          quantity: u.duesStatus.toUpperCase(),
          amount: u.duesStatus === 'paid' ? '200.00' : '0.00',
        })),
      };
    }

    // tryouts
    const rows = tryouts.filter((t) => {
      if (!inDateRange(t.appliedDate)) return false;
      if (selectedUser && t.studentId !== selectedUser.studentId) return false;
      if (transactionType !== 'all' && t.status.toLowerCase() !== transactionType.toLowerCase()) return false;
      return true;
    });
    return {
      title: 'TRYOUT RECRUITMENT REPORT',
      subtitle: `Applicants (${rows.length})`,
      columns: [
        { key: 'date', label: 'Applied' },
        { key: 'particulars', label: 'Applicant & Game' },
        { key: 'orNumber', label: 'Student ID' },
        { key: 'quantity', label: 'Status' },
        { key: 'amount', label: 'Score' },
      ],
      pdfItems: rows.map((t) => ({
        id: t.id,
        date: t.appliedDate,
        particulars: `${t.applicantName} (${t.game} - ${t.division})`,
        orNumber: t.studentId,
        quantity: t.status,
        amount: t.scores?.average || 0,
      })),
      rows: rows.map((t) => ({
        date: t.appliedDate,
        particulars: `${t.applicantName} [${t.ign}] • ${t.game}`,
        orNumber: t.studentId,
        quantity: t.status,
        amount: t.scores?.average ?? 'N/A',
      })),
    };
  }, [scope, dateFrom, dateTo, eventId, memberId, transactionType, users, attendanceRecords, ledger, tryouts]);

  if (!isOpen) return null;

  const pdfDoc = (
    <FinancialReportPdf
      orgName="DNSC - Student Esports Academy"
      reportTitle={filteredData.title}
      eventTitle={filteredData.subtitle}
      items={filteredData.pdfItems}
      assets={{ dnscLogo }}
    />
  );

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Filtered Portal Reports (PDF / Excel)"
      subtitle="Apply date, event, member, and transaction filters before exporting"
      maxWidth="max-w-2xl"
    >
      <div className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <div>
            <label className="block text-[10px] font-mono uppercase text-slate-500 mb-1">Report Dataset</label>
            <select
              value={scope}
              onChange={(e) => {
                setScope(e.target.value);
                setTransactionType('all');
              }}
              className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-300 font-semibold text-slate-800"
            >
              {allowedScopes.includes('finance') && <option value="finance">Financial Ledger & Transactions</option>}
              {allowedScopes.includes('attendance') && <option value="attendance">Attendance Records</option>}
              {allowedScopes.includes('membership') && <option value="membership">Membership & Dues</option>}
              {allowedScopes.includes('tryouts') && <option value="tryouts">Tryout Applications</option>}
            </select>
          </div>

          {users.length > 0 && (
            <div>
              <label className="block text-[10px] font-mono uppercase text-slate-500 mb-1">Member Filter</label>
              <select
                value={memberId}
                onChange={(e) => setMemberId(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-300 text-slate-800"
              >
                <option value="all">All Members</option>
                {users.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.name} ({u.studentId})
                  </option>
                ))}
              </select>
            </div>
          )}

          <div>
            <label className="block text-[10px] font-mono uppercase text-slate-500 mb-1">Date From</label>
            <input
              type="date"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-300 text-slate-800"
            />
          </div>

          <div>
            <label className="block text-[10px] font-mono uppercase text-slate-500 mb-1">Date To</label>
            <input
              type="date"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-300 text-slate-800"
            />
          </div>

          {(scope === 'finance' || scope === 'attendance') && (
            <div>
              <label className="block text-[10px] font-mono uppercase text-slate-500 mb-1">Event Filter</label>
              <select
                value={eventId}
                onChange={(e) => setEventId(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-300 text-slate-800"
              >
                <option value="all">All Events</option>
                {events.map((evt) => (
                  <option key={evt.id} value={evt.id}>{evt.title}</option>
                ))}
              </select>
            </div>
          )}

          {scope !== 'attendance' && (
            <div>
              <label className="block text-[10px] font-mono uppercase text-slate-500 mb-1">
                {scope === 'finance' ? 'Transaction Type' : scope === 'membership' ? 'Dues Status' : 'Tryout Status'}
              </label>
              <select
                value={transactionType}
                onChange={(e) => setTransactionType(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-300 text-slate-800"
              >
                <option value="all">All</option>
                {scope === 'finance' && (
                  <>
                    <option value="credit">Cash Inflows (Credit)</option>
                    <option value="debit">Approved Disbursements (Debit)</option>
                  </>
                )}
                {scope === 'membership' && (
                  <>
                    <option value="paid">Paid</option>
                    <option value="pending">Pending</option>
                    <option value="unpaid">Unpaid</option>
                  </>
                )}
                {scope === 'tryouts' && (
                  <>
                    <option value="Pending">Pending</option>
                    <option value="Shortlisted">Shortlisted</option>
                    <option value="Scheduled">Scheduled</option>
                    <option value="Accepted">Accepted</option>
                    <option value="Rejected">Rejected</option>
                  </>
                )}
              </select>
            </div>
          )}
        </div>

        {/* Preview Summary */}
        <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 text-xs flex items-center justify-between">
          <div className="flex items-center gap-2">
            <FileText className="w-4 h-4 text-blue-600" />
            <span className="font-bold text-slate-800">{filteredData.subtitle}</span>
          </div>
          <button
            type="button"
            onClick={() => {
              setDateFrom('');
              setDateTo('');
              setEventId('all');
              setMemberId('all');
              setTransactionType('all');
            }}
            className="text-blue-600 hover:underline font-semibold cursor-pointer"
          >
            Reset Filters
          </button>
        </div>

        {/* Export Actions */}
        <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={() => {
              if (!filteredData.rows.length) {
                showToast('No records match the selected filters.', 'warning');
                return;
              }
              portalService.exportToExcel(
                `sea_portal_${scope}_report`,
                `${filteredData.title} - ${filteredData.subtitle}`,
                filteredData.columns,
                filteredData.rows
              );
              showToast(`Exported ${filteredData.rows.length} rows to Excel (.xls)!`, 'success');
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 text-xs font-semibold font-display uppercase tracking-wider cursor-pointer"
          >
            <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
            <span>Export Excel (.xls)</span>
          </button>

          <button
            type="button"
            onClick={() => {
              if (!filteredData.rows.length) {
                showToast('No records match the selected filters.', 'warning');
                return;
              }
              portalService.exportToCSV(`sea_portal_${scope}_report`, filteredData.rows);
              showToast(`Exported ${filteredData.rows.length} rows to CSV!`, 'success');
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 text-xs font-semibold font-display uppercase tracking-wider cursor-pointer"
          >
            <Download className="w-4 h-4 text-blue-600" />
            <span>Export CSV</span>
          </button>

          <PDFDownloadLink
            document={pdfDoc}
            fileName={`SEA_${scope}_report_${new Date().toISOString().split('T')[0]}.pdf`}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 text-white text-xs font-semibold font-display uppercase tracking-wider shadow-md shadow-blue-500/20 cursor-pointer"
          >
            {({ loading }) => (
              <>
                <Download className="w-4 h-4" />
                <span>{loading ? 'Preparing PDF...' : 'Export PDF'}</span>
              </>
            )}
          </PDFDownloadLink>
        </div>
      </div>
    </Modal>
  );
};

export default ReportsExportModal;
