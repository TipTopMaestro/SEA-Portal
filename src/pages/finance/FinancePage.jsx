import React, { useCallback, useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { portalService } from '../../services/portalService';
import { useNotification } from '../../context/NotificationContext';
import { ROLES } from '../../config/permissions';
import CashInflowModal from '../../components/finance/CashInflowModal';
import DisbursementModal from '../../components/finance/DisbursementModal';
import ApprovalTimeline from '../../components/finance/ApprovalTimeline';
import FinancePDFModal from '../../components/finance/FinancePDFModal';
import Modal from '../../components/common/Modal';
import StatusBadge from '../../components/common/StatusBadge';
import PageHeader from '../../components/common/PageHeader';
import StatCard from '../../components/common/StatCard';
import ExportButton from '../../components/common/ExportButton';
import EmptyState from '../../components/common/EmptyState';
import {
  TrendingUp,
  Receipt,
  Clock,
  Plus,
  Search,
  CheckCircle,
  ExternalLink,
  Coins,
  ShieldCheck,
  Building,
  FileText
} from 'lucide-react';

const FinancePage = () => {
  const { user: currentUser, role, PERMISSIONS, can } = useAuth();
  const { showToast } = useNotification();

  const [inflows, setInflows] = useState([]);
  const [disbursements, setDisbursements] = useState([]);
  const [ledger, setLedger] = useState([]);
  const [events, setEvents] = useState([]);
  const [managerRequests, setManagerRequests] = useState([]);
  const [managerRequestsUserId, setManagerRequestsUserId] = useState(null);
  const [selectedManagerRequest, setSelectedManagerRequest] = useState(null);
  const [selectedEventId, setSelectedEventId] = useState('all');
  const [activeTab, setActiveTab] = useState('disbursements');
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');

  // Modals
  const [isInflowModalOpen, setIsInflowModalOpen] = useState(false);
  const [isDisbursementModalOpen, setIsDisbursementModalOpen] = useState(false);
  const [isPdfModalOpen, setIsPdfModalOpen] = useState(false);
  const [activeReceiptUrl, setActiveReceiptUrl] = useState(null);

  // Rejection modal
  const [rejectingId, setRejectingId] = useState(null);
  const [rejectReason, setRejectReason] = useState('');

  const canRecordInflow = can(PERMISSIONS.RECORD_INFLOW);
  const canRequestDisbursement = can(PERMISSIONS.REQUEST_DISBURSEMENT);
  const canFinanceVerify = can(PERMISSIONS.FINANCE_VERIFY_DISBURSEMENT);
  const canExecutiveSign = can(PERMISSIONS.EXECUTIVE_SIGN_DISBURSEMENT);
  const canReleaseDisbursement = can(PERMISSIONS.RELEASE_DISBURSEMENT);
  const canRejectDisbursement = can(PERMISSIONS.REJECT_DISBURSEMENT);
  const canExportFinance = can(PERMISSIONS.EXPORT_FINANCE_REPORTS);
  const isGameManager = role === ROLES.GAME_MANAGER;

  const loadData = useCallback(() => {
    setSelectedManagerRequest(null);
    if (isGameManager) {
      setManagerRequests(portalService.getMyDisbursementSummaries(currentUser));
      setManagerRequestsUserId(currentUser?.id || null);
      setInflows([]);
      setDisbursements([]);
      setLedger([]);
      setEvents([]);
      return;
    }

    setManagerRequests([]);
    setManagerRequestsUserId(null);
    setInflows(portalService.getFinanceInflows());
    setDisbursements(portalService.getDisbursements());
    setLedger(portalService.getFinancialLedger());
    setEvents(portalService.getFinanceEvents());
  }, [currentUser, isGameManager]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const isInSelectedLedger = (item) => selectedEventId === 'all'
    || (selectedEventId === 'unassigned' ? !item.eventId : item.eventId === selectedEventId);
  const ledgerInflows = inflows.filter(isInSelectedLedger);
  const ledgerDisbursements = disbursements.filter(isInSelectedLedger);
  const filteredLedgerEntries = ledger.filter((entry) => {
    if (!isInSelectedLedger(entry)) return false;
    const matchesSearch =
      entry.title.toLowerCase().includes(search.toLowerCase()) ||
      entry.category.toLowerCase().includes(search.toLowerCase()) ||
      (entry.referenceNo || '').toLowerCase().includes(search.toLowerCase());
    return matchesSearch;
  });
  const selectedEvent = events.find((event) => event.id === selectedEventId);
  const selectedLedgerTitle = selectedEvent?.title
    || (selectedEventId === 'unassigned' ? 'General / Unassigned' : 'All Events');

  // Financial Metrics derived from the Financial Ledger
  const totalInflowsAmount = filteredLedgerEntries
    .filter((e) => e.type === 'credit')
    .reduce((sum, item) => sum + Number(item.amount), 0);
  const totalDisbursedAmount = filteredLedgerEntries
    .filter((e) => e.type === 'debit')
    .reduce((sum, d) => sum + Number(d.amount), 0);
  const netTreasuryBalance = totalInflowsAmount - totalDisbursedAmount;
  const pendingApprovalsCount = ledgerDisbursements.filter(
    (d) => d.status === 'submitted' || d.status === 'finance_approved'
  ).length;

  // Filtered disbursements
  const filteredDisbursements = ledgerDisbursements.filter((d) => {
    const matchesCategory = categoryFilter === 'all' || d.category === categoryFilter;
    const matchesSearch =
      d.title.toLowerCase().includes(search.toLowerCase()) ||
      d.requestedBy.toLowerCase().includes(search.toLowerCase()) ||
      d.category.toLowerCase().includes(search.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  // Filtered inflows
  const filteredInflows = ledgerInflows.filter((inf) => {
    const matchesCategory = categoryFilter === 'all' || inf.category === categoryFilter;
    const matchesSearch =
      inf.source.toLowerCase().includes(search.toLowerCase()) ||
      inf.category.toLowerCase().includes(search.toLowerCase()) ||
      inf.referenceNo.toLowerCase().includes(search.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  // Actions
  const handleFinanceApprove = (id) => {
    try {
      portalService.financeApproveDisbursement(id, currentUser);
      showToast('Disbursement voucher verified! Forwarded to Executive for sign-off.', 'success');
      loadData();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleExecutiveSign = (id) => {
    try {
      portalService.executiveSignDisbursement(id, currentUser);
      showToast('Final approval granted! Financial ledger automatically updated.', 'success');
      loadData();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleMarkDisbursed = (id) => {
    try {
      portalService.markDisbursed(id, currentUser);
      showToast('Disbursement completed! Funds officially released from treasury.', 'success');
      loadData();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleOpenReject = (id) => {
    setRejectingId(id);
    setRejectReason('');
  };

  const handleConfirmReject = (e) => {
    e.preventDefault();
    if (!rejectingId) return;
    try {
      portalService.rejectDisbursement(rejectingId, rejectReason, currentUser);
      showToast('Disbursement request rejected and audit trail updated.', 'info');
      setRejectingId(null);
      loadData();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  if (isGameManager) {
    const myRequests = managerRequestsUserId === currentUser?.id ? managerRequests : [];
    const requestToView = selectedManagerRequest?.userId === currentUser?.id
      ? selectedManagerRequest.request
      : null;

    return (
      <div className="space-y-6">
        <PageHeader
          role={role}
          title="Game Disbursement Requests"
          description="Submit requests for game operations and track the status of your own requests."
          actions={
            <button
              type="button"
              onClick={() => setIsDisbursementModalOpen(true)}
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 px-4 py-2.5 text-xs font-semibold uppercase tracking-wider text-white shadow-sm shadow-blue-500/20 transition-all hover:from-blue-500 hover:to-indigo-500"
            >
              <Plus className="h-4 w-4" />
              Request Disbursement
            </button>
          }
        />

        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm font-bold uppercase tracking-wider text-slate-900">
                My Requests
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                Only your request title, event, category, status, and submission date are shown.
              </p>
            </div>
          </div>

          {myRequests.length === 0 ? (
            <EmptyState
              icon={Receipt}
              title="No disbursement requests yet"
              description="Submit a request to send it to Finance for review."
              actionLabel="Create a request"
              onAction={() => setIsDisbursementModalOpen(true)}
            />
          ) : (
            <div className="grid gap-3 sm:grid-cols-2">
              {myRequests.map((request) => (
                <article
                  key={request.id}
                  className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="truncate text-[10px] font-semibold uppercase tracking-wider text-blue-700">
                        {request.category}
                      </p>
                      <h3 className="mt-1 text-sm font-bold text-slate-900">
                        {request.title}
                      </h3>
                      <p className="mt-1 text-xs text-slate-500">
                        {request.eventTitle || 'General / Unassigned'}
                      </p>
                    </div>
                    <StatusBadge status={request.status} />
                  </div>
                  <div className="flex items-center justify-between gap-3 border-t border-slate-100 pt-2">
                    <span className="text-[11px] text-slate-500">
                      Submitted {request.requestDate}
                    </span>
                    <button
                      type="button"
                      onClick={() => setSelectedManagerRequest({
                        userId: currentUser.id,
                        request,
                      })}
                      className="inline-flex shrink-0 items-center gap-1.5 rounded-lg px-2 py-1 text-[11px] font-semibold text-blue-700 transition-colors hover:bg-blue-50"
                    >
                      <FileText className="h-3.5 w-3.5" />
                      View details
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>

        <Modal
          isOpen={Boolean(requestToView)}
          onClose={() => setSelectedManagerRequest(null)}
          title="Request Details"
          subtitle="Summary of your disbursement request."
          maxWidth="max-w-lg"
        >
          {requestToView && (
            <dl className="space-y-4">
              <div>
                <dt className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                  Request title
                </dt>
                <dd className="mt-1 text-sm font-bold text-slate-900">
                  {requestToView.title}
                </dd>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <dt className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                    Event
                  </dt>
                  <dd className="mt-1 text-sm text-slate-800">
                    {requestToView.eventTitle || 'General / Unassigned'}
                  </dd>
                </div>
                <div>
                  <dt className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                    Category
                  </dt>
                  <dd className="mt-1 text-sm text-slate-800">
                    {requestToView.category}
                  </dd>
                </div>
                <div>
                  <dt className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                    Requested amount
                  </dt>
                  <dd className="mt-1 text-sm font-bold text-slate-900">
                    ₱{Number(requestToView.amount).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                  </dd>
                </div>
                <div>
                  <dt className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                    Status
                  </dt>
                  <dd className="mt-1">
                    <StatusBadge status={requestToView.status} />
                  </dd>
                </div>
                <div>
                  <dt className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                    Submitted
                  </dt>
                  <dd className="mt-1 text-sm text-slate-800">
                    {requestToView.requestDate}
                  </dd>
                </div>
              </div>
            </dl>
          )}
        </Modal>

        <DisbursementModal
          key="game-manager-disbursement"
          isOpen={isDisbursementModalOpen}
          onClose={() => setIsDisbursementModalOpen(false)}
          onCreated={loadData}
          events={[]}
          showSubmittedAmount={false}
          allowEventCreation={false}
        />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        role={role}
        title="Finance Tracking & Multi-Level Approvals"
        description="Track organization inflows, submit disbursement requests with receipt uploads, and manage multi-stage fiscal approvals."
        actions={
        <>
          {canRecordInflow && (
            <button
              onClick={() => setIsInflowModalOpen(true)}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold uppercase tracking-wider font-display border border-slate-300 transition-all cursor-pointer shadow-2xs"
            >
              <Coins className="w-4 h-4 text-emerald-600" />
              <span>Record Inflow</span>
            </button>
          )}

          {canRequestDisbursement && (
            <button
              onClick={() => setIsDisbursementModalOpen(true)}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 text-white text-xs font-semibold uppercase tracking-wider font-display shadow-md shadow-blue-500/20 transition-all cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Request Disbursement</span>
            </button>
          )}

          {canExportFinance && (
            <>
              <button
                onClick={() => setIsPdfModalOpen(true)}
                className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-700 text-xs font-semibold uppercase tracking-wider font-display border border-blue-200 transition-all cursor-pointer shadow-2xs"
              >
                <FileText className="w-4 h-4 text-blue-600" />
                <span>View PDF Report</span>
              </button>

              <ExportButton
                data={
                  activeTab === 'disbursements'
                    ? ledgerDisbursements
                    : activeTab === 'inflows'
                    ? ledgerInflows
                    : filteredLedgerEntries
                }
                filename={`${selectedLedgerTitle.replace(/[^a-z0-9]+/gi, '_').toLowerCase()}_${activeTab}`}
                label="Export Data"
              />
            </>
          )}
        </>
        }
      />

      <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div>
            <p className="text-[10px] font-mono uppercase tracking-wider text-blue-600 font-bold">Event Ledger</p>
            <h2 className="text-base font-bold text-slate-900 font-display">{selectedLedgerTitle}</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {ledgerInflows.length + ledgerDisbursements.length} transactions: {ledgerInflows.length} inflows and {ledgerDisbursements.length} disbursements
            </p>
          </div>
          <select
            value={selectedEventId}
            onChange={(e) => {
              setSelectedEventId(e.target.value);
              setCategoryFilter('all');
            }}
            className="w-full lg:w-96 px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-300 text-sm font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
          >
            <option value="all">All Events (Consolidated Ledger)</option>
            {events.map((event) => <option key={event.id} value={event.id}>{event.title}</option>)}
            <option value="unassigned">General / Unassigned</option>
          </select>
        </div>
      </div>

      {/* Financial Summary KPI Cards */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
        <StatCard
          title="Net Treasury Balance"
          value={`₱${netTreasuryBalance.toLocaleString(undefined, { minimumFractionDigits: 2 })}`}
          subtitle="Available funds"
          icon={Building}
          color="blue"
        />
        <StatCard
          title="Total Cash Inflows"
          value={`₱${totalInflowsAmount.toLocaleString(undefined, { minimumFractionDigits: 2 })}`}
          subtitle={`${ledgerInflows.length} recorded inflows`}
          icon={TrendingUp}
          color="emerald"
        />
        <StatCard
          title="Disbursed Expenses"
          value={`₱${totalDisbursedAmount.toLocaleString(undefined, { minimumFractionDigits: 2 })}`}
          subtitle="Released disbursements"
          icon={Receipt}
          color="purple"
        />
        <StatCard
          title="Pending Approvals"
          value={pendingApprovalsCount}
          subtitle="Awaiting sign-off"
          icon={Clock}
          color="amber"
        />
      </div>

      {/* Tabs */}
      <div className="flex min-w-0 flex-col gap-3 border-b border-slate-200 pb-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 max-w-full gap-2 overflow-x-auto overscroll-x-contain touch-pan-x scrollbar-none sm:flex-wrap sm:overflow-visible">
          <button
            onClick={() => setActiveTab('disbursements')}
            className={`flex shrink-0 items-center gap-2 whitespace-nowrap px-4 py-2 rounded-xl text-xs font-semibold uppercase font-display tracking-wider transition-all cursor-pointer ${
              activeTab === 'disbursements'
                ? 'bg-blue-600 text-white shadow-xs'
                : 'bg-white text-slate-600 hover:text-slate-900 hover:bg-slate-50 border border-slate-200'
            }`}
          >
            <Receipt className="w-4 h-4" />
            <span>Disbursements & Approvals ({ledgerDisbursements.length})</span>
          </button>

          <button
            onClick={() => setActiveTab('inflows')}
            className={`flex shrink-0 items-center gap-2 whitespace-nowrap px-4 py-2 rounded-xl text-xs font-semibold uppercase font-display tracking-wider transition-all cursor-pointer ${
              activeTab === 'inflows'
                ? 'bg-blue-600 text-white shadow-xs'
                : 'bg-white text-slate-600 hover:text-slate-900 hover:bg-slate-50 border border-slate-200'
            }`}
          >
            <Coins className="w-4 h-4" />
            <span>Cash Inflows ({ledgerInflows.length})</span>
          </button>

          <button
            onClick={() => setActiveTab('ledger')}
            className={`flex shrink-0 items-center gap-2 whitespace-nowrap px-4 py-2 rounded-xl text-xs font-semibold uppercase font-display tracking-wider transition-all cursor-pointer ${
              activeTab === 'ledger'
                ? 'bg-blue-600 text-white shadow-xs'
                : 'bg-white text-slate-600 hover:text-slate-900 hover:bg-slate-50 border border-slate-200'
            }`}
          >
            <Building className="w-4 h-4" />
            <span>Financial Ledger ({filteredLedgerEntries.length})</span>
          </button>
        </div>

        {/* Search & Filter */}
        <div className="flex items-center gap-2">
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="px-2.5 py-1.5 rounded-xl bg-white border border-slate-300 text-xs text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 cursor-pointer"
          >
            <option value="all">All Categories</option>
            {activeTab === 'disbursements' ? (
              <>
                <option value="Equipment & Hardware">Equipment & Hardware</option>
                <option value="Marketing & Events">Marketing & Events</option>
                <option value="Travel & Logistics">Travel & Logistics</option>
                <option value="Food & Refreshments">Food & Refreshments</option>
              </>
            ) : (
              <>
                <option value="Membership Dues">Membership Dues</option>
                <option value="Merchandise">Merchandise</option>
                <option value="Tournament Prize Share">Prize Share</option>
                <option value="Sponsorship / Donations">Sponsorship</option>
              </>
            )}
          </select>

          <div className="relative hidden sm:block">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search records..."
              className="pl-8 pr-3 py-1.5 rounded-xl bg-white border border-slate-300 text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 w-44"
            />
          </div>
        </div>
      </div>

      {/* View: Disbursements & Multi-Level Approvals */}
      {activeTab === 'disbursements' && (
        <div className="space-y-4">
          {filteredDisbursements.length === 0 ? (
            <EmptyState
              icon={Receipt}
              title="No Disbursement Requests"
              description="There are no disbursement vouchers matching the search criteria."
              actionLabel={canRequestDisbursement ? 'Create Disbursement Request' : undefined}
              onAction={canRequestDisbursement ? () => setIsDisbursementModalOpen(true) : undefined}
            />
          ) : (
            filteredDisbursements.map((d) => {
              const isSubmitted = d.status === 'submitted';
              const isFinanceApproved = d.status === 'finance_approved';
              const isExecutiveSigned = d.status === 'executive_signed';
              const isDisbursed = d.status === 'disbursed';
              const isRejected = d.status === 'rejected';

              return (
                <div
                  key={d.id}
                  className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4 hover:border-slate-300 shadow-xs transition-all"
                >
                  {/* Top Bar: Title, Amount, Status */}
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded bg-slate-100 text-slate-700 font-semibold border border-slate-200">
                          {d.category}
                        </span>
                        <StatusBadge status={d.status} />
                        <span className="text-[10px] text-blue-700 font-medium">{d.eventTitle || 'General / Unassigned'}</span>
                      </div>
                      <h3 className="text-base font-bold text-slate-900 font-display">
                        {d.title}
                      </h3>
                      <p className="text-xs text-slate-500 mt-0.5">
                        Requested by <strong className="text-slate-800">{d.requestedBy}</strong> on {d.requestDate}
                      </p>
                    </div>

                    <div className="text-left sm:text-right shrink-0">
                      <span className="text-[10px] uppercase font-mono text-slate-400 block">
                        Voucher Amount
                      </span>
                      <span className="text-xl sm:text-2xl font-black text-blue-600 font-display">
                        ₱{Number(d.amount).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                      </span>
                    </div>
                  </div>

                  {/* Description & Justification */}
                  <p className="text-xs text-slate-600 leading-relaxed bg-slate-50 p-3 rounded-xl border border-slate-200">
                    {d.description}
                  </p>

                  {/* Visual Multi-Level Approval Timeline */}
                  <ApprovalTimeline disbursement={d} />

                  {/* Footer Bar: Receipt Preview & RBAC Authorization Buttons */}
                  <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
                    {/* Receipt link */}
                    <button
                      type="button"
                      onClick={() => setActiveReceiptUrl(d.receiptUrl)}
                      className="inline-flex items-center gap-1.5 text-xs text-blue-600 hover:text-blue-700 font-mono font-medium cursor-pointer"
                    >
                      <Receipt className="w-3.5 h-3.5" />
                      <span>View Receipt Attachment ({d.receiptName})</span>
                      <ExternalLink className="w-3 h-3" />
                    </button>

                    {/* RBAC Action Controls */}
                    <div className="flex items-center gap-2">
                      {/* Step 1 to 2: Finance Officer Verification */}
                      {isSubmitted && canFinanceVerify && (
                        <button
                          onClick={() => handleFinanceApprove(d.id)}
                          className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold font-display uppercase tracking-wider transition-all flex items-center gap-1.5 shadow-xs cursor-pointer"
                        >
                          <CheckCircle className="w-3.5 h-3.5" />
                          <span>Finance Verify</span>
                        </button>
                      )}

                      {/* Step 2 to 3: Executive Officer Sign-Off */}
                      {isFinanceApproved && canExecutiveSign && (
                        <button
                          onClick={() => handleExecutiveSign(d.id)}
                          className="px-3.5 py-1.5 rounded-lg bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 text-white text-xs font-semibold font-display uppercase tracking-wider transition-all flex items-center gap-1.5 shadow-xs cursor-pointer"
                        >
                          <ShieldCheck className="w-3.5 h-3.5" />
                          <span>Executive Sign-Off</span>
                        </button>
                      )}

                      {/* Step 3 to 4: Disbursement Payout */}
                      {isExecutiveSigned && canReleaseDisbursement && (
                        <button
                          onClick={() => handleMarkDisbursed(d.id)}
                          className="px-3.5 py-1.5 rounded-lg bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 text-white text-xs font-semibold font-display tracking-wider transition-all flex items-center gap-1.5 shadow-xs cursor-pointer"
                        >
                          <Coins className="w-3.5 h-3.5" />
                          <span>Release Payout</span>
                        </button>
                      )}

                      {/* Reject button */}
                      {!isDisbursed && !isRejected && canRejectDisbursement && (
                        <button
                          onClick={() => handleOpenReject(d.id)}
                          className="px-3 py-1.5 rounded-lg bg-white hover:bg-rose-50 text-slate-500 hover:text-rose-600 border border-slate-300 hover:border-rose-300 text-xs font-semibold font-display uppercase tracking-wider transition-all cursor-pointer shadow-2xs"
                        >
                          Reject
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* View: Cash Inflows Ledger */}
      {activeTab === 'inflows' && (
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-slate-500 font-display uppercase tracking-wider text-[11px]">
                  <th className="py-3 px-4 font-bold">Inflow Source & Details</th>
                  <th className="py-3 px-4 font-bold">Category</th>
                  <th className="py-3 px-4 font-bold">Channel & Reference</th>
                  <th className="py-3 px-4 font-bold">Date Recorded</th>
                  <th className="py-3 px-4 font-bold">Recorded By</th>
                  <th className="py-3 px-4 font-bold text-right">Amount (PHP)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredInflows.map((inf) => (
                  <tr key={inf.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3.5 px-4">
                      <div className="font-bold text-slate-900 font-display">
                        {inf.source}
                      </div>
                      <div className="text-[10px] text-blue-600 font-medium mt-0.5">{inf.eventTitle || 'General / Unassigned'}</div>
                      {inf.notes && (
                        <div className="text-[11px] text-slate-500 truncate max-w-xs">
                          {inf.notes}
                        </div>
                      )}
                    </td>

                    <td className="py-3.5 px-4">
                      <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 text-[11px] font-mono border border-slate-200">
                        {inf.category}
                      </span>
                    </td>

                    <td className="py-3.5 px-4 font-mono text-slate-700">
                      <div className="font-medium">{inf.paymentMethod}</div>
                      <div className="text-[10px] text-slate-400">{inf.referenceNo}</div>
                    </td>

                    <td className="py-3.5 px-4 font-mono text-slate-500">
                      {inf.date}
                    </td>

                    <td className="py-3.5 px-4 text-slate-700">
                      {inf.recordedBy}
                    </td>

                    <td className="py-3.5 px-4 text-right">
                      <span className="font-extrabold text-emerald-600 font-display text-sm">
                        +₱{Number(inf.amount).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* View: Unified Financial Ledger */}
      {activeTab === 'ledger' && (
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
          <div className="p-4 border-b border-slate-100 bg-slate-50/70 flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-slate-900 font-display uppercase tracking-wider">
                Automated Financial Ledger (Credits &amp; Approved Debits)
              </h3>
              <p className="text-xs text-slate-500">
                Entries are posted automatically upon inflow recording or final executive approval, with duplicate-entry protection.
              </p>
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-slate-500 font-display uppercase tracking-wider text-[11px]">
                  <th className="py-3 px-4 font-bold">Date</th>
                  <th className="py-3 px-4 font-bold">Particulars &amp; Event</th>
                  <th className="py-3 px-4 font-bold">Category</th>
                  <th className="py-3 px-4 font-bold">Reference</th>
                  <th className="py-3 px-4 font-bold">Approved By</th>
                  <th className="py-3 px-4 font-bold text-right">Amount (PHP)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredLedgerEntries.map((entry) => (
                  <tr key={entry.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3 px-4 font-mono text-slate-500">{entry.date}</td>
                    <td className="py-3 px-4">
                      <div className="font-bold text-slate-900 font-display">{entry.title}</div>
                      <div className="text-[10px] text-blue-600">{entry.eventTitle}</div>
                    </td>
                    <td className="py-3 px-4">
                      <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 text-[11px] font-mono border border-slate-200">
                        {entry.category}
                      </span>
                    </td>
                    <td className="py-3 px-4 font-mono text-slate-600">{entry.referenceNo}</td>
                    <td className="py-3 px-4 text-slate-700">{entry.approvedBy}</td>
                    <td className="py-3 px-4 text-right">
                      <span
                        className={`font-extrabold font-display text-sm ${
                          entry.type === 'credit' ? 'text-emerald-600' : 'text-rose-600'
                        }`}
                      >
                        {entry.type === 'credit' ? '+' : '-'}₱
                        {Number(entry.amount).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Record Inflow Modal */}
      <CashInflowModal
        key={`inflow-${selectedEventId}`}
        isOpen={isInflowModalOpen}
        onClose={() => setIsInflowModalOpen(false)}
        onCreated={loadData}
        events={events}
        defaultEventId={selectedEventId === 'all' || selectedEventId === 'unassigned' ? '' : selectedEventId}
      />

      {/* Request Disbursement Modal */}
      <DisbursementModal
        key={`disbursement-${selectedEventId}`}
        isOpen={isDisbursementModalOpen}
        onClose={() => setIsDisbursementModalOpen(false)}
        onCreated={loadData}
        events={events}
        defaultEventId={selectedEventId === 'all' || selectedEventId === 'unassigned' ? '' : selectedEventId}
      />

      {/* Receipt Image Preview Modal */}
      <Modal
        isOpen={!!activeReceiptUrl}
        onClose={() => setActiveReceiptUrl(null)}
        title="Official Receipt / Quotation Document"
        subtitle="Supporting financial verification document"
        maxWidth="max-w-lg"
      >
        <div className="p-2 bg-slate-50 rounded-xl border border-slate-200 flex items-center justify-center">
          <img
            src={activeReceiptUrl}
            alt="Official receipt"
            className="max-h-96 w-auto rounded-lg object-contain shadow-xs"
          />
        </div>
      </Modal>

      {/* Reject Voucher Modal */}
      <Modal
        isOpen={!!rejectingId}
        onClose={() => setRejectingId(null)}
        title="Reject Disbursement Voucher"
        subtitle="Please provide an audit justification reason for denying this disbursement."
        maxWidth="max-w-md"
      >
        <form onSubmit={handleConfirmReject} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 font-display mb-1">
              Audit Reason for Rejection *
            </label>
            <textarea
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              required
              rows={3}
              placeholder="e.g. Incomplete supplier tax invoice, exceeds approved Q4 budget allocation..."
              className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-300 text-slate-900 text-xs focus:outline-none focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500"
            />
          </div>

          <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-end gap-3">
            <button
              type="button"
              onClick={() => setRejectingId(null)}
              className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-500 hover:text-slate-800 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-semibold font-display tracking-wider uppercase text-xs shadow-md shadow-rose-500/20 transition-all cursor-pointer"
            >
              Confirm Rejection
            </button>
          </div>
        </form>
      </Modal>
      {/* Viewable React-PDF Report Modal */}
      <FinancePDFModal
        isOpen={isPdfModalOpen}
        onClose={() => setIsPdfModalOpen(false)}
        inflows={inflows}
        disbursements={disbursements}
        events={events}
      />
    </div>
  );
};

export default FinancePage;
