'use client';

import { Suspense, useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import PublicShell, { useMeta } from '@/components/PublicShell';
import { StatusBadge, Timeline } from '@/components/StatusBadge';
import { api } from '@/lib/api';
import { fmtDate, uploadUrl } from '@/lib/constants';
import { DeptIcon } from '@/components/Icons';
import { deptName, useLang, wardName } from '@/lib/i18n';
import {
  CalendarDays, Star, CircleAlert, CircleCheckBig, CircleX, Hourglass, MapPin, Search, Smartphone, ThumbsDown, ThumbsUp,
} from 'lucide-react';

function Stars({ value, onChange }) {
  return (
    <div className="flex gap-1">
      {[1, 2, 3, 4, 5].map((n) => (
        <button type="button" key={n} onClick={() => onChange(n)} aria-label={`${n} star`}
          className={`transition hover:scale-110 ${n <= value ? 'text-amber-400' : 'text-slate-300'}`}><Star className="h-9 w-9" fill="currentColor" strokeWidth={1} /></button>
      ))}
    </div>
  );
}

function Feedback({ ticket, mobile, onDone }) {
  const { t } = useLang();
  const [rating, setRating] = useState(0);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');

  async function send(reopen) {
    if (!rating) return setMsg(t('कृपया स्टार चुनें', 'Please select stars'));
    setBusy(true);
    try {
      const r = await api(`/public/complaints/${ticket}/feedback`, {
        method: 'POST', auth: false, body: { mobile, rating, feedback: text, reopen },
      });
      setMsg(r.message);
      onDone();
    } catch (e) {
      setMsg(e.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="card border-2 border-green-200 p-5">
      <h3 className="text-lg font-bold">{t('क्या आपकी समस्या हल हो गई?', 'Has your problem been resolved?')}</h3>
      <p className="text-sm text-slate-500">{t('अपनी रेटिंग दें — इससे विभाग के काम का मूल्यांकन होता है।', 'Give your rating — it is used to evaluate the department’s work.')}</p>
      <div className="mt-3"><Stars value={rating} onChange={setRating} /></div>
      <textarea className="input mt-3" maxLength={500} placeholder={t('आपकी राय (वैकल्पिक)', 'Your feedback (optional)')} value={text} onChange={(e) => setText(e.target.value)} />
      <div className="mt-3 flex flex-wrap gap-2">
        <button disabled={busy} onClick={() => send(false)} className="btn-green"><ThumbsUp className="h-4 w-4" /> {t('संतुष्ट — फीडबैक भेजें', 'Satisfied — send feedback')}</button>
        {rating > 0 && rating <= 2 ? (
          <button disabled={busy} onClick={() => send(true)} className="btn-danger"><ThumbsDown className="h-4 w-4" /> {t('समस्या हल नहीं हुई — दोबारा खोलें', 'Not resolved — reopen')}</button>
        ) : null}
      </div>
      {msg ? <p className="mt-2 text-sm font-semibold text-saffron-700">{msg}</p> : null}
    </div>
  );
}

function Track() {
  const params = useSearchParams();
  const { meta } = useMeta();
  const { t, lang } = useLang();
  const [ticket, setTicket] = useState(params.get('ticket') || '');
  const [mobile, setMobile] = useState('');
  const [mine, setMine] = useState([]);
  const [data, setData] = useState(null);
  const [list, setList] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const search = useCallback(async (t, m) => {
    setError('');
    setBusy(true);
    setData(null);
    setList(null);
    try {
      const q = new URLSearchParams({ mobile: m, ...(t ? { ticket: t.trim().toUpperCase() } : {}) });
      const r = await api(`/public/track?${q}`, { auth: false });
      if (r.list) setList(r.list);
      else setData(r);
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }, []);

  // mobile number URL me nahi aata (privacy) — isi phone par pichli shikayat se yaad rakha jaata hai
  useEffect(() => {
    let saved = [];
    let m = '';
    try {
      saved = JSON.parse(localStorage.getItem('js_tickets') || '[]');
      m = JSON.parse(localStorage.getItem('js_citizen') || '{}').citizen_mobile || '';
    } catch {}
    setMine(saved);
    const t = (params.get('ticket') || '').trim().toUpperCase();
    if (t) {
      setTicket(t);
      m = saved.find((x) => x.ticket_no === t)?.mobile || m;
    }
    if (m) setMobile(m);
    if (t && m) search(t, m);
  }, [params, search]);

  const c = data?.complaint;

  return (
    <PublicShell meta={meta}>
      <div className="mx-auto max-w-2xl px-4 py-8">
        <h1 className="flex items-center gap-2 text-2xl font-extrabold sm:text-3xl"><Search className="h-7 w-7 text-saffron-600" /> {t('शिकायत की स्थिति', 'Complaint Status')}</h1>
        <form className="card mt-5 grid gap-3 p-5 sm:grid-cols-[1fr_1fr_auto] sm:items-end"
          onSubmit={(e) => { e.preventDefault(); if (!/^[6-9]\d{9}$/.test(mobile)) return setError(t('सही मोबाइल नंबर लिखें', 'Enter a valid mobile number')); search(ticket, mobile); }}>
          <div>
            <label className="label" htmlFor="t">{t('टिकट नंबर', 'Ticket number')}</label>
            <input id="t" className="input uppercase" value={ticket} onChange={(e) => setTicket(e.target.value)} placeholder="JS2612-XXXXXX" />
          </div>
          <div>
            <label className="label" htmlFor="m">{t('मोबाइल नंबर', 'Mobile number')} *</label>
            <input id="m" className="input" inputMode="numeric" maxLength={10} value={mobile} onChange={(e) => setMobile(e.target.value.replace(/\D/g, ''))} />
          </div>
          <button disabled={busy} className="btn-primary"><Search className="h-4 w-4" /> {busy ? '...' : t('खोजें', 'Search')}</button>
          <p className="text-xs text-slate-500 sm:col-span-3">{t('टिकट नंबर याद नहीं? सिर्फ मोबाइल नंबर डालकर अपनी सभी शिकायतें देखें।', 'Forgot your ticket number? Enter just your mobile number to see all your complaints.')}</p>
        </form>

        {error ? <p className="mt-4 flex items-center gap-2 rounded-xl bg-red-50 p-3 font-semibold text-red-700"><CircleAlert className="h-5 w-5 shrink-0" /> {error}</p> : null}

        {!c && !list && mine.length ? (
          <div className="mt-5">
            <h2 className="mb-2 flex items-center gap-2 text-sm font-bold text-slate-600"><Smartphone className="h-4 w-4" /> {t('इस फोन से दर्ज आपकी शिकायतें', 'Complaints filed from this phone')}</h2>
            <div className="space-y-2">
              {mine.map((x) => (
                <button key={x.ticket_no} onClick={() => { setTicket(x.ticket_no); setMobile(x.mobile); search(x.ticket_no, x.mobile); }}
                  className="card flex w-full items-center justify-between gap-3 p-3 text-left hover:border-saffron-400">
                  <span className="min-w-0">
                    <span className="block truncate font-semibold">{x.title}</span>
                    <span className="text-xs text-slate-500">{x.ticket_no} · {fmtDate(x.at, false)}</span>
                  </span>
                  <span className="shrink-0 text-sm font-semibold text-saffron-700">{t('देखें →', 'View →')}</span>
                </button>
              ))}
            </div>
          </div>
        ) : null}

        {list ? (
          <div className="mt-5 space-y-2">
            {list.length === 0 ? <p className="card p-5 text-center text-slate-500">{t('इस नंबर से कोई शिकायत नहीं मिली।', 'No complaints found for this number.')}</p> : null}
            {list.length ? <p className="text-sm text-slate-500">{t('पूरी जानकारी व फोटो देखने के लिए ऊपर टिकट नंबर भी डालें (टिकट नंबर शिकायत के समय मिला था)।', 'To see full details and photos, also enter the ticket number above (you got it when filing the complaint).')}</p> : null}
            {list.map((l, i) => (
              <div key={i} className="card flex w-full items-center gap-3 p-4">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-orange-50 text-saffron-600"><DeptIcon icon={l.dept_icon} className="h-5 w-5" /></span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-bold">{deptName(l, lang)}</span>
                  <span className="text-xs text-slate-500">{l.ticket_hint} · {fmtDate(l.created_at, false)}</span>
                </span>
                <StatusBadge status={l.status} />
              </div>
            ))}
          </div>
        ) : null}

        {c ? (
          <div className="mt-6 space-y-5">
            <div className="card overflow-hidden">
              <div className="flex flex-wrap items-center justify-between gap-2 bg-orange-50 px-5 py-3">
                <div className="font-extrabold tracking-wide text-saffron-700">{c.ticket_no}</div>
                <StatusBadge status={c.status} />
              </div>
              <div className="space-y-2 p-5">
                <div className="flex items-center gap-1.5 text-sm font-semibold text-slate-500"><DeptIcon icon={c.department.icon} className="h-4 w-4 text-saffron-600" /> {deptName(c.department, lang)}</div>
                <h2 className="text-xl font-bold">{c.title}</h2>
                <p className="whitespace-pre-line text-slate-700">{c.description}</p>
                <div className="grid gap-1 pt-2 text-sm text-slate-600 sm:grid-cols-2">
                  <div className="flex gap-1.5"><MapPin className="mt-0.5 h-4 w-4 shrink-0" /> {c.address}{c.ward ? `, ${wardName(c.ward, lang)}` : ''}</div>
                  <div className="flex gap-1.5"><CalendarDays className="mt-0.5 h-4 w-4 shrink-0" /> {t('दर्ज', 'Filed')}: {fmtDate(c.created_at)}</div>
                  {['pending', 'in_progress'].includes(c.status) ? <div className="flex gap-1.5"><Hourglass className="mt-0.5 h-4 w-4 shrink-0" /> {t('लक्ष्य तिथि', 'Target date')}: {fmtDate(c.due_at, false)}</div> : null}
                  {c.resolved_at ? <div className="flex gap-1.5"><CircleCheckBig className="mt-0.5 h-4 w-4 shrink-0" /> {t('समाधान', 'Resolved')}: {fmtDate(c.resolved_at)}</div> : null}
                </div>
                {c.photo ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={uploadUrl(c.photo)} alt={t('शिकायत की फोटो', 'Complaint photo')} className="mt-2 max-h-64 rounded-xl" />
                ) : null}
              </div>
            </div>

            {c.resolution_note && ['resolved', 'closed', 'rejected'].includes(c.status) ? (
              <div className={`card p-5 ${c.status === 'rejected' ? 'border-red-200' : 'border-green-200'}`}>
                <h3 className="flex items-center gap-2 font-bold">{c.status === 'rejected' ? <><CircleX className="h-5 w-5 text-red-600" /> {t('अस्वीकृति का कारण', 'Reason for rejection')}</> : <><CircleCheckBig className="h-5 w-5 text-bharat-green" /> {t('विभाग द्वारा समाधान', 'Resolution by the department')}</>}</h3>
                <p className="mt-1 whitespace-pre-line">{c.resolution_note}</p>
                {c.resolution_photo ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={uploadUrl(c.resolution_photo)} alt={t('समाधान की फोटो', 'Resolution photo')} className="mt-3 max-h-64 rounded-xl" />
                ) : null}
              </div>
            ) : null}

            {c.status === 'resolved' ? <Feedback ticket={c.ticket_no} mobile={mobile} onDone={() => search(c.ticket_no, mobile)} /> : null}
            {c.rating ? <div className="card p-4 text-center">{t('आपकी रेटिंग', 'Your rating')}: <span className="inline-flex align-middle text-amber-400">{Array.from({ length: c.rating }, (_, i) => <Star key={i} className="h-6 w-6" fill="currentColor" />)}</span></div> : null}

            <div className="card p-5">
              <h3 className="mb-4 font-bold">{t('कार्यवाही का विवरण', 'Action history')}</h3>
              <Timeline updates={data.updates} />
            </div>
          </div>
        ) : null}
      </div>
    </PublicShell>
  );
}

function Loading() {
  const { t } = useLang();
  return <div className="p-10 text-center">{t('लोड हो रहा है...', 'Loading...')}</div>;
}

export default function TrackPage() {
  return (
    <Suspense fallback={<Loading />}>
      <Track />
    </Suspense>
  );
}
