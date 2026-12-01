import React, { useState, useMemo } from 'react';
import Modal from '../common/Modal';
import { PDFViewer, PDFDownloadLink } from '@react-pdf/renderer';
import FinancialReportPdf from './FinancePDFReport';
import { portalService } from '../../services/portalService';
import { useNotification } from '../../context/NotificationContext';
import dnscLogo from '../../assets/dnscLogo.png';
import { Download, FileText, Receipt, Coins, FileSpreadsheet } from 'lucide-react';

const FinancePDFModal = ({
  isOpen,
  onClose,
  inflows = [],
  disbursements = [],
  events = []
}) => {
  const { showToast } = useNotification();
  const [reportType, setReportType] = useState('disbursements'); // 'disbursements' | 'inflows'
  const [eventId, setEventId] = useState('all');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [memberFilter, setMemberFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  const selectedEvent = events.find((event) => event.id === eventId);

  const applyFilters = (items, isDisbursement) =>
    items.filter((item) => {
      const matchesEvent =
        eventId === 'all' ||
        (eventId === 'unassigned' ? !item.eventId : item.eventId === eventId);
      const itemDate = (item.requestDate || item.date || '').split(' ')[0];
      const matchesFrom = !dateFrom || itemDate >= dateFrom;
      const matchesTo = !dateTo || itemDate <= dateTo;
      const actor = (isDisbursement ? item.requestedBy : item.recordedBy || '') + ' ' + (item.source || item.title || '');
      const matchesMember = !memberFilter.trim() || actor.toLowerCase().includes(memberFilter.trim().toLowerCase());
      const matchesStatus = !isDisbursement || statusFilter === 'all' || item.status === statusFilter;
      return matchesEvent && matchesFrom && matchesTo && matchesMember && matchesStatus;
    });

  const eventInflows = applyFilters(inflows, false);
  const eventDisbursements = applyFilters(disbursements, true);

  const mappedDisbursements = useMemo(
    () =>
      eventDisbursements.map((d, idx) => ({
        id: d.id || `disb-${idx}`,
        date: d.requestDate || d.date || '',
        particulars: `${d.title} (${(d.category || 'Disbursement').toUpperCase()})`,
        orNumber: d.referenceNo || `OR-${String(idx + 1).padStart(5, '0')}`,
        quantity: 1,
        amount: Number(d.amount || 0),
      })),
    [eventDisbursements]
  );

  const mappedInflows = useMemo(
    () =>
      eventInflows.map((inf, idx) => ({
        id: inf.id || `inf-${idx}`,
        date: inf.date || '2026-11-18',
        particulars: `${inf.source} (${(inf.category || 'Inflow').toUpperCase()})`,
        orNumber: inf.referenceNo || `REC-${String(idx + 1).padStart(5, '0')}`,
        quantity: 1,
        amount: Number(inf.amount || 0),
      })),
    [eventInflows]
  );

  const reportConfig = useMemo(() => {
    switch (reportType) {
      case 'inflows':
        return {
          title: 'TREASURY INFLOW REPORT',
          eventTitle: `${selectedEvent?.title || (eventId === 'unassigned' ? 'General / Unassigned' : 'All Events')} - CASH INFLOWS`,
          items: mappedInflows,
          fileName: `DNSC_Esports_Inflows_${new Date().toISOString().split('T')[0]}.pdf`,
        };
      case 'disbursements':
      default:
        return {
          title: 'FINANCIAL REPORT',
          eventTitle: `${selectedEvent?.title || (eventId === 'unassigned' ? 'General / Unassigned' : 'All Events')} - DISBURSEMENTS`,
          items: mappedDisbursements,
          fileName: `DNSC_Esports_Disbursements_${new Date().toISOString().split('T')[0]}.pdf`,
        };
    }
  }, [reportType, mappedDisbursements, mappedInflows, selectedEvent, eventId]);

  if (!isOpen) return null;

  const doc = (
    <FinancialReportPdf
      orgName="DNSC - Student Esports Academy"
      reportTitle={reportConfig.title}
      eventTitle={reportConfig.eventTitle}
      items={reportConfig.items}
      assets={{ dnscLogo }}
      signatories={{
        preparedBy: {
          name: 'BRYL JAMES B. PAGALAN',
          role: 'Executive Secretary',
        },
        reviewedBy: {
          name: 'HANNAH LEAH D. GUANTALAO',
          role: 'Finance Director',
        },
        notedBy: {
          name: 'VERNICK BOB GARCIA',
          role: 'Executive Director',
        },
        approvedBy: {
          name: 'JOHN RAE DURAN',
          role: 'Adviser',
        },
      }}
    />
  );

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Official DNSC Financial Statement & Audit Report"
      subtitle="Institutional ledger format featuring Davao del Norte State College letterhead, signatories & footer"
      maxWidth="max-w-4xl"
    >
      <div className="space-y-4">
        {/* Report Type Selector & Actions */}
        <div className="flex flex-col lg:flex-row lg:flex-wrap lg:items-center justify-between gap-3 p-3 rounded-2xl bg-slate-50 border border-slate-200">
          {/* Tab Selector */}
          <div className="flex flex-wrap items-center gap-1.5 p-1 bg-white rounded-xl border border-slate-200 shadow-2xs">
            <button
              type="button"
              onClick={() => setReportType('disbursements')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold font-display tracking-wider uppercase transition-all cursor-pointer ${
                reportType === 'disbursements'
                  ? 'bg-blue-600 text-white shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
              }`}
            >
              <Receipt className="w-3.5 h-3.5" />
              <span>Disbursement Vouchers</span>
            </button>

            <button
              type="button"
              onClick={() => setReportType('inflows')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold font-display tracking-wider uppercase transition-all cursor-pointer ${
                reportType === 'inflows'
                  ? 'bg-blue-600 text-white shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
              }`}
            >
              <Coins className="w-3.5 h-3.5" />
              <span>Cash Inflows & Dues</span>
            </button>
          </div>

          <select
            value={eventId}
            onChange={(e) => setEventId(e.target.value)}
            className="px-3 py-2 rounded-xl bg-white border border-slate-300 text-xs text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
          >
            <option value="all">All Events</option>
            {events.map((event) => <option key={event.id} value={event.id}>{event.title}</option>)}
            <option value="unassigned">General / Unassigned</option>
          </select>

          {/* Download Buttons */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                if (!reportConfig.items.length) {
                  showToast('No filtered records to export.', 'warning');
                  return;
                }
                portalService.exportToExcel(
                  `DNSC_${reportType}_report`,
                  reportConfig.eventTitle,
                  [
                    { key: 'date', label: 'Date' },
                    { key: 'particulars', label: 'Particulars' },
                    { key: 'orNumber', label: 'OR / Ref #' },
                    { key: 'quantity', label: 'Qty' },
                    { key: 'amount', label: 'Amount (PHP)' },
                  ],
                  reportConfig.items
                );
                showToast(`Exported ${reportConfig.items.length} filtered rows to Excel!`, 'success');
              }}
              className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-white hover:bg-slate-100 text-slate-700 border border-slate-300 font-semibold font-display tracking-wider uppercase text-xs cursor-pointer"
            >
              <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600" />
              <span>Excel (.xls)</span>
            </button>

            <PDFDownloadLink
              document={doc}
              fileName={reportConfig.fileName}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-emerald-600 to-green-700 hover:from-emerald-500 hover:to-green-600 text-white font-semibold font-display tracking-wider uppercase text-xs shadow-md shadow-emerald-600/20 transition-all cursor-pointer"
            >
              {({ loading }) => (
                <>
                  <Download className="w-3.5 h-3.5" />
                  <span>{loading ? 'Compiling PDF...' : 'Download PDF'}</span>
                </>
              )}
            </PDFDownloadLink>
          </div>
        </div>

        {/* Date, Member, and Status Filters */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 p-3 rounded-2xl bg-slate-50 border border-slate-200 text-xs">
          <div>
            <label className="block text-[10px] font-mono uppercase text-slate-500 mb-1">Date From</label>
            <input
              type="date"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
              className="w-full px-2.5 py-1.5 rounded-lg bg-white border border-slate-300 text-xs"
            />
          </div>
          <div>
            <label className="block text-[10px] font-mono uppercase text-slate-500 mb-1">Date To</label>
            <input
              type="date"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
              className="w-full px-2.5 py-1.5 rounded-lg bg-white border border-slate-300 text-xs"
            />
          </div>
          <div>
            <label className="block text-[10px] font-mono uppercase text-slate-500 mb-1">Member / Officer</label>
            <input
              type="text"
              value={memberFilter}
              onChange={(e) => setMemberFilter(e.target.value)}
              placeholder="Filter name..."
              className="w-full px-2.5 py-1.5 rounded-lg bg-white border border-slate-300 text-xs"
            />
          </div>
          <div>
            <label className="block text-[10px] font-mono uppercase text-slate-500 mb-1">Transaction Status</label>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              disabled={reportType !== 'disbursements'}
              className="w-full px-2.5 py-1.5 rounded-lg bg-white border border-slate-300 text-xs disabled:opacity-50"
            >
              <option value="all">All Statuses</option>
              <option value="submitted">Pending Review</option>
              <option value="finance_approved">Finance Verified</option>
              <option value="executive_signed">Executive Signed</option>
              <option value="disbursed">Disbursed</option>
              <option value="rejected">Rejected</option>
            </select>
          </div>
        </div>

        {/* Current Document Subtitle Bar */}
        <div className="flex items-center justify-between px-2 text-xs text-slate-500 font-mono">
          <div className="flex flex-wrap items-center gap-2">
            <FileText className="w-3.5 h-3.5 text-blue-600" />
            <span className="font-semibold text-slate-700">
              {reportConfig.eventTitle} • {reportConfig.items.length} Recorded Entries
            </span>
          </div>
          <span className="text-[11px] text-slate-400">DNSC Institutional Format • A4 Layout</span>
        </div>

        {/* PDF Viewer Container */}
        <div className="w-full h-[60dvh] max-h-[580px] rounded-2xl overflow-hidden border border-slate-200 bg-slate-100 shadow-inner">
          <PDFViewer
            key={`${reportType}-${eventId}-${dateFrom}-${dateTo}-${memberFilter}-${statusFilter}`}
            width="100%"
            height="100%"
            showToolbar={true}
            className="w-full h-full border-0"
          >
            {doc}
          </PDFViewer>
        </div>

        {/* Modal Footer Notes */}
        <div className="flex items-center justify-between text-[11px] text-slate-400 font-mono px-1">
          <span>* Includes institutional letterhead, ledger table, signatories & vision-mission footer</span>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-600 hover:text-slate-900 font-sans cursor-pointer font-semibold"
          >
            Close Viewer
          </button>
        </div>
      </div>
    </Modal>
  );
};

export default FinancePDFModal;
