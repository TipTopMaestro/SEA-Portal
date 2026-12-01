import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useNotification } from '../../context/NotificationContext';
import { portalService } from '../../services/portalService';
import {
  Camera,
  CameraOff,
  ScanLine,
  CheckCircle2,
  AlertCircle,
  UserCheck
} from 'lucide-react';

const SCANNER_ROLES = ['admin', 'executive', 'game_manager'];

const QRScannerView = ({ activeEvents = [], selectedEventId: initialEventId, onScanSuccess }) => {
  const { user } = useAuth();
  const { showToast } = useNotification();

  const firstActive = activeEvents.find((e) => !portalService.isEventExpired(e)) || activeEvents[0];
  const [selectedEventId, setSelectedEventId] = useState(initialEventId || firstActive?.id || '');
  const [inputCode, setInputCode] = useState('');
  const [members, setMembers] = useState([]);
  const [selectedDemoStudentId, setSelectedDemoStudentId] = useState('');
  const [lastCheckIn, setLastCheckIn] = useState(null);
  const [errorMsg, setErrorMsg] = useState('');

  // Live Camera state
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraNote, setCameraNote] = useState('');
  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const detectorTimerRef = useRef(null);

  useEffect(() => {
    setMembers(
      portalService.getUsers().filter((u) => (u.accountStatus || 'approved') === 'approved')
    );
  }, []);

  useEffect(() => {
    if (initialEventId) {
      setSelectedEventId(initialEventId);
    } else if (!selectedEventId && firstActive) {
      setSelectedEventId(firstActive.id);
    }
  }, [initialEventId, firstActive, selectedEventId]);

  const stopCamera = () => {
    if (detectorTimerRef.current) {
      clearInterval(detectorTimerRef.current);
      detectorTimerRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setCameraActive(false);
  };

  useEffect(() => () => stopCamera(), []);

  if (!SCANNER_ROLES.includes(user?.role)) {
    return null;
  }

  const selectedEvent = activeEvents.find((e) => e.id === selectedEventId);
  const isSelectedExpired = selectedEvent ? portalService.isEventExpired(selectedEvent) : true;

  const handleProcessScan = (qrPayload, scanMethod = 'Camera QR Scan') => {
    setErrorMsg('');
    try {
      const result = portalService.recordOfficerAttendanceScan(
        selectedEventId,
        qrPayload,
        user,
        scanMethod
      );
      setLastCheckIn(result);
      showToast(
        `Checked in ${result.student.name} (${result.student.studentId}) for "${result.event.title}"!`,
        'success'
      );
      setInputCode('');
      if (onScanSuccess) onScanSuccess();
    } catch (err) {
      setErrorMsg(err.message);
      showToast(err.message, 'error');
    }
  };

  const startCamera = async () => {
    setErrorMsg('');
    setCameraNote('');
    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraNote('Camera API is unavailable in this browser. Use Demo Quick-Scan or Manual Entry below.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' },
      });
      streamRef.current = stream;
      setCameraActive(true);
      setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.play().catch(() => {});
        }
      }, 50);

      if ('BarcodeDetector' in window) {
        const detector = new window.BarcodeDetector({ formats: ['qr_code'] });
        detectorTimerRef.current = setInterval(async () => {
          if (!videoRef.current || videoRef.current.readyState < 2) return;
          try {
            const codes = await detector.detect(videoRef.current);
            if (codes.length > 0 && codes[0].rawValue) {
              stopCamera();
              handleProcessScan(codes[0].rawValue, 'Camera QR Scan');
            }
          } catch {
            // ignore transient frame error
          }
        }, 500);
      } else {
        setCameraNote(
          'Live camera preview started. Automatic QR decoding requires BarcodeDetector; use Demo Quick-Scan or Manual Student ID below if not auto-detected.'
        );
      }
    } catch {
      setCameraNote('Camera permission denied or no camera found. Use Demo Quick-Scan or Manual Student ID fallback below.');
      stopCamera();
    }
  };

  const handleDemoQuickScan = () => {
    const targetId = selectedDemoStudentId || members[0]?.studentId;
    const student = members.find((m) => m.studentId === targetId);
    if (!student) {
      showToast('No approved student available to simulate scan.', 'warning');
      return;
    }
    const payload = portalService.getStudentQRPayload(student);
    handleProcessScan(payload, 'Simulated Optical QR Scan');
  };

  const handleManualSubmit = (e) => {
    e.preventDefault();
    if (!inputCode.trim()) {
      showToast('Please enter a Student ID or scanned QR payload.', 'warning');
      return;
    }
    handleProcessScan(inputCode.trim(), 'Manual Entry Fallback');
  };

  return (
    <div className="max-w-lg w-full mx-auto space-y-4">
      <div className="bg-white rounded-3xl border border-slate-200 p-5 shadow-lg space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
          <div className="flex items-center gap-2">
            <Camera className="w-4 h-4 text-blue-600" />
            <h3 className="text-sm font-bold text-slate-900 font-display uppercase tracking-wider">
              Officer Student QR Scanner
            </h3>
          </div>
          <span
            className={`text-[10px] font-mono px-2 py-0.5 rounded-full border font-semibold ${
              isSelectedExpired
                ? 'bg-rose-50 text-rose-700 border-rose-200'
                : 'bg-emerald-50 text-emerald-700 border-emerald-200'
            }`}
          >
            {isSelectedExpired ? 'Event Expired / Closed' : 'Event Active'}
          </span>
        </div>

        {/* Active Event Selector */}
        <div>
          <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-700 font-display mb-1">
            Target Event Session *
          </label>
          <select
            value={selectedEventId}
            onChange={(e) => {
              setSelectedEventId(e.target.value);
              setErrorMsg('');
            }}
            className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-300 text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
          >
            {activeEvents.map((evt) => {
              const expired = portalService.isEventExpired(evt);
              return (
                <option key={evt.id} value={evt.id}>
                  {evt.title} ({evt.date}) — {expired ? 'EXPIRED/CLOSED' : 'ACTIVE'}
                </option>
              );
            })}
          </select>
        </div>

        {/* Camera Viewfinder */}
        <div className="relative aspect-video w-full rounded-2xl bg-slate-900 border-2 border-dashed border-blue-400 flex flex-col items-center justify-center overflow-hidden">
          {cameraActive ? (
            <video ref={videoRef} muted playsInline className="w-full h-full object-cover" />
          ) : (
            <div className="text-center p-4">
              <div className="p-3 rounded-full bg-white/10 text-blue-300 inline-flex mb-2">
                <ScanLine className="w-7 h-7" />
              </div>
              <p className="text-xs text-white font-display font-bold">
                Camera QR Viewfinder Ready
              </p>
              <span className="text-[10px] text-slate-300 font-mono">
                Scan a student&apos;s unique QR pass or use fallback below
              </span>
            </div>
          )}
        </div>

        {cameraNote && (
          <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-[11px]">
            {cameraNote}
          </div>
        )}

        {/* Camera Controls */}
        <div className="flex gap-2">
          {!cameraActive ? (
            <button
              type="button"
              onClick={startCamera}
              className="flex-1 py-2.5 px-4 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 text-white font-semibold font-display tracking-wider uppercase text-xs shadow-md shadow-blue-500/20 flex items-center justify-center gap-2 cursor-pointer"
            >
              <Camera className="w-4 h-4" />
              <span>Start Camera Scan</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={stopCamera}
              className="flex-1 py-2.5 px-4 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-semibold font-display tracking-wider uppercase text-xs flex items-center justify-center gap-2 cursor-pointer"
            >
              <CameraOff className="w-4 h-4" />
              <span>Stop Camera</span>
            </button>
          )}
        </div>

        {/* Demo Quick-Scan Student QR */}
        <div className="pt-3 border-t border-slate-100 space-y-2">
          <label className="block text-[10px] font-mono text-slate-500 uppercase font-semibold">
            Demo Simulation — Scan Student QR Pass:
          </label>
          <div className="flex gap-2">
            <select
              value={selectedDemoStudentId || members[0]?.studentId || ''}
              onChange={(e) => setSelectedDemoStudentId(e.target.value)}
              className="flex-1 px-3 py-1.5 rounded-xl bg-slate-50 border border-slate-300 text-xs text-slate-800"
            >
              {members.map((m) => (
                <option key={m.id} value={m.studentId}>
                  {m.name} [{m.ign}] — {m.studentId}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={handleDemoQuickScan}
              className="px-3 py-1.5 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 text-xs font-semibold font-display uppercase tracking-wider inline-flex items-center gap-1 cursor-pointer shrink-0"
            >
              <UserCheck className="w-3.5 h-3.5" />
              <span>Scan Student</span>
            </button>
          </div>
        </div>

        {/* Manual Fallback */}
        <form onSubmit={handleManualSubmit} className="pt-2 border-t border-slate-100">
          <label className="block text-[10px] font-mono text-slate-500 uppercase mb-1 font-semibold">
            Manual Fallback (Student ID or QR Payload):
          </label>
          <div className="flex gap-2">
            <input
              type="text"
              value={inputCode}
              onChange={(e) => setInputCode(e.target.value)}
              placeholder="e.g. 2024-02341 or pasted QR JSON"
              className="flex-1 px-3 py-1.5 rounded-xl bg-slate-50 border border-slate-300 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
            />
            <button
              type="submit"
              className="px-3.5 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold font-display uppercase tracking-wider cursor-pointer border border-slate-200"
            >
              Check In
            </button>
          </div>
        </form>

        {errorMsg && (
          <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}
      </div>

      {lastCheckIn && (
        <div className="bg-emerald-50 rounded-2xl border border-emerald-200 p-4 text-emerald-900 shadow-xs">
          <div className="flex items-center gap-2.5 mb-2 pb-2 border-b border-emerald-200">
            <CheckCircle2 className="w-5 h-5 text-emerald-600" />
            <div>
              <span className="text-xs font-bold font-display uppercase tracking-wider text-emerald-900">
                Attendance Recorded Successfully
              </span>
              <p className="text-[10px] text-emerald-700 font-mono">
                Verified at {lastCheckIn.record.scanTimestamp}
              </p>
            </div>
          </div>
          <div className="text-xs space-y-1">
            <div className="font-bold text-slate-900 font-display">{lastCheckIn.event.title}</div>
            <div className="text-[11px] text-slate-700">
              Member: {lastCheckIn.record.studentName} ({lastCheckIn.record.studentId})
            </div>
            <div className="text-[10px] text-emerald-700 font-mono">
              Method: {lastCheckIn.record.scanMethod} • Recorded by {lastCheckIn.record.recordedBy}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default QRScannerView;
