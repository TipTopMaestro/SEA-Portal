import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '../../context/AuthContext';
import { portalService } from '../../services/portalService';
import { useNotification } from '../../context/NotificationContext';
import DigitalMemberCard from '../../components/membership/DigitalMemberCard';
import DuesUpdateModal from '../../components/membership/DuesUpdateModal';
import MemberHistoryModal from '../../components/hr/MemberHistoryModal';
import Modal from '../../components/common/Modal';
import PageHeader from '../../components/common/PageHeader';
import StatusBadge from '../../components/common/StatusBadge';
import RoleBadge from '../../components/common/RoleBadge';
import StatCard from '../../components/common/StatCard';
import ExportButton from '../../components/common/ExportButton';
import {
  Users,
  Search,
  CreditCard,
  CheckCircle,
  AlertCircle,
  Clock,
  Send,
  History
} from 'lucide-react';

const MembershipPage = () => {
  const { user: currentUser, ROLES, PERMISSIONS, can, refreshUser } = useAuth();
  const { showToast } = useNotification();

  const [users, setUsers] = useState([]);
  const [payments, setPayments] = useState([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [selectedUserForDues, setSelectedUserForDues] = useState(null);
  const [isDuesModalOpen, setIsDuesModalOpen] = useState(false);
  const [historyUser, setHistoryUser] = useState(null);

  // Student Payment submission modal
  const [isPayProofModalOpen, setIsPayProofModalOpen] = useState(false);
  const [paymentRef, setPaymentRef] = useState('');
  const [paymentChannel, setPaymentChannel] = useState('GCash');
  const [paymentReceipt, setPaymentReceipt] = useState(null);
  const [isReceiptReading, setIsReceiptReading] = useState(false);
  const receiptInputRef = useRef(null);

  const canViewRoster = can(PERMISSIONS.VIEW_MEMBER_ROSTER);
  const canManageDues = can(PERMISSIONS.MANAGE_DUES);
  const canExportMembers = can(PERMISSIONS.EXPORT_ORG_MEMBERS);
  const canViewMemberHistory = can(PERMISSIONS.VIEW_MEMBER_HISTORY);

  const loadData = () => {
    setUsers(portalService.getUsers());
    setPayments(portalService.getMembershipPayments());
  };

  useEffect(() => {
    loadData();
  }, []);

  // Stats calculation
  const totalMembers = users.length;
  const paidCount = users.filter((u) => u.duesStatus === 'paid').length;
  const pendingCount = users.filter((u) => u.duesStatus === 'pending').length;
  const unpaidCount = users.filter((u) => u.duesStatus === 'unpaid').length;
  const totalRevenueCollected = paidCount * 200;

  const filteredUsers = users.filter((u) => {
    const matchesStatus = statusFilter === 'all' || u.duesStatus === statusFilter;
    const matchesSearch =
      u.name.toLowerCase().includes(search.toLowerCase()) ||
      u.ign.toLowerCase().includes(search.toLowerCase()) ||
      u.studentId.toLowerCase().includes(search.toLowerCase()) ||
      u.program.toLowerCase().includes(search.toLowerCase());
    return matchesStatus && matchesSearch;
  });

  const handleOpenDuesModal = (user) => {
    setSelectedUserForDues(user);
    setIsDuesModalOpen(true);
  };

  const renderRosterActions = (member, mobile = false) => {
    if (!canViewMemberHistory && !canManageDues) return null;

    return (
      <div className={mobile ? 'mt-3 flex gap-2' : 'inline-flex items-center gap-1.5'}>
        {canViewMemberHistory && (
          <button
            onClick={() => setHistoryUser(member)}
            className={`inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-100 px-2.5 py-2 text-xs font-semibold uppercase tracking-wider text-slate-700 transition-all hover:bg-slate-200 cursor-pointer ${
              mobile ? 'flex-1 justify-center' : ''
            }`}
          >
            <History className="w-3 h-3" />
            <span>History</span>
          </button>
        )}
        {canManageDues && (
          <button
            onClick={() => handleOpenDuesModal(member)}
            className={`rounded-lg border border-blue-200 bg-blue-50 px-3 py-2 text-xs font-semibold uppercase tracking-wider text-blue-700 transition-all hover:bg-blue-100 cursor-pointer ${
              mobile ? 'flex-1' : ''
            }`}
          >
            Verify Dues
          </button>
        )}
      </div>
    );
  };

  const handleStudentSubmitProof = (e) => {
    e.preventDefault();
    if (!paymentRef.trim()) {
      showToast('Please enter your payment reference number', 'warning');
      return;
    }
    if (paymentChannel === 'GCash' && !paymentReceipt) {
      showToast('Please upload your GCash receipt screenshot', 'warning');
      return;
    }

    try {
      portalService.submitMembershipPayment(
        currentUser.id,
        {
          amount: 200,
          paymentMethod: paymentChannel,
          referenceNo: paymentRef,
          receiptName: paymentReceipt?.name,
          receiptUrl: paymentReceipt?.dataUrl,
        },
        currentUser
      );
      showToast('Payment proof submitted! Finance Officer will verify shortly.', 'success');
      setIsPayProofModalOpen(false);
      setPaymentRef('');
      setPaymentReceipt(null);
      if (receiptInputRef.current) receiptInputRef.current.value = '';
      loadData();
      refreshUser();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleReceiptUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setPaymentReceipt(null);
      e.target.value = '';
      showToast('Upload a GCash receipt image in JPG, PNG, or WebP format.', 'warning');
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      setPaymentReceipt(null);
      e.target.value = '';
      showToast('Receipt image must be 2 MB or smaller.', 'warning');
      return;
    }

    setIsReceiptReading(true);
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result !== 'string') {
        setPaymentReceipt(null);
        showToast('Unable to read the receipt image.', 'error');
      } else {
        setPaymentReceipt({ name: file.name, dataUrl: reader.result });
      }
      setIsReceiptReading(false);
    };
    reader.onerror = () => {
      setPaymentReceipt(null);
      setIsReceiptReading(false);
      showToast('Unable to read the receipt image.', 'error');
    };
    reader.readAsDataURL(file);
  };

  const myPayments = payments.filter(
    (p) => p.userId === currentUser?.id || p.studentId === currentUser?.studentId
  );

  return (
    <div className="space-y-6">
      <PageHeader
        role={currentUser?.role}
        title={canViewRoster ? 'Registration & Membership Dues' : 'Membership Dues'}
        description={canViewRoster
          ? 'Track student varsity profiles, digital credential passes, and semester organizational dues settlements.'
          : 'Your varsity pass, dues status, and payment details.'}
        actions={canExportMembers && (
          <ExportButton data={users} filename="dnsc_membership_dues" label="Export Dues Report" />
        )}
      />

      {/* Org-Wide KPI Cards (Officers Only - hidden from general members) */}
      {canViewRoster && (
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
          <StatCard
            title="Total Academy Members"
            value={totalMembers}
            subtitle="Enrolled students"
            icon={Users}
            color="blue"
          />
          <StatCard
            title="Dues Collected"
            value={`₱${totalRevenueCollected.toLocaleString()}`}
            subtitle={`${paidCount} of ${totalMembers} paid`}
            icon={CreditCard}
            trend={`${Math.round((paidCount / (totalMembers || 1)) * 100)}%`}
            color="emerald"
          />
          <StatCard
            title="Pending Verification"
            value={pendingCount}
            subtitle="Awaiting officer audit"
            icon={Clock}
            color="amber"
          />
          <StatCard
            title="Unpaid Members"
            value={unpaidCount}
            subtitle="₱200/semester"
            icon={AlertCircle}
            color="purple"
          />
        </div>
      )}

      {/* Two Column Layout: Student Digital Card on Left + Payment Status / Info on Right */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        {/* Digital ID Pass */}
        {!canViewRoster && (
          <div className="lg:col-span-1 space-y-3">
            <div className="flex items-center justify-between px-1">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 font-display">
                Your Academy Varsity Pass
              </h3>
              <span className="text-[10px] text-blue-600 font-mono font-semibold">Live RFID / QR</span>
            </div>
            <DigitalMemberCard user={currentUser} />
          </div>
        )}

        {/* Officers see a compact personal status; member payment details stay in the full panel. */}
        {canViewRoster ? (
          <div className="lg:col-span-3 flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 shadow-2xs">
            <span className="text-xs font-medium text-slate-500">Your membership dues</span>
            <StatusBadge status={currentUser?.duesStatus} />
          </div>
        ) : (
        <div className="lg:col-span-2 space-y-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5">
          <div>
            <div className="mb-3 flex items-center justify-between gap-3 border-b border-slate-100 pb-3">
              <div className="min-w-0">
                <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                  Membership Dues
                </span>
                <div className="mt-1 flex flex-wrap items-center gap-2">
                  <h3 className="text-base font-bold text-slate-900 font-display sm:text-lg">
                    Semester 1
                  </h3>
                  <StatusBadge status={currentUser?.duesStatus} />
                </div>
              </div>
              <div className="shrink-0 text-right">
                <span className="block text-[10px] font-medium text-slate-500">Amount due</span>
                <span className="text-xl font-bold text-blue-600 font-display sm:text-2xl">
                  ₱200
                </span>
              </div>
            </div>

            <p className="mb-3 text-[11px] leading-relaxed text-slate-600">
              Supports academy activities and tournament costs.
            </p>

            {currentUser?.duesStatus === 'paid' ? (
              <div className="flex items-center gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2.5 text-emerald-800">
                <CheckCircle className="h-4 w-4 shrink-0 text-emerald-600" />
                <div className="min-w-0 text-xs leading-snug">
                  <span className="font-semibold text-emerald-900">Paid and verified</span>
                  <span className="ml-1">You’re in good standing.</span>
                </div>
              </div>
            ) : currentUser?.duesStatus === 'pending' ? (
              <div className="flex items-center gap-2.5 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2.5 text-amber-800">
                <Clock className="h-4 w-4 shrink-0 text-amber-600" />
                <div className="min-w-0 text-xs leading-snug">
                  <span className="font-semibold text-amber-900">Payment submitted</span>
                  <span className="ml-1">Waiting for verification.</span>
                </div>
              </div>
            ) : (
              <div className="flex flex-col gap-2.5 rounded-xl border border-rose-200 bg-rose-50 p-3 text-rose-800 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex min-w-0 items-center gap-2.5">
                  <AlertCircle className="h-4 w-4 shrink-0 text-rose-600" />
                  <div className="min-w-0 text-xs leading-snug">
                    <span className="font-semibold text-rose-900">Payment required</span>
                    <span className="ml-1">Submit proof to verify your dues.</span>
                  </div>
                </div>
                <button
                  onClick={() => setIsPayProofModalOpen(true)}
                  className="inline-flex w-full shrink-0 items-center justify-center gap-1.5 rounded-lg bg-rose-600 px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-rose-500 sm:w-auto"
                >
                  <Send className="h-3.5 w-3.5" />
                  Submit Proof
                </button>
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-slate-100 pt-3 text-[10px] text-slate-500 sm:text-[11px]">
            <span><strong className="font-semibold text-slate-700">GCash</strong> 0917-882-9901</span>
            <span>Treasury Desk · ICT Lab 3</span>
          </div>

          {myPayments.length > 0 && (
            <div className="space-y-2 border-t border-slate-100 pt-3">
              <span className="block text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                Recent payments
              </span>
              {myPayments.slice(0, 3).map((p) => (
                <div key={p.id} className="flex min-w-0 items-center justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2 text-xs">
                  <div className="min-w-0">
                    <span className="block font-semibold text-slate-800">₱{p.amount} · {p.paymentMethod}</span>
                    <span className="block truncate text-[10px] text-slate-500">
                      Ref: {p.referenceNo} · Submitted: {p.submittedAt}
                      {p.verifiedBy ? ` · Verified by ${p.verifiedBy}` : ''}
                    </span>
                  </div>
                  <StatusBadge status={p.status} />
                </div>
              ))}
            </div>
          )}
        </div>
        )}
      </div>

      {/* Roster & Dues Tracking Table (Authorized Officers Only) */}
      {canViewRoster && (
      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
        <div className="p-4 sm:p-5 border-b border-slate-100 flex flex-col md:flex-row md:items-center justify-between gap-3 bg-slate-50/70">
          <div>
            <h3 className="text-base font-bold text-slate-900 font-display flex items-center gap-2">
              <Users className="w-4 h-4 text-blue-600" />
              <span>DNSC Student Esports Academy Member Roster</span>
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Comprehensive registry of student members, collegiate programs, and dues status.
            </p>
          </div>

          <div className="grid w-full grid-cols-1 gap-2 sm:flex sm:w-auto sm:flex-wrap sm:items-center sm:gap-2.5">
            <div className="relative w-full sm:w-auto">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search member, IGN, ID..."
                className="w-full rounded-xl border border-slate-300 bg-white py-2 pl-8 pr-3 text-xs text-slate-800 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-500/20 sm:w-56 sm:py-1.5"
              />
            </div>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="w-full cursor-pointer rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-slate-700 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-500/20 sm:w-auto sm:py-1.5"
            >
              <option value="all">All Dues Status</option>
              <option value="paid">Paid</option>
              <option value="pending">Pending Verification</option>
              <option value="unpaid">Unpaid</option>
            </select>
          </div>
        </div>

        <div className="space-y-3 p-3 lg:hidden">
          {filteredUsers.length === 0 ? (
            <p className="rounded-xl bg-slate-50 p-5 text-center text-xs text-slate-500">
              No members match your search or filter.
            </p>
          ) : (
            filteredUsers.map((u) => (
              <article
                key={u.id}
                className="rounded-2xl border border-slate-200 bg-white p-3.5 shadow-2xs"
              >
                <div className="flex items-start gap-3">
                  <img
                    src={u.avatar}
                    alt=""
                    className="h-11 w-11 shrink-0 rounded-full border border-slate-200 bg-slate-100 object-cover"
                  />
                  <div className="min-w-0 flex-1">
                    <h4 className="break-words text-sm font-bold text-slate-900">
                      {u.name}
                    </h4>
                    <p className="mt-0.5 truncate text-xs text-blue-600">[{u.ign}]</p>
                    <p className="mt-1 break-all text-[11px] text-slate-500">{u.email}</p>
                  </div>
                </div>

                <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                  <RoleBadge role={u.role} size="xs" showIcon={false} />
                  <StatusBadge status={u.duesStatus} />
                </div>

                <dl className="mt-3 grid grid-cols-2 gap-3 rounded-xl bg-slate-50 p-3 text-xs">
                  <div className="min-w-0">
                    <dt className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                      Student ID
                    </dt>
                    <dd className="mt-0.5 break-words font-mono text-slate-700">{u.studentId}</dd>
                  </div>
                  <div className="min-w-0">
                    <dt className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                      Program
                    </dt>
                    <dd className="mt-0.5 break-words text-slate-700">{u.program}</dd>
                  </div>
                  <div className="col-span-2 min-w-0">
                    <dt className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                      Primary Game
                    </dt>
                    <dd className="mt-0.5 break-words text-slate-700">
                      {u.primaryGame || 'Valorant'}
                    </dd>
                  </div>
                </dl>

                {renderRosterActions(u, true)}
              </article>
            ))
          )}
        </div>

        {/* Table */}
        <div className="hidden overflow-x-auto lg:block">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 text-slate-500 font-display uppercase tracking-wider text-[11px]">
                <th className="py-3 px-4 font-bold">Student Member</th>
                <th className="py-3 px-4 font-bold">Student ID & Year</th>
                <th className="py-3 px-4 font-bold">Primary Title</th>
                <th className="py-3 px-4 font-bold">Role</th>
                <th className="py-3 px-4 font-bold">Dues Status</th>
                <th className="py-3 px-4 font-bold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredUsers.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-xs text-slate-500">
                    No members match your search or filter.
                  </td>
                </tr>
              ) : filteredUsers.map((u) => {
                return (
                  <tr key={u.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-3">
                        <img
                          src={u.avatar}
                          alt={u.name}
                          className="w-9 h-9 rounded-full border border-slate-200 object-cover bg-slate-100"
                        />
                        <div>
                          <div className="font-bold text-slate-900 font-display">
                            {u.name}{' '}
                            <span className="text-blue-600 font-normal">[{u.ign}]</span>
                          </div>
                          <div className="text-[11px] text-slate-500">{u.email}</div>
                        </div>
                      </div>
                    </td>

                    <td className="py-3.5 px-4">
                      <div className="font-mono text-slate-700 font-medium">{u.studentId}</div>
                      <div className="text-[11px] text-slate-500">{u.program}</div>
                    </td>

                    <td className="py-3.5 px-4">
                      <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 font-mono text-[11px] border border-slate-200">
                        {u.primaryGame || 'Valorant'}
                      </span>
                    </td>

                    <td className="py-3.5 px-4">
                      <RoleBadge role={u.role} size="xs" showIcon={false} />
                    </td>

                    <td className="py-3.5 px-4">
                      <StatusBadge status={u.duesStatus} />
                    </td>

                    <td className="py-3.5 px-4 text-right">
                      {renderRosterActions(u)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
      )}

      {/* Dues Update Modal for Officers */}
      <DuesUpdateModal
        isOpen={isDuesModalOpen}
        onClose={() => setIsDuesModalOpen(false)}
        targetUser={selectedUserForDues}
        onUpdated={() => {
          loadData();
          refreshUser();
        }}
      />

      <MemberHistoryModal
        isOpen={!!historyUser}
        onClose={() => setHistoryUser(null)}
        targetUser={historyUser}
      />

      {/* Student Submit Proof Modal */}
      <Modal
        isOpen={isPayProofModalOpen}
        onClose={() => setIsPayProofModalOpen(false)}
        title="Submit Dues Payment Proof"
        subtitle="Upload your GCash receipt and reference number for officer verification"
        maxWidth="max-w-md"
      >
        <form onSubmit={handleStudentSubmitProof} className="space-y-4">
          <div className="p-4 rounded-2xl bg-blue-50 border border-blue-200 text-xs text-blue-900">
            <span className="font-bold font-display uppercase block mb-1 text-white-950">
              GCash Payment Details:
            </span>
            <div className="font-mono text-slate-700">
              Account Name: DNSC Esports Academy Treasury<br />
              GCash Number: 0917-882-9901<br />
              Amount Due: ₱200.00
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 font-display mb-1.5">
              Payment Method
            </label>
            <select
              value={paymentChannel}
              onChange={(e) => setPaymentChannel(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-300 text-slate-900 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
            >
              <option value="GCash">GCash</option>
              <option value="Maya">Maya</option>
              <option value="Cash at Lab">Paid in Cash at Scrimmage Lab</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 font-display mb-1.5">
              Reference / Transaction No. *
            </label>
            <input
              type="text"
              value={paymentRef}
              onChange={(e) => setPaymentRef(e.target.value)}
              placeholder="e.g. 1029384756 or Cash Receipt #104"
              className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-300 text-slate-900 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 font-display mb-1.5">
              GCash Receipt Screenshot {paymentChannel === 'GCash' ? '*' : '(optional)'}
            </label>
            <input
              ref={receiptInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={handleReceiptUpload}
              className="w-full text-xs text-slate-600 rounded-xl file:mr-3 file:rounded-lg file:border-0 file:bg-blue-50 file:px-3 file:py-2 file:text-xs file:font-semibold file:text-blue-700 hover:file:bg-blue-100"
            />
            <p className="mt-1 text-[10px] text-slate-400">
              Upload a clear receipt image, up to 2 MB, so Finance can verify the transaction.
            </p>
            {paymentReceipt && (
              <div className="mt-2 flex items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 p-2">
                <img
                  src={paymentReceipt.dataUrl}
                  alt="Selected GCash receipt"
                  className="h-14 w-14 rounded-lg border border-slate-200 object-cover"
                />
                <span className="truncate text-xs text-slate-600">{paymentReceipt.name}</span>
              </div>
            )}
          </div>

          <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-end gap-3">
            <button
              type="button"
              onClick={() => setIsPayProofModalOpen(false)}
              className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-500 hover:text-slate-800 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isReceiptReading}
              className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 text-white font-semibold font-display tracking-wider uppercase text-xs shadow-md shadow-blue-500/20 transition-all flex items-center gap-2 cursor-pointer"
            >
              <Send className="w-3.5 h-3.5" />
              <span>{isReceiptReading ? 'Reading Receipt...' : 'Submit for Verification'}</span>
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default MembershipPage;
