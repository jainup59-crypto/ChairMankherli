'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useAdmin } from '@/components/AdminContext';
import { PriorityBadge, StatusBadge } from '@/components/StatusBadge';
import { api } from '@/lib/api';
import { fmtDate } from '@/lib/constants';
import { DeptIcon } from '@/components/Icons';
import { deptName, useLang, wardName } from '@/lib/i18n';
import { AlarmClock, ArrowRight, CircleAlert, ClipboardList, Siren } from 'lucide-react';

function Stat({ label, value, tone, href }) {
  const body = (
    <div className={`card h-full p-4 transition ${href ? 'hover:-translate-y-0.5 hover:shadow-md' : ''}`}>
      <div className="text-xs font-semibold text-slate-500">{label}</div>
      <div className={`mt-1 text-3xl font-extrabold ${tone}`}>{value ?? 0}</div>
    </div>
  );
  return href ? <Link href={href}>{body}</Link> : body;
}

export default function Dashboard() {
  const { admin } = useAdmin();
  const { t, lang } = useLang();
  const [d, setD] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api('/admin/stats').then(setD).catch((e) => setError(e.message));
  }, []);

  if (error) return <p className="flex items-center gap-2 rounded-xl bg-red-50 p-4 text-red-700"><CircleAlert className="h-5 w-5" /> {error}</p>;
  if (!d) return <p className="text-slate-500">{t('लोड हो रहा है...', 'Loading...')}</p>;

  const s = d.summary;
  // pichle 30 din ke saare slot (jis din 0 shikayat ho wo bhi)
  const byDay = Object.fromEntries(d.trend.map((x) => [x.day, x]));
  const days = Array.from({ length: 30 }, (_, i) => {
    const dt = new Date(Date.now() - (29 - i) * 86400000);
    const key = dt.toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
    return byDay[key] || { day: key, total: 0, done: 0 };
  });
  const maxTrend = Math.max(1, ...days.map((x) => x.total));
  const resolvedPct = s.total ? Math.round(((s.resolved + s.closed) / s.total) * 100) : 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold">{t('नमस्ते', 'Hello')}, {admin.name}</h1>
          <p className="text-slate-500">
            {admin.role === 'chairman'
              ? t('सभी विभागों की शिकायतों का सारांश', 'Summary of complaints across all departments')
              : `${deptName(admin.department, lang)} — ${t('आपके विभाग का सारांश', 'your department summary')}`}
          </p>
        </div>
        <Link href="/admin/complaints?status=open" className="btn-primary"><ClipboardList className="h-5 w-5" /> {t('खुली शिकायतें देखें', 'View open complaints')}</Link>
      </div>

      {s.overdue > 0 ? (
        <Link href="/admin/complaints?status=overdue" className="flex items-center gap-2 rounded-2xl border border-red-200 bg-red-50 p-4 font-semibold text-red-800 hover:bg-red-100">
          <AlarmClock className="h-5 w-5 shrink-0" /> {t(`${s.overdue} शिकायतें समय-सीमा पार कर चुकी हैं — तुरंत कार्यवाही करें`, `${s.overdue} complaints are past their due date — act now`)} <ArrowRight className="ml-auto h-5 w-5 shrink-0" />
        </Link>
      ) : null}

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4 xl:grid-cols-8">
        <Stat label={t('कुल शिकायतें', 'Total complaints')} value={s.total} tone="text-slate-900" href="/admin/complaints" />
        <Stat label={t('आज', 'Today')} value={s.today} tone="text-saffron-700" />
        <Stat label={t('लंबित', 'Pending')} value={s.pending} tone="text-amber-600" href="/admin/complaints?status=pending" />
        <Stat label={t('प्रगति पर', 'In progress')} value={s.in_progress} tone="text-blue-700" href="/admin/complaints?status=in_progress" />
        <Stat label={t('समाधान', 'Resolved')} value={(s.resolved || 0) + (s.closed || 0)} tone="text-bharat-green" href="/admin/complaints?status=resolved" />
        <Stat label={t('समय-सीमा पार', 'Overdue')} value={s.overdue} tone="text-red-600" href="/admin/complaints?status=overdue" />
        <Stat label={t('औसत समाधान (दिन)', 'Avg. resolution (days)')} value={s.avg_days ?? '—'} tone="text-slate-800" />
        <Stat label={t('नागरिक रेटिंग', 'Citizen rating')} value={s.avg_rating ? `${s.avg_rating}★` : '—'} tone="text-amber-500" />
      </div>

      <div className="grid gap-6 xl:grid-cols-3">
        {/* Trend */}
        <div className="card p-5 xl:col-span-2">
          <div className="flex items-center justify-between">
            <h2 className="font-bold">{t('पिछले 30 दिन', 'Last 30 days')}</h2>
            <div className="flex gap-3 text-xs">
              <span className="flex items-center gap-1"><i className="h-2.5 w-2.5 rounded-sm bg-saffron-500" />{t('प्राप्त', 'Received')}</span>
              <span className="flex items-center gap-1"><i className="h-2.5 w-2.5 rounded-sm bg-bharat-green" />{t('समाधान', 'Resolved')}</span>
            </div>
          </div>
          <div className="mt-4 flex h-44 items-end gap-1 border-b border-slate-200">
            {days.map((x) => (
              <div key={x.day} className="flex h-full flex-1 items-end justify-center gap-px hover:bg-orange-50" title={`${x.day}: ${x.total} ${t('प्राप्त', 'received')}, ${x.done} ${t('समाधान', 'resolved')}`}>
                <div className="w-1/2 rounded-t bg-saffron-500" style={{ height: `${(x.total / maxTrend) * 100}%` }} />
                <div className="w-1/2 rounded-t bg-bharat-green" style={{ height: `${(x.done / maxTrend) * 100}%` }} />
              </div>
            ))}
          </div>
          <div className="mt-1 flex justify-between text-xs text-slate-400">
            <span>{days[0].day.slice(5)}</span><span>{t('आज', 'Today')}</span>
          </div>
        </div>

        {/* Resolution ring */}
        <div className="card flex flex-col items-center justify-center p-5">
          <h2 className="self-start font-bold">{t('समाधान दर', 'Resolution rate')}</h2>
          <div className="relative my-4 h-36 w-36 rounded-full" style={{ background: `conic-gradient(#138808 ${resolvedPct * 3.6}deg, #ffedd5 0deg)` }}>
            <div className="absolute inset-4 flex items-center justify-center rounded-full bg-white text-3xl font-extrabold">{resolvedPct}%</div>
          </div>
          <p className="text-sm text-slate-500">{(s.resolved || 0) + (s.closed || 0)} / {s.total} {t('शिकायतें हल', 'complaints resolved')}</p>
          {s.urgent_open ? <p className="mt-2 badge bg-red-600 text-white"><Siren className="h-3.5 w-3.5" /> {s.urgent_open} {t('अति आवश्यक खुली', 'urgent open')}</p> : null}
        </div>
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
        {/* Department performance */}
        <div className="card overflow-hidden">
          <h2 className="border-b p-4 font-bold">{t('विभागवार प्रदर्शन', 'Department performance')}</h2>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 text-left text-xs text-slate-500">
                <tr><th className="p-3">{t('विभाग', 'Department')}</th><th className="p-3 text-right">{t('कुल', 'Total')}</th><th className="p-3 text-right">{t('खुली', 'Open')}</th><th className="p-3 text-right">{t('पार', 'Overdue')}</th><th className="p-3">{t('प्रगति', 'Progress')}</th><th className="p-3 text-right">★</th></tr>
              </thead>
              <tbody>
                {d.byDept.map((r) => {
                  const pct = r.total ? Math.round((r.done / r.total) * 100) : 0;
                  return (
                    <tr key={r.id} className="border-t">
                      <td className="p-3 font-semibold">
                        <Link className="inline-flex items-center gap-2 hover:text-saffron-700" href={`/admin/complaints?department_id=${r.id}`}><DeptIcon icon={r.icon} className="h-4 w-4 text-saffron-600" /> {deptName(r, lang)}</Link>
                      </td>
                      <td className="p-3 text-right">{r.total}</td>
                      <td className="p-3 text-right font-bold text-amber-600">{r.open}</td>
                      <td className={`p-3 text-right font-bold ${r.overdue ? 'text-red-600' : 'text-slate-400'}`}>{r.overdue}</td>
                      <td className="p-3">
                        <div className="h-2 w-24 rounded-full bg-orange-100"><div className="h-2 rounded-full bg-bharat-green" style={{ width: `${pct}%` }} /></div>
                      </td>
                      <td className="p-3 text-right">{r.avg_rating ?? '—'}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        <div className="space-y-6">
          {/* Recent */}
          <div className="card">
            <h2 className="border-b p-4 font-bold">{t('ताज़ा शिकायतें', 'Recent complaints')}</h2>
            <ul className="divide-y">
              {d.recent.length === 0 ? <li className="p-4 text-slate-400">{t('कोई शिकायत नहीं', 'No complaints')}</li> : null}
              {d.recent.map((r) => (
                <li key={r.id}>
                  <Link href={`/admin/complaints/${r.id}`} className="flex items-center gap-3 p-3 hover:bg-orange-50">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-orange-50 text-saffron-600"><DeptIcon icon={r.dept_icon} className="h-5 w-5" /></span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-semibold">{r.title}</span>
                      <span className="text-xs text-slate-500">{r.ticket_no} · {fmtDate(r.created_at)}</span>
                    </span>
                    {r.priority !== 'normal' ? <PriorityBadge priority={r.priority} /> : null}
                    <StatusBadge status={r.status} />
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Wards */}
          {d.byWard.length ? (
            <div className="card p-4">
              <h2 className="mb-3 font-bold">{t('सबसे ज़्यादा शिकायत वाले वार्ड', 'Wards with most complaints')}</h2>
              <div className="space-y-2">
                {d.byWard.map((w) => (
                  <Link key={w.id} href={`/admin/complaints?ward_id=${w.id}`} className="flex items-center gap-3 text-sm hover:text-saffron-700">
                    <span className="w-32 truncate font-semibold">{wardName(w.name, lang)}</span>
                    <span className="h-2.5 flex-1 rounded-full bg-orange-100">
                      <span className="block h-2.5 rounded-full bg-saffron-500" style={{ width: `${(w.total / d.byWard[0].total) * 100}%` }} />
                    </span>
                    <span className="w-16 text-right">{w.total} <span className="text-amber-600">({w.open})</span></span>
                  </Link>
                ))}
              </div>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
