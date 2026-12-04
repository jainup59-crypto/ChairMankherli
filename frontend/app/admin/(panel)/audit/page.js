'use client';

import { useEffect, useState } from 'react';
import ChairmanOnly from '@/components/ChairmanOnly';
import { api } from '@/lib/api';
import { fmtDate } from '@/lib/constants';
import { ShieldCheck } from 'lucide-react';

const LABEL = {
  login: ['लॉगिन', 'bg-green-100 text-green-800'], login_failed: ['गलत पासवर्ड', 'bg-red-100 text-red-700'],
  password_changed: ['पासवर्ड बदला', 'bg-amber-100 text-amber-800'], password_reset: ['पासवर्ड रीसेट', 'bg-amber-100 text-amber-800'],
  complaint_status: ['स्थिति बदली', 'bg-blue-100 text-blue-800'], complaint_transfer: ['विभाग बदला', 'bg-blue-100 text-blue-800'],
  complaint_priority: ['प्राथमिकता', 'bg-blue-100 text-blue-800'], complaint_deleted: ['शिकायत हटाई', 'bg-red-100 text-red-700'],
  subadmin_created: ['अधिकारी बनाया', 'bg-purple-100 text-purple-700'], subadmin_deleted: ['अधिकारी हटाया', 'bg-red-100 text-red-700'],
  user_updated: ['अधिकारी बदला', 'bg-purple-100 text-purple-700'], department_created: ['विभाग जोड़ा', 'bg-slate-100 text-slate-700'],
  department_updated: ['विभाग बदला', 'bg-slate-100 text-slate-700'], ward_created: ['वार्ड जोड़ा', 'bg-slate-100 text-slate-700'],
  ward_updated: ['वार्ड बदला', 'bg-slate-100 text-slate-700'], settings_updated: ['सेटिंग', 'bg-slate-100 text-slate-700'],
  chairman_photo_updated: ['फोटो', 'bg-slate-100 text-slate-700'], export_csv: ['रिपोर्ट डाउनलोड', 'bg-green-100 text-green-800'],
};

function Audit() {
  const [page, setPage] = useState(1);
  const [rows, setRows] = useState(null);
  const [err, setErr] = useState('');
  useEffect(() => { api(`/admin/audit-logs?page=${page}`).then((r) => setRows(r.data)).catch((e) => setErr(e.message)); }, [page]);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-extrabold"><ShieldCheck className="h-7 w-7 text-saffron-600" /> गतिविधि लॉग</h1>
        <p className="text-slate-500">किस अधिकारी ने कब क्या किया — पारदर्शिता व सुरक्षा के लिए</p>
      </div>
      {err ? <p className="rounded-xl bg-red-50 p-3 text-red-700">{err}</p> : null}
      <div className="card overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 text-left text-xs text-slate-500"><tr><th className="p-3">समय</th><th className="p-3">अधिकारी</th><th className="p-3">कार्य</th><th className="p-3">विवरण</th><th className="p-3">IP</th></tr></thead>
          <tbody>
            {(rows || []).map((r) => (
              <tr key={r.id} className="border-t">
                <td className="p-3 whitespace-nowrap text-xs">{fmtDate(r.created_at)}</td>
                <td className="p-3">{r.admin_name || '—'} <span className="text-xs text-slate-400">{r.username}</span></td>
                <td className="p-3 whitespace-nowrap"><span className={`badge ${LABEL[r.action]?.[1] || 'bg-slate-100 text-slate-700'}`}>{LABEL[r.action]?.[0] || r.action}</span></td>
                <td className="max-w-md truncate p-3 font-mono text-xs text-slate-500" title={r.details}>{r.details}</td>
                <td className="p-3 text-xs text-slate-400">{r.ip}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="flex justify-between">
        <button disabled={page <= 1} onClick={() => setPage(page - 1)} className="btn-ghost btn-sm border bg-white">← नए</button>
        <button disabled={(rows || []).length < 50} onClick={() => setPage(page + 1)} className="btn-ghost btn-sm border bg-white">पुराने →</button>
      </div>
    </div>
  );
}

export default function Page() {
  return <ChairmanOnly><Audit /></ChairmanOnly>;
}
