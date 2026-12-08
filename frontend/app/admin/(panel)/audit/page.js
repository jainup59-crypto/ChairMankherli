'use client';

import { useEffect, useState } from 'react';
import ChairmanOnly from '@/components/ChairmanOnly';
import { api } from '@/lib/api';
import { fmtDate } from '@/lib/constants';
import { ShieldCheck } from 'lucide-react';
import { useLang } from '@/lib/i18n';

// action: [Hindi, English, rang]
const LABEL = {
  login: ['लॉगिन', 'Login', 'bg-green-100 text-green-800'],
  login_failed: ['गलत पासवर्ड', 'Wrong password', 'bg-red-100 text-red-700'],
  password_changed: ['पासवर्ड बदला', 'Password changed', 'bg-amber-100 text-amber-800'],
  password_reset: ['पासवर्ड रीसेट', 'Password reset', 'bg-amber-100 text-amber-800'],
  password_reset_requested: ['OTP माँगा', 'OTP requested', 'bg-amber-100 text-amber-800'],
  password_reset_otp: ['OTP से पासवर्ड बदला', 'Password reset by OTP', 'bg-amber-100 text-amber-800'],
  password_reset_cli: ['सर्वर से पासवर्ड रीसेट', 'Password reset on server', 'bg-amber-100 text-amber-800'],
  email_changed: ['ईमेल बदला', 'Email changed', 'bg-amber-100 text-amber-800'],
  complaint_status: ['स्थिति बदली', 'Status changed', 'bg-blue-100 text-blue-800'],
  complaint_transfer: ['विभाग बदला', 'Department changed', 'bg-blue-100 text-blue-800'],
  complaint_priority: ['प्राथमिकता', 'Priority', 'bg-blue-100 text-blue-800'],
  complaint_deleted: ['शिकायत हटाई', 'Complaint deleted', 'bg-red-100 text-red-700'],
  subadmin_created: ['अधिकारी बनाया', 'Officer created', 'bg-purple-100 text-purple-700'],
  subadmin_deleted: ['अधिकारी हटाया', 'Officer deleted', 'bg-red-100 text-red-700'],
  user_updated: ['अधिकारी बदला', 'Officer updated', 'bg-purple-100 text-purple-700'],
  department_created: ['विभाग जोड़ा', 'Department added', 'bg-slate-100 text-slate-700'],
  department_updated: ['विभाग बदला', 'Department updated', 'bg-slate-100 text-slate-700'],
  ward_created: ['वार्ड जोड़ा', 'Ward added', 'bg-slate-100 text-slate-700'],
  ward_updated: ['वार्ड बदला', 'Ward updated', 'bg-slate-100 text-slate-700'],
  qr_created: ['QR बनाए', 'QR created', 'bg-slate-100 text-slate-700'],
  qr_deleted: ['QR हटाया', 'QR deleted', 'bg-red-100 text-red-700'],
  department_deleted: ['विभाग हटाया', 'Department deleted', 'bg-red-100 text-red-700'],
  ward_deleted: ['वार्ड हटाया', 'Ward deleted', 'bg-red-100 text-red-700'],
  qr_updated: ['QR बदला', 'QR updated', 'bg-slate-100 text-slate-700'],
  settings_updated: ['सेटिंग', 'Settings', 'bg-slate-100 text-slate-700'],
  chairman_photo_updated: ['फोटो', 'Photo', 'bg-slate-100 text-slate-700'],
  export_csv: ['रिपोर्ट डाउनलोड', 'Report download', 'bg-green-100 text-green-800'],
};

function Audit() {
  const { t } = useLang();
  const [page, setPage] = useState(1);
  const [rows, setRows] = useState(null);
  const [err, setErr] = useState('');
  useEffect(() => { api(`/admin/audit-logs?page=${page}`).then((r) => setRows(r.data)).catch((e) => setErr(e.message)); }, [page]);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-extrabold"><ShieldCheck className="h-7 w-7 text-saffron-600" /> {t('गतिविधि लॉग', 'Activity Log')}</h1>
        <p className="text-slate-500">{t('किस अधिकारी ने कब क्या किया — पारदर्शिता व सुरक्षा के लिए', 'Which officer did what and when — for transparency and security')}</p>
      </div>
      {err ? <p className="rounded-xl bg-red-50 p-3 text-red-700">{err}</p> : null}
      <div className="card overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 text-left text-xs text-slate-500"><tr><th className="p-3">{t('समय', 'Time')}</th><th className="p-3">{t('अधिकारी', 'Officer')}</th><th className="p-3">{t('कार्य', 'Action')}</th><th className="p-3">{t('विवरण', 'Details')}</th><th className="p-3">IP</th></tr></thead>
          <tbody>
            {(rows || []).map((r) => (
              <tr key={r.id} className="border-t">
                <td className="p-3 whitespace-nowrap text-xs">{fmtDate(r.created_at)}</td>
                <td className="p-3">{r.admin_name || '—'} <span className="text-xs text-slate-400">{r.username}</span></td>
                <td className="p-3 whitespace-nowrap"><span className={`badge ${LABEL[r.action]?.[2] || 'bg-slate-100 text-slate-700'}`}>{LABEL[r.action] ? t(LABEL[r.action][0], LABEL[r.action][1]) : r.action}</span></td>
                <td className="max-w-md truncate p-3 font-mono text-xs text-slate-500" title={r.details}>{r.details}</td>
                <td className="p-3 text-xs text-slate-400">{r.ip}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="flex justify-between">
        <button disabled={page <= 1} onClick={() => setPage(page - 1)} className="btn-ghost btn-sm border bg-white">{t('← नए', '← Newer')}</button>
        <button disabled={(rows || []).length < 50} onClick={() => setPage(page + 1)} className="btn-ghost btn-sm border bg-white">{t('पुराने →', 'Older →')}</button>
      </div>
    </div>
  );
}

export default function Page() {
  return <ChairmanOnly><Audit /></ChairmanOnly>;
}
