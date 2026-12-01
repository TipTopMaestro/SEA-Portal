import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useNotification } from '../../context/NotificationContext';
import { portalService } from '../../services/portalService';
import QRGeneratorModal from '../../components/attendance/QRGeneratorModal';
import QRScannerView from '../../components/attendance/QRScannerView';
import StudentQRPass from '../../components/attendance/StudentQRPass';
import ExportButton from '../../components/common/ExportButton';
import HeroBanner from '../../components/common/HeroBanner';
import StatStrip from '../../components/common/StatStrip';
import RingProgress from '../../components/common/RingProgress';
import {
  QrCode,
  Calendar,
  Users,
  Search,
  Plus,
  Clock,
  MapPin,
  CheckCircle2,
  Check,
  X,
  Smartphone,
  BarChart3,
  Power,
  SlidersHorizontal,
  ChevronDown
} from 'lucide-react';

const AttendancePage = () => {
  const { user: currentUser, role, PERMISSIONS, can } = useAuth();
  const { showToast } = useNotification();
  const [events, setEvents] = useState([]);
  const [records, setRecords] = useState([]);
  const [users, setUsers] = useState([]);

  const canViewAllAttendance = can(PERMISSIONS.VIEW_ALL_ATTENDANCE);
  const canHostEvents = can(PERMISSIONS.HOST_ATTENDANCE);
  const canScanAttendance = can(PERMISSIONS.SCAN_ATTENDANCE);
  const canExportAttendance = can(PERMISSIONS.EXPORT_ATTENDANCE);
  const isAttendancePresent = (record) => {
    const status = String(record.status || '').toLowerCase();
    return status
      ? ['present', 'verified present', 'checked in'].includes(status)
      : record.present !== false;
  };

  const [activeTab, setActiveTab] = useState(() =>
    canScanAttendance ? 'scanner' : canViewAllAttendance ? 'events' : 'my-qr'
  );
  const [selectedScanEventId, setSelectedScanEventId] = useState('');
  const [search, setSearch] = useState('');
  const [eventFilter, setEventFilter] = useState('all');
  const [isMobileFiltersOpen, setIsMobileFiltersOpen] = useState(false);
  const [isGeneratorOpen, setIsGeneratorOpen] = useState(false);

  const allowedTabs = canViewAllAttendance
    ? [
        ...(canScanAttendance ? ['scanner'] : []),
        'events',
        'analytics',
        'logs',
        'my-qr',
      ]
    : ['my-qr', 'events', 'logs'];

  const currentTab = allowedTabs.includes(activeTab) ? activeTab : allowedTabs[0];

  useEffect(() => {
    setActiveTab(canScanAttendance ? 'scanner' : canViewAllAttendance ? 'events' : 'my-qr');
  }, [role, canScanAttendance, canViewAllAttendance]);

  const loadData = () => {
    setEvents(portalService.getAttendanceEvents());
    setRecords(portalService.getAttendanceRecords());
    setUsers(portalService.getUsers());
  };

  useEffect(() => {
    loadData();
  }, []);

  // Stats
  const myRecords = records.filter((r) => r.studentId === currentUser?.studentId);
  const scopedRecords = canViewAllAttendance ? records : myRecords;
  const totalScans = scopedRecords.length;
  const activeEventsCount = events.filter((e) => !portalService.isEventExpired(e)).length;
  const scrimmageScans = scopedRecords.filter((r) =>
    r.eventTitle.toLowerCase().includes('scrimmage')
  ).length;

  // Participation analytics
  const eventSummaries = events.map((evt) => {
    const count = records.filter((r) => r.eventId === evt.id).length;
    const expected = Number(evt.expectedAttendees) || 1;
    const rate = Math.min(100, Math.round((count / expected) * 100));
    return {
      ...evt,
      presentCount: count,
      rate,
      expired: portalService.isEventExpired(evt),
    };
  });

  const memberParticipation = users
    .filter((u) => (u.accountStatus || 'approved') === 'approved')
    .map((u) => {
      const attended = records.filter((r) => r.studentId === u.studentId).length;
      const rate = events.length ? Math.min(100, Math.round((attended / events.length) * 100)) : 0;
      return {
        id: u.id,
        name: u.name,
        ign: u.ign,
        studentId: u.studentId,
        attended,
        rate,
      };
    })
    .sort((a, b) => b.attended - a.attended);

  const handleToggleEvent = (evt) => {
    const expired = portalService.isEventExpired(evt);
    try {
      portalService.toggleAttendanceEventStatus(evt.id, expired, currentUser);
      showToast(
        `${expired ? 'Reopened' : 'Closed'} attendance session for "${evt.title}".`,
        'info'
      );
      loadData();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const filteredRecords = scopedRecords.filter((r) => {
    const matchesEvent = eventFilter === 'all' || r.eventId === eventFilter;
    const matchesSearch =
      r.studentName.toLowerCase().includes(search.toLowerCase()) ||
      r.ign.toLowerCase().includes(search.toLowerCase()) ||
      r.studentId.toLowerCase().includes(search.toLowerCase()) ||
      r.eventTitle.toLowerCase().includes(search.toLowerCase());
    return matchesEvent && matchesSearch;
  });
  const activeFiltersCount = Number(Boolean(search.trim())) + Number(eventFilter !== 'all');

  return (
    <div className="space-y-6">
      {/* Hero banner */}
      <HeroBanner
        title="Check in."
        highlight="Level up."
        subtitle={
          canViewAllAttendance
            ? 'Real-time attendance for scrimmages, campus booths, and assemblies.'
            : 'Display your unique attendance QR pass and view your personal check-in history.'
        }
        chips={['Scrimmage', 'Booth', 'Assembly']}
      >
        {canHostEvents && (
          <button
            onClick={() => setIsGeneratorOpen(true)}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-2xl bg-gradient-to-r from-blue-600 to-indigo-600 text-white text-xs font-semibold uppercase tracking-wider cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Create Attendance Session</span>
          </button>
        )}
        {canExportAttendance && (
          <ExportButton data={scopedRecords} filename="attendance_records_log" label="Export Logs" />
        )}
      </HeroBanner>

      {/* Stat strip + ring */}
      {canViewAllAttendance ? (
        <div className="grid grid-cols-1 lg:grid-cols-[1fr_220px] gap-4">
          <StatStrip
            stats={[
              { label: 'Check-Ins', value: totalScans, unit: 'verified', icon: Users },
              { label: 'Live Sessions', value: activeEventsCount, unit: 'open', icon: Clock },
              { label: 'Scrimmage', value: scrimmageScans, unit: 'check-ins', icon: CheckCircle2 },
              { label: 'Events', value: events.length, unit: 'hosted', icon: Calendar },
            ]}
          />
          <RingProgress
            percent={events.length ? Math.round((activeEventsCount / events.length) * 100) : 0}
            label="Active"
            caption={`${activeEventsCount} / ${events.length} sessions`}
          />
        </div>
      ) : (
        <StatStrip
          singleRow
          stats={[
            { label: 'My Check-Ins', value: totalScans, unit: 'verified', icon: CheckCircle2 },
            { label: 'Available Activities', value: activeEventsCount, unit: 'active', icon: Clock },
            { label: 'Total Activities', value: events.length, unit: 'listed', icon: Calendar },
          ]}
        />
      )}

      {/* Tab navigation */}
      <div
        className={`border-b border-slate-200 pb-3 ${
          canViewAllAttendance
            ? 'flex flex-wrap items-center justify-between gap-2'
            : 'min-w-0'
        }`}
      >
        <div
          role={canViewAllAttendance ? undefined : 'tablist'}
          aria-label={canViewAllAttendance ? undefined : 'Attendance sections'}
          tabIndex={canViewAllAttendance ? undefined : 0}
          className={`${
            canViewAllAttendance
              ? 'flex flex-wrap gap-2'
              : 'flex w-full min-w-0 snap-x snap-mandatory gap-2 overflow-x-auto overscroll-x-contain scroll-smooth touch-pan-x scrollbar-none'
          }`}
        >
          {canViewAllAttendance ? (
            <>
              {canScanAttendance && (
                <button
                  onClick={() => setActiveTab('scanner')}
                  className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold uppercase font-display tracking-wider transition-all cursor-pointer ${
                    currentTab === 'scanner'
                      ? 'bg-blue-600 text-white shadow-xs'
                      : 'bg-white text-slate-600 hover:text-slate-900 hover:bg-slate-50 border border-slate-200'
                  }`}
                >
                  <Smartphone className="w-4 h-4" />
                  <span>Scan Student QR</span>
                </button>
              )}

              <button
                onClick={() => setActiveTab('events')}
                className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold uppercase font-display tracking-wider transition-all cursor-pointer ${
                  currentTab === 'events'
                    ? 'bg-blue-600 text-white shadow-xs'
                    : 'bg-white text-slate-600 hover:text-slate-900 hover:bg-slate-50 border border-slate-200'
                }`}
              >
                <QrCode className="w-4 h-4" />
                <span>Events ({events.length})</span>
              </button>

              <button
                onClick={() => setActiveTab('analytics')}
                className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold uppercase font-display tracking-wider transition-all cursor-pointer ${
                  currentTab === 'analytics'
                    ? 'bg-blue-600 text-white shadow-xs'
                    : 'bg-white text-slate-600 hover:text-slate-900 hover:bg-slate-50 border border-slate-200'
                  }`}
              >
                <BarChart3 className="w-4 h-4" />
                <span>Analytics</span>
              </button>

              <button
                onClick={() => setActiveTab('logs')}
                className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold uppercase font-display tracking-wider transition-all cursor-pointer ${
                  currentTab === 'logs'
                    ? 'bg-blue-600 text-white shadow-xs'
                    : 'bg-white text-slate-600 hover:text-slate-900 hover:bg-slate-50 border border-slate-200'
                }`}
              >
                <Users className="w-4 h-4" />
                <span>Attendance Log ({records.length})</span>
              </button>

              <button
                onClick={() => setActiveTab('my-qr')}
                className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold uppercase font-display tracking-wider transition-all cursor-pointer ${
                  currentTab === 'my-qr'
                    ? 'bg-blue-600 text-white shadow-xs'
                    : 'bg-white text-slate-600 hover:text-slate-900 hover:bg-slate-50 border border-slate-200'
                }`}
              >
                <QrCode className="w-4 h-4" />
                <span>My QR Pass</span>
              </button>
            </>
          ) : (
            <>
              <button
                onClick={() => setActiveTab('my-qr')}
                role="tab"
                aria-selected={currentTab === 'my-qr'}
                className={`flex shrink-0 snap-start items-center gap-2 whitespace-nowrap px-4 py-2 rounded-xl text-xs font-semibold uppercase font-display tracking-wider transition-all cursor-pointer ${
                  currentTab === 'my-qr'
                    ? 'bg-blue-600 text-white shadow-xs'
                    : 'bg-white text-slate-600 hover:text-slate-900 hover:bg-slate-50 border border-slate-200'
                }`}
              >
                <QrCode className="w-4 h-4" />
                <span>My Attendance QR</span>
              </button>
              <button
                onClick={() => setActiveTab('events')}
                role="tab"
                aria-selected={currentTab === 'events'}
                className={`flex shrink-0 snap-start items-center gap-2 whitespace-nowrap px-4 py-2 rounded-xl text-xs font-semibold uppercase font-display tracking-wider transition-all cursor-pointer ${
                  currentTab === 'events'
                    ? 'bg-blue-600 text-white shadow-xs'
                    : 'bg-white text-slate-600 hover:text-slate-900 hover:bg-slate-50 border border-slate-200'
                }`}
              >
                <Calendar className="w-4 h-4" />
                <span>Available Activities ({activeEventsCount})</span>
              </button>
              <button
                onClick={() => setActiveTab('logs')}
                role="tab"
                aria-selected={currentTab === 'logs'}
                className={`flex shrink-0 snap-start items-center gap-2 whitespace-nowrap px-4 py-2 rounded-xl text-xs font-semibold uppercase font-display tracking-wider transition-all cursor-pointer ${
                  currentTab === 'logs'
                    ? 'bg-blue-600 text-white shadow-xs'
                    : 'bg-white text-slate-600 hover:text-slate-900 hover:bg-slate-50 border border-slate-200'
                }`}
              >
                <Users className="w-4 h-4" />
                <span>My Attendance History ({myRecords.length})</span>
              </button>
            </>
          )}
        </div>
      </div>

      {/* Student Unique QR Pass tab */}
      {currentTab === 'my-qr' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
          <StudentQRPass user={currentUser} />
          <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-xs space-y-4">
            <h3 className="text-sm font-bold text-slate-900 font-display uppercase tracking-wider">
              My Attendance History ({myRecords.length} Check-Ins)
            </h3>
            {myRecords.length === 0 ? (
              <p className="text-xs text-slate-400">You have not checked in to any events yet.</p>
            ) : (
              <div className="space-y-2 max-h-80 overflow-y-auto">
                {myRecords.map((rec) => (
                  <div
                    key={rec.id}
                    className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between text-xs"
                  >
                    <div>
                      <div className="font-bold text-slate-900">{rec.eventTitle}</div>
                      <div className="text-[11px] text-slate-500 font-mono">
                        {rec.scanTimestamp} • {rec.scanMethod}
                      </div>
                    </div>
                    <span
                      role="img"
                      title={isAttendancePresent(rec) ? 'Present' : 'Absent'}
                      aria-label={isAttendancePresent(rec) ? 'Present' : 'Absent'}
                      className={`inline-flex items-center justify-center rounded-full border p-1 ${
                        isAttendancePresent(rec)
                          ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                          : 'border-rose-200 bg-rose-50 text-rose-700'
                      }`}
                    >
                      {isAttendancePresent(rec) ? (
                        <Check className="h-3.5 w-3.5" />
                      ) : (
                        <X className="h-3.5 w-3.5" />
                      )}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Scanner tab (authorized officers only) */}
      {canScanAttendance && currentTab === 'scanner' && (
        <div className="py-2">
          <div className="text-center mb-6">
            <h3 className="text-lg font-bold text-slate-900 font-display">
              Officer Student QR Attendance Check-In
            </h3>
            <p className="text-xs text-slate-500 max-w-md mx-auto mt-1">
              Select an active event and scan a student&apos;s personal QR pass via camera or manual fallback.
            </p>
          </div>

          <QRScannerView
            activeEvents={events}
            selectedEventId={selectedScanEventId}
            onScanSuccess={loadData}
          />
        </div>
      )}

      {/* Events / Available Activities tab */}
      {currentTab === 'events' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {events.map((evt) => {
            const count = records.filter((r) => r.eventId === evt.id).length;
            const expired = portalService.isEventExpired(evt);
            const iCheckedIn = myRecords.some((r) => r.eventId === evt.id);
            return (
              <div
                key={evt.id}
                className="bg-white rounded-2xl border border-slate-200 p-5 flex flex-col justify-between hover:border-blue-300 transition-all duration-300 group"
              >
                <div>
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded bg-blue-50 text-blue-700 border border-blue-200 font-bold">
                      {evt.type}
                    </span>
                    <span
                      className={`text-[10px] px-2 py-0.5 rounded-full font-semibold uppercase font-mono ${
                        !expired
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          : 'bg-slate-100 text-slate-500'
                      }`}
                    >
                      {!expired ? 'Active • Open' : 'Expired / Closed'}
                    </span>
                  </div>

                  <h4 className="text-base font-bold text-slate-900 font-display mb-1">
                    {evt.title}
                  </h4>

                  <div className="space-y-1.5 text-xs text-slate-600 mb-4">
                    <div className="flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-slate-400" />
                      <span>{evt.location}</span>
                    </div>
                    <div className="flex items-center gap-1.5 font-mono text-[11px] text-slate-500">
                      <Clock className="w-3.5 h-3.5 text-slate-400" />
                      <span>{evt.date} • {evt.time}</span>
                    </div>
                  </div>
                </div>

                {canViewAllAttendance ? (
                  <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                    <div className="text-xs">
                      <span className="text-slate-400 block text-[10px] uppercase font-mono">
                        Check-Ins
                      </span>
                      <span className="text-base font-bold text-blue-600 font-display">
                        {count} / {evt.expectedAttendees}
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5">
                      {canHostEvents && (
                        <button
                          onClick={() => handleToggleEvent(evt)}
                          className="px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 text-[11px] font-semibold font-display uppercase inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Power className="w-3 h-3" />
                          <span>{expired ? 'Reopen' : 'Close'}</span>
                        </button>
                      )}
                      {canScanAttendance && (
                        <button
                          onClick={() => {
                            setSelectedScanEventId(evt.id);
                            setActiveTab('scanner');
                          }}
                          className="px-3 py-1.5 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 text-xs font-semibold font-display uppercase tracking-wider transition-all cursor-pointer"
                        >
                          Scan
                        </button>
                      )}
                    </div>
                  </div>
                ) : (
                  <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
                    <span className="text-slate-500 font-mono text-[11px]">My Status:</span>
                    <span
                      className={`px-2.5 py-0.5 rounded-full font-semibold text-[11px] ${
                        iCheckedIn
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          : !expired
                          ? 'bg-blue-50 text-blue-700 border border-blue-200'
                          : 'bg-slate-100 text-slate-500'
                      }`}
                    >
                      {iCheckedIn ? 'Checked In' : !expired ? 'Show QR at Venue' : 'Closed'}
                    </span>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Participation Analytics tab (officers only) */}
      {canViewAllAttendance && currentTab === 'analytics' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-3">
            <h3 className="text-sm font-bold text-slate-900 font-display uppercase tracking-wider">
              Event Attendance Summaries
            </h3>
            <div className="space-y-3">
              {eventSummaries.map((evt) => (
                <div key={evt.id} className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-slate-900">{evt.title}</span>
                    <span className="font-mono text-blue-700 font-bold">
                      {evt.presentCount}/{evt.expectedAttendees} ({evt.rate}%)
                    </span>
                  </div>
                  <div className="w-full bg-slate-200 h-2 rounded-full overflow-hidden">
                    <div className="bg-blue-600 h-full rounded-full" style={{ width: `${evt.rate}%` }} />
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-slate-500 font-mono">
                    <span>{evt.date} • {evt.type}</span>
                    <span>{evt.expired ? 'Closed' : 'Active'}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-3">
            <h3 className="text-sm font-bold text-slate-900 font-display uppercase tracking-wider">
              Member Participation Analytics
            </h3>
            <div className="divide-y divide-slate-100">
              {memberParticipation.map((m) => (
                <div key={m.id} className="py-2.5 flex items-center justify-between text-xs">
                  <div>
                    <div className="font-bold text-slate-900">
                      {m.name} <span className="text-blue-600 font-normal">[{m.ign}]</span>
                    </div>
                    <div className="text-[11px] text-slate-500 font-mono">{m.studentId}</div>
                  </div>
                  <div className="text-right">
                    <div className="font-bold text-slate-900 font-display">{m.attended} events</div>
                    <div className="text-[11px] text-emerald-700 font-mono">{m.rate}% rate</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Attendance log (everyone) */}
      {currentTab === 'logs' && (
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
          <div className="p-4 sm:p-5 border-b border-slate-100 flex flex-col lg:flex-row lg:items-center justify-between gap-3 bg-slate-50/70">
            <div className="min-w-0">
              <h3 className="text-base font-bold text-slate-900 font-display flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-blue-600" />
                <span>Real-Time Attendance Audit Log</span>
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Timestamped records with optical scan validation and student identification.
              </p>
            </div>

            <div className="relative flex w-full justify-end lg:hidden">
              <button
                type="button"
                aria-expanded={isMobileFiltersOpen}
                aria-controls="attendance-mobile-filters"
                onClick={() => setIsMobileFiltersOpen((isOpen) => !isOpen)}
                className="inline-flex h-9 items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 shadow-xs"
              >
                <SlidersHorizontal className="h-3.5 w-3.5 text-blue-600" />
                Filters
                {activeFiltersCount > 0 && (
                  <span className="rounded-full bg-blue-50 px-1.5 py-0.5 text-[10px] text-blue-700">
                    {activeFiltersCount}
                  </span>
                )}
                <ChevronDown className={`h-3.5 w-3.5 transition-transform ${isMobileFiltersOpen ? 'rotate-180' : ''}`} />
              </button>
              {isMobileFiltersOpen && (
                <div
                  id="attendance-mobile-filters"
                  className="absolute right-0 top-full z-20 mt-2 grid w-full grid-cols-1 gap-2 rounded-xl border border-slate-200 bg-white p-3 shadow-lg"
                >
                  <div className="relative min-w-0">
                    <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-slate-400" />
                    <input
                      type="text"
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                      placeholder="Search attendee, IGN, ID..."
                      aria-label="Search attendance records"
                      className="h-9 w-full rounded-lg border border-slate-200 bg-white py-1.5 pl-8 pr-2.5 text-xs text-slate-800 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/15"
                    />
                  </div>
                  <select
                    value={eventFilter}
                    onChange={(e) => setEventFilter(e.target.value)}
                    aria-label="Filter attendance by event"
                    className="h-9 w-full min-w-0 rounded-lg border border-slate-200 bg-white px-2.5 text-xs text-slate-700 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/15"
                  >
                    <option value="all">All Events</option>
                    {events.map((event) => (
                      <option key={event.id} value={event.id}>{event.title}</option>
                    ))}
                  </select>
                  {activeFiltersCount > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        setSearch('');
                        setEventFilter('all');
                      }}
                      className="justify-self-end text-[11px] font-semibold text-blue-700 hover:underline"
                    >
                      Clear filters
                    </button>
                  )}
                </div>
              )}
            </div>

            <div className="hidden min-w-0 items-center gap-2 lg:flex">
              <div className="relative min-w-0 sm:flex-none">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search attendee, IGN, ID..."
                  aria-label="Search attendance records"
                  className="h-9 w-full rounded-lg border border-slate-200 bg-white py-1.5 pl-8 pr-2.5 text-xs text-slate-800 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/15 sm:w-52"
                />
              </div>

              <select
                value={eventFilter}
                onChange={(e) => setEventFilter(e.target.value)}
                aria-label="Filter attendance by event"
                className="h-9 w-full min-w-0 truncate rounded-lg border border-slate-200 bg-white px-2.5 text-xs text-slate-700 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/15 sm:w-52"
              >
                <option value="all">All Events</option>
                {events.map((e) => (
                  <option key={e.id} value={e.id}>
                    {e.title}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-slate-500 font-display uppercase tracking-wider text-[11px]">
                  <th className="py-3 px-4 font-bold">Attendee / Student</th>
                  <th className="py-3 px-4 font-bold">Student ID</th>
                  <th className="py-3 px-4 font-bold">Event Name</th>
                  <th className="py-3 px-4 font-bold">Timestamp</th>
                  <th className="py-3 px-4 font-bold">Verification Method</th>
                  <th className="py-3 px-4 font-bold text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredRecords.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-8 text-center text-xs text-slate-400">
                      No attendance scans recorded for this filter.
                    </td>
                  </tr>
                ) : (
                  filteredRecords.map((rec) => (
                    <tr key={rec.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3.5 px-4 font-bold text-slate-900 font-display">
                        {rec.studentName}{' '}
                        <span className="text-blue-600 font-normal">[{rec.ign}]</span>
                      </td>
                      <td className="py-3.5 px-4 font-mono text-slate-600">
                        {rec.studentId}
                      </td>
                      <td className="py-3.5 px-4 text-slate-800 font-medium max-w-xs truncate">
                        {rec.eventTitle}
                      </td>
                      <td className="py-3.5 px-4 font-mono text-slate-500 text-[11px]">
                        {rec.scanTimestamp}
                      </td>
                      <td className="py-3.5 px-4 text-slate-600">
                        <span className="px-2 py-0.5 rounded bg-slate-100 text-[11px] font-mono border border-slate-200">
                          {rec.scanMethod}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <span
                          role="img"
                          title={isAttendancePresent(rec) ? 'Present' : 'Absent'}
                          aria-label={isAttendancePresent(rec) ? 'Present' : 'Absent'}
                          className={`inline-flex items-center justify-center rounded-full border p-1 ${
                            isAttendancePresent(rec)
                              ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                              : 'border-rose-200 bg-rose-50 text-rose-700'
                          }`}
                        >
                          {isAttendancePresent(rec) ? (
                            <Check className="h-3.5 w-3.5" />
                          ) : (
                            <X className="h-3.5 w-3.5" />
                          )}
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Officer QR Generator Modal */}
      {canHostEvents && (
        <QRGeneratorModal
          isOpen={isGeneratorOpen}
          onClose={() => setIsGeneratorOpen(false)}
          onCreated={loadData}
        />
      )}
    </div>
  );
};

export default AttendancePage;