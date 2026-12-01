import React, { useRef } from 'react';
import { QRCodeCanvas } from 'qrcode.react';
import { portalService } from '../../services/portalService';
import { useNotification } from '../../context/NotificationContext';
import { Download, Copy, QrCode, Hash } from 'lucide-react';

const StudentQRPass = ({ user }) => {
  const { showToast } = useNotification();
  const qrWrapRef = useRef(null);

  if (!user) return null;

  const qrPayload = portalService.getStudentQRPayload(user);

  const handleCopyId = () => {
    navigator.clipboard?.writeText(user.studentId);
    showToast(`Copied Student ID ${user.studentId}`, 'info');
  };

  const handleDownloadQR = () => {
    const canvas = qrWrapRef.current?.querySelector('canvas');
    if (!canvas) return;
    const link = document.createElement('a');
    link.download = `sea_member_qr_${user.studentId}.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
    showToast('Personal Attendance QR downloaded!', 'success');
  };

  return (
    <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-xs max-w-md mx-auto text-center space-y-4">
      <div className="flex items-center justify-center gap-2 text-xs font-mono uppercase tracking-wider text-blue-700 font-bold">
        <QrCode className="w-4 h-4" />
        <span>Unique Student Attendance QR</span>
      </div>

      <div
        ref={qrWrapRef}
        className="inline-block p-4 rounded-3xl bg-[#ffffff] border-4 border-blue-600 shadow-lg"
      >
        <QRCodeCanvas
          value={qrPayload}
          size={400}
          marginSize={2}
          level="H"
          style={{ width: 200, height: 200 }}
        />
      </div>

      <div>
        <h3 className="text-lg font-extrabold text-slate-900 font-display">
          {user.name}
        </h3>
        <p className="text-xs text-blue-600 font-mono font-semibold">
          IGN: {user.ign} • {user.program}
        </p>
      </div>

      <div className="flex items-center justify-center gap-2 px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs font-mono text-slate-700">
        <Hash className="w-3.5 h-3.5 text-slate-400" />
        <span>Member ID: <strong>{user.studentId}</strong></span>
        <button
          type="button"
          onClick={handleCopyId}
          className="ml-1 p-1 rounded hover:bg-slate-200 text-slate-500 cursor-pointer"
          title="Copy Student ID"
        >
          <Copy className="w-3.5 h-3.5" />
        </button>
      </div>

      <button
        type="button"
        onClick={handleDownloadQR}
        className="w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 text-white text-xs font-semibold uppercase tracking-wider font-display shadow-md shadow-blue-500/20 flex items-center justify-center gap-2 cursor-pointer"
      >
        <Download className="w-4 h-4" />
        <span>Download My QR Code</span>
      </button>

      <p className="text-[11px] text-slate-500">
        Present this QR code to an officer during active scrimmages, assemblies, or booth events to check in.
      </p>
    </div>
  );
};

export default StudentQRPass;
