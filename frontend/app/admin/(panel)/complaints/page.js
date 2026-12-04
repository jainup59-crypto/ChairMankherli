'use client';

import { Suspense, useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { isChairman, useAdmin } from '@/components/AdminContext';
import { PriorityBadge, StatusBadge } from '@/components/StatusBadge';
import { api, auth } from '@/lib/api';
import { fmtDate } from '@/lib/constants';
import { DeptIcon } from '@/components/Icons';
import { AlarmClock, Camera, CircleAlert, ClipboardList, Download, Printer, Search, Undo2, X } from 'lucide-react';

const FILTER_KEYS = ['status', 'department_id', 'ward_id', 'qr_id', 'priority', 'q', 'from', 'to', 'sort', 'page'];

function List() {
  const { admin } = useAdmin();
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [data, setData] = useState(null);
  const [depts, setDepts] = useState([]);
  const [wards, setWards] = useState([]);
  const [error, setError] = useState('');
  const [q, setQ] = useState(params.get('q') || '');

  const filters = Object.fromEntries(FILTER_KEYS.map((k) => [k, params.get(k) || '']));
  const qs = new URLSearchParams(Object.entries(filters).filter(([, v]) => v)).toString();

  const setFilter = useCallback((patch) => {
    const next = new URLSearchParams(params.toString());
    Object.entries(patch).forEach(([k, v]) => (v ? next.set(k, v) : next.delete(k)));
    if (!('page' in patch)) next.delete('page');
    router.push(`${pathname}?${next}`);
  }, [params, pathname, router]);

  useEffect(() => {
    setData(null);
    api(`/admin/complaints?${qs}`).then(setData).catch((e) => setError(e.message));
  }, [qs]);

  useEffect(() => {
    api('/admin/wards').then((r) => setWards(r.data)).catch(() => {});
    if (isChairman(admin)) api('/admin/departments').then((r) => setDepts(r.data)).catch(() => {});
  }, [admin]);

  async function exportCsv() {
    try {
      const res = await fetch(`/api/admin/complaints/export.csv?${qs}`, { headers: { Authorization: `Bearer ${auth.getToken()}` } });
      if (!res.ok) throw new Error('Export नहीं हो पाया');
      const url = URL.createObjectURL(await res.blob());
      const a = Object.assign(document.createElement('a'), { href: url, download: `shikayat-report-${new Date().toISOString().slice(0, 10)}.csv` });
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (e) {
      alert(e.message);
    }
  }

  const TABS = [
    ['', 'सभी'], ['open', 'खुली'], ['pending', 'लंबित'], ['in_progress', 'प्रगति पर'],
    ['overdue', 'समय पार'], ['resolved', 'समाधान'], ['closed', 'बंद'], ['rejected', 'अस्वीकृत'],
  ];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="flex items-center gap-2 text-2xl font-extrabold"><ClipboardList className="h-7 w-7 text-saffron-600" /> शिकायतें {data ? <span className="text-base font-semibold text-slate-500">({data.total})</span> : null}</h1>
        <div className="flex gap-2">
          <button onClick={() => window.print()} className="btn-ghost btn-sm border bg-white"><Printer className="h-4 w-4" /> प्रिंट</button>
          <button onClick={exportCsv} className="btn-green btn-sm"><Download className="h-4 w-4" /> Excel (CSV)</button>
        </div>
      </div>

      <div className="no-print flex gap-1 overflow-x-auto rounded-xl bg-white p-1 shadow-sm">
        {TABS.map(([v, l]) => (
          <button key={v} onClick={() => setFilter({ status: v })}
            className={`whitespace-nowrap rounded-lg px-3 py-1.5 text-sm font-semibold ${filters.status === v ? 'bg-saffron-600 text-white' : 'text-slate-600 hover:bg-orange-50'}`}>{l}</button>
        ))}
      </div>

      <div className="no-print card grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-6">
        <form className="flex gap-2 lg:col-span-2" onSubmit={(e) => { e.preventDefault(); setFilter({ q }); }}>
          <input className="input" placeholder="टिकट / नाम / मोबाइल / पता खोजें" value={q} onChange={(e) => setQ(e.target.value)} />
          <button className="btn-primary btn-sm" aria-label="खोजें"><Search className="h-4 w-4" /></button>
        </form>
        {isChairman(admin) ? (
          <select className="input" value={filters.department_id} onChange={(e) => setFilter({ department_id: e.target.value })}>
            <option value="">सभी विभाग</option>
            {depts.map((d) => <option key={d.id} value={d.id}>{d.name_hi}</option>)}
          </select>
        ) : null}
        <select className="input" value={filters.ward_id} onChange={(e) => setFilter({ ward_id: e.target.value })}>
          <option value="">सभी वार्ड</option>
          {wards.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}
        </select>
        <select className="input" value={filters.priority} onChange={(e) => setFilter({ priority: e.target.value })}>
          <option value="">हर प्राथमिकता</option>
          <option value="urgent">अति आवश्यक</option><option value="high">ज़रूरी</option>
          <option value="normal">सामान्य</option><option value="low">कम</option>
        </select>
        <select className="input" value={filters.sort} onChange={(e) => setFilter({ sort: e.target.value })}>
          <option value="">नई पहले</option><option value="oldest">पुरानी पहले</option><option value="priority">प्राथमिकता अनुसार</option>
        </select>
        <div className="flex items-center gap-2 lg:col-span-2">
          <input type="date" className="input" value={filters.from} onChange={(e) => setFilter({ from: e.target.value })} aria-label="से" />
          <span className="text-slate-400">से</span>
          <input type="date" className="input" value={filters.to} onChange={(e) => setFilter({ to: e.target.value })} aria-label="तक" />
        </div>
        {qs && qs !== 'page=' ? <button onClick={() => { setQ(''); router.push(pathname); }} className="btn-ghost btn-sm"><X className="h-4 w-4" /> फ़िल्टर हटाएँ</button> : null}
      </div>

      {error ? <p className="flex items-center gap-2 rounded-xl bg-red-50 p-3 text-red-700"><CircleAlert className="h-5 w-5" /> {error}</p> : null}

      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-left text-xs uppercase text-slate-500">
              <tr>
                <th className="p-3">टिकट / तारीख</th><th className="p-3">समस्या</th><th className="p-3">विभाग</th>
                <th className="p-3">नागरिक / स्थान</th><th className="p-3">स्थिति</th><th className="p-3">लक्ष्य तिथि</th>
              </tr>
            </thead>
            <tbody>
              {!data ? <tr><td colSpan={6} className="p-8 text-center text-slate-400">लोड हो रहा है...</td></tr> : null}
              {data && data.data.length === 0 ? <tr><td colSpan={6} className="p-8 text-center text-slate-400">कोई शिकायत नहीं मिली</td></tr> : null}
              {data?.data.map((c) => (
                <tr key={c.id} onClick={() => router.push(`/admin/complaints/${c.id}`)}
                  className={`cursor-pointer border-t hover:bg-orange-50 ${c.is_overdue ? 'bg-red-50/60' : ''}`}>
                  <td className="p-3 align-top">
                    <Link href={`/admin/complaints/${c.id}`} className="font-bold text-saffron-700" onClick={(e) => e.stopPropagation()}>{c.ticket_no}</Link>
                    <div className="text-xs text-slate-500">{fmtDate(c.created_at)}</div>
                  </td>
                  <td className="max-w-xs p-3 align-top">
                    <div className="line-clamp-2 font-semibold">{c.photo ? <Camera className="mr-1 inline h-4 w-4 align-[-2px] text-slate-400" aria-label="फोटो है" /> : null}{c.title}</div>
                    <div className="mt-1 flex gap-1">
                      {c.priority !== 'normal' ? <PriorityBadge priority={c.priority} /> : null}
                      {c.reopen_count ? <span className="badge bg-purple-100 text-purple-700"><Undo2 className="h-3 w-3" /> दोबारा खुली</span> : null}
                    </div>
                  </td>
                  <td className="p-3 align-top whitespace-nowrap"><span className="inline-flex items-center gap-1.5"><DeptIcon icon={c.dept_icon} className="h-4 w-4 text-saffron-600" /> {c.dept_hi}</span></td>
                  <td className="p-3 align-top">
                    <div className="font-semibold">{c.citizen_name}</div>
                    <div className="text-xs text-slate-500">{c.citizen_mobile} · {c.ward_name || '—'}</div>
                  </td>
                  <td className="p-3 align-top"><StatusBadge status={c.status} />{c.rating ? <div className="mt-1 text-xs text-amber-500">{'★'.repeat(c.rating)}</div> : null}</td>
                  <td className={`p-3 align-top whitespace-nowrap text-xs ${c.is_overdue ? 'font-bold text-red-600' : 'text-slate-500'}`}>
                    {c.is_overdue ? <AlarmClock className="mr-1 inline h-3.5 w-3.5 align-[-2px]" /> : null}{fmtDate(c.due_at, false)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {data && data.pages > 1 ? (
          <div className="no-print flex items-center justify-between border-t p-3 text-sm">
            <button disabled={data.page <= 1} onClick={() => setFilter({ page: String(data.page - 1) })} className="btn-ghost btn-sm border">← पिछला</button>
            <span>पेज {data.page} / {data.pages}</span>
            <button disabled={data.page >= data.pages} onClick={() => setFilter({ page: String(data.page + 1) })} className="btn-ghost btn-sm border">अगला →</button>
          </div>
        ) : null}
      </div>
    </div>
  );
}

export default function ComplaintsPage() {
  return (
    <Suspense fallback={<p>लोड हो रहा है...</p>}>
      <List />
    </Suspense>
  );
}
