'use client';

import { use, useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { isChairman, useAdmin } from '@/components/AdminContext';
import { PriorityBadge, StatusBadge, Timeline } from '@/components/StatusBadge';
import { api, compressImage } from '@/lib/api';
import { STATUS, fmtDate, uploadUrl } from '@/lib/constants';
import { DeptIcon } from '@/components/Icons';
import { deptName, useLang, wardName } from '@/lib/i18n';
import {
  AlarmClock, ArrowLeft, ArrowLeftRight, CircleAlert, CircleCheckBig, CircleX, Flag, Globe, MapPin, MessageCircle,
  MessageSquare, Phone, Printer, QrCode, RefreshCw, Trash2, Undo2,
} from 'lucide-react';

function Msg({ m }) {
  if (!m) return null;
  return <p className={`rounded-lg p-2 text-sm font-semibold ${m.ok ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700'}`}>{m.text}</p>;
}

export default function ComplaintDetail({ params }) {
  const { id } = use(params);
  const { admin } = useAdmin();
  const { t, lang } = useLang();
  const router = useRouter();
  const chairman = isChairman(admin);
  const [d, setD] = useState(null);
  const [error, setError] = useState('');
  const [depts, setDepts] = useState([]);

  // forms
  const [status, setStatus] = useState('');
  const [remark, setRemark] = useState('');
  const [resPhoto, setResPhoto] = useState(null);
  const [note, setNote] = useState('');
  const [notePublic, setNotePublic] = useState(false);
  const [transferTo, setTransferTo] = useState('');
  const [transferWhy, setTransferWhy] = useState('');
  const [priority, setPriority] = useState('');
  const [due, setDue] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState({});

  const load = useCallback(() => {
    api(`/admin/complaints/${id}`)
      .then((r) => {
        setD(r);
        setStatus('');
        setPriority(r.complaint.priority);
        setDue(r.complaint.due_at ? new Date(r.complaint.due_at).toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' }) : '');
      })
      .catch((e) => setError(e.message));
  }, [id]);

  useEffect(() => {
    load();
    api('/admin/departments').then((r) => setDepts(r.data.filter((x) => x.is_active))).catch(() => {});
  }, [load]);

  async function run(key, fn) {
    setBusy(true);
    setMsg({});
    try {
      const r = await fn();
      setMsg({ [key]: { ok: true, text: r.message } });
      load();
      return true;
    } catch (e) {
      setMsg({ [key]: { ok: false, text: e.message } });
      return false;
    } finally {
      setBusy(false);
    }
  }

  if (error) return <p className="flex flex-wrap items-center gap-2 rounded-xl bg-red-50 p-4 text-red-700"><CircleAlert className="h-5 w-5" /> {error} <Link href="/admin/complaints" className="underline">{t('वापस', 'Back')}</Link></p>;
  if (!d) return <p className="text-slate-500">{t('लोड हो रहा है...', 'Loading...')}</p>;

  const c = d.complaint;
  const statusOptions = chairman ? Object.keys(STATUS) : ['in_progress', 'resolved', 'rejected'];
  const trackUrl = `${typeof window !== 'undefined' ? window.location.origin : ''}/track?ticket=${c.ticket_no}`;
  const waMsg = encodeURIComponent(
    t(
      `नमस्ते ${c.citizen_name} जी,\nआपकी शिकायत (टिकट: ${c.ticket_no}) "${c.title}" की वर्तमान स्थिति: ${STATUS[c.status].hi}।\nस्थिति देखें: ${trackUrl}`,
      `Hello ${c.citizen_name},\nCurrent status of your complaint (ticket: ${c.ticket_no}) "${c.title}": ${STATUS[c.status].en}.\nCheck status: ${trackUrl}`
    )
  );

  return (
    <div className="space-y-5">
      <div className="no-print flex flex-wrap items-center gap-2">
        <button onClick={() => router.back()} className="btn-ghost btn-sm border bg-white"><ArrowLeft className="h-4 w-4" /> {t('वापस', 'Back')}</button>
        <div className="ml-auto flex flex-wrap gap-2">
          <a href={`tel:${c.citizen_mobile}`} className="btn-ghost btn-sm border bg-white"><Phone className="h-4 w-4" /> {t('कॉल करें', 'Call')}</a>
          <a href={`https://wa.me/91${c.citizen_mobile}?text=${waMsg}`} target="_blank" rel="noopener noreferrer" className="btn-green btn-sm"><MessageCircle className="h-4 w-4" /> {t('WhatsApp अपडेट भेजें', 'Send WhatsApp update')}</a>
          <button onClick={() => window.print()} className="btn-ghost btn-sm border bg-white"><Printer className="h-4 w-4" /> {t('प्रिंट', 'Print')}</button>
        </div>
      </div>

      <div className="grid gap-5 xl:grid-cols-3">
        {/* LEFT: details */}
        <div className="space-y-5 xl:col-span-2">
          <div className="card overflow-hidden">
            <div className="flex flex-wrap items-center gap-2 border-b bg-orange-50 px-5 py-3">
              <span className="text-lg font-extrabold text-saffron-700">{c.ticket_no}</span>
              <StatusBadge status={c.status} />
              <PriorityBadge priority={c.priority} />
              {c.is_overdue ? <span className="badge bg-red-600 text-white"><AlarmClock className="h-3 w-3" /> {t('समय-सीमा पार', 'Overdue')}</span> : null}
              {c.reopen_count ? <span className="badge bg-purple-100 text-purple-700"><Undo2 className="h-3 w-3" /> {t(`${c.reopen_count} बार दोबारा खुली`, `Reopened ${c.reopen_count}×`)}</span> : null}
              <span className="ml-auto inline-flex items-center gap-1 text-xs text-slate-500">{c.source === 'qr' ? <><QrCode className="h-3.5 w-3.5" /> {t('QR से', 'Via QR')}{c.qr_label ? `: ${c.qr_label}` : ''}</> : <><Globe className="h-3.5 w-3.5" /> {t('वेब से', 'Via web')}</>}</span>
            </div>
            <div className="space-y-3 p-5">
              <div className="flex items-center gap-1.5 text-sm font-semibold text-slate-500"><DeptIcon icon={c.dept_icon} className="h-4 w-4 text-saffron-600" /> {deptName(c, lang)}</div>
              <h1 className="text-2xl font-extrabold">{c.title}</h1>
              <p className="whitespace-pre-line text-slate-700">{c.description}</p>
              {c.photo ? (
                <a href={uploadUrl(c.photo)} target="_blank" rel="noopener noreferrer">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={uploadUrl(c.photo)} alt={t('शिकायत फोटो', 'Complaint photo')} className="max-h-80 rounded-xl border" />
                </a>
              ) : null}
            </div>
            <dl className="grid gap-x-6 gap-y-3 border-t bg-slate-50/60 p-5 text-sm sm:grid-cols-2">
              <div><dt className="text-xs text-slate-500">{t('नागरिक', 'Citizen')}</dt><dd className="font-semibold">{c.citizen_name}</dd></div>
              <div><dt className="text-xs text-slate-500">{t('मोबाइल', 'Mobile')}</dt><dd className="font-semibold"><a href={`tel:${c.citizen_mobile}`} className="text-saffron-700">{c.citizen_mobile}</a></dd></div>
              <div><dt className="text-xs text-slate-500">{t('वार्ड', 'Ward')}</dt><dd>{wardName(c.ward_name, lang) || '—'}</dd></div>
              <div><dt className="text-xs text-slate-500">{t('लैंडमार्क', 'Landmark')}</dt><dd>{c.landmark || '—'}</dd></div>
              <div className="sm:col-span-2"><dt className="text-xs text-slate-500">{t('पता', 'Address')}</dt><dd>{c.address}</dd></div>
              {c.latitude ? (
                <div className="sm:col-span-2">
                  <a className="btn-outline btn-sm" target="_blank" rel="noopener noreferrer"
                    href={`https://www.google.com/maps?q=${c.latitude},${c.longitude}`}><MapPin className="h-4 w-4" /> {t('Google Maps पर स्थान देखें', 'View location on Google Maps')}</a>
                </div>
              ) : null}
              <div><dt className="text-xs text-slate-500">{t('दर्ज', 'Filed')}</dt><dd>{fmtDate(c.created_at)}</dd></div>
              <div><dt className="text-xs text-slate-500">{t('लक्ष्य तिथि', 'Due date')}</dt><dd className={c.is_overdue ? 'font-bold text-red-600' : ''}>{fmtDate(c.due_at, false)}</dd></div>
              {c.resolved_at ? <div><dt className="text-xs text-slate-500">{t('समाधान', 'Resolved')}</dt><dd>{fmtDate(c.resolved_at)}</dd></div> : null}
              {c.rating ? <div><dt className="text-xs text-slate-500">{t('नागरिक रेटिंग', 'Citizen rating')}</dt><dd className="text-amber-500">{'★'.repeat(c.rating)} {c.feedback ? <span className="text-slate-600">— {c.feedback}</span> : null}</dd></div> : null}
            </dl>
          </div>

          {c.resolution_note && ['resolved', 'closed', 'rejected'].includes(c.status) ? (
            <div className="card p-5">
              <h2 className="flex items-center gap-2 font-bold">{c.status === 'rejected' ? <><CircleX className="h-5 w-5 text-red-600" /> {t('अस्वीकृति कारण', 'Rejection reason')}</> : <><CircleCheckBig className="h-5 w-5 text-bharat-green" /> {t('समाधान विवरण', 'Resolution details')}</>}</h2>
              <p className="mt-1 whitespace-pre-line">{c.resolution_note}</p>
              {c.resolution_photo ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={uploadUrl(c.resolution_photo)} alt={t('समाधान फोटो', 'Resolution photo')} className="mt-3 max-h-72 rounded-xl border" />
              ) : null}
            </div>
          ) : null}

          <div className="card p-5">
            <h2 className="mb-4 font-bold">{t('कार्यवाही इतिहास', 'Action history')}</h2>
            <Timeline updates={d.updates} showAdmin />
          </div>
        </div>

        {/* RIGHT: actions */}
        <div className="no-print space-y-5">
          <form className="card space-y-3 p-5" onSubmit={async (e) => {
            e.preventDefault();
            const fd = new FormData();
            fd.append('status', status);
            fd.append('remark', remark);
            if (resPhoto && status === 'resolved') fd.append('resolution_photo', resPhoto);
            if (await run('status', () => api(`/admin/complaints/${id}/status`, { method: 'PATCH', body: fd }))) {
              setRemark(''); setResPhoto(null);
            }
          }}>
            <h2 className="flex items-center gap-2 font-bold"><RefreshCw className="h-5 w-5 text-saffron-600" /> {t('स्थिति अपडेट करें', 'Update status')}</h2>
            <div className="grid grid-cols-2 gap-2">
              {statusOptions.map((s) => (
                <button type="button" key={s} onClick={() => setStatus(s)} disabled={s === c.status}
                  className={`rounded-lg border-2 px-2 py-2 text-sm font-semibold ${status === s ? 'border-saffron-600 bg-orange-50' : 'border-slate-200'} disabled:opacity-40`}>
                  {t(STATUS[s].hi, STATUS[s].en)}
                </button>
              ))}
            </div>
            <textarea className="input min-h-24" value={remark} onChange={(e) => setRemark(e.target.value)} maxLength={2000}
              placeholder={status === 'resolved' ? t('क्या काम किया गया? (नागरिक को दिखेगा) *', 'What work was done? (visible to citizen) *') : status === 'rejected' ? t('अस्वीकार करने का कारण *', 'Reason for rejection *') : t('टिप्पणी (नागरिक को दिखेगी)', 'Remark (visible to citizen)')} />
            {status === 'resolved' ? (
              <label className="block text-sm">
                <span className="label">{t('काम पूरा होने की फोटो (सबूत)', 'Photo of completed work (proof)')}</span>
                <input key={d.updates.length} type="file" accept="image/*" capture="environment" className="text-sm" onChange={async (e) => setResPhoto(e.target.files?.[0] ? await compressImage(e.target.files[0]) : null)} />
              </label>
            ) : null}
            <Msg m={msg.status} />
            <button disabled={busy || !status} className="btn-primary w-full">{t('सेव करें', 'Save')}</button>
          </form>

          <form className="card space-y-3 p-5" onSubmit={async (e) => {
            e.preventDefault();
            if (await run('transfer', () => api(`/admin/complaints/${id}/transfer`, { method: 'PATCH', body: { department_id: transferTo, remark: transferWhy } }))) {
              setTransferTo(''); setTransferWhy('');
              if (!chairman) setTimeout(() => router.push('/admin/complaints'), 800);
            }
          }}>
            <h2 className="flex items-center gap-2 font-bold"><ArrowLeftRight className="h-5 w-5 text-saffron-600" /> {t('दूसरे विभाग को भेजें', 'Transfer to another department')}</h2>
            <p className="text-xs text-slate-500">{t('अगर शिकायत गलत विभाग में आई है', 'If the complaint came to the wrong department')}</p>
            <select className="input" required value={transferTo} onChange={(e) => setTransferTo(e.target.value)}>
              <option value="">{t('— विभाग चुनें —', '— Select department —')}</option>
              {depts.filter((x) => x.id !== c.department_id).map((x) => <option key={x.id} value={x.id}>{deptName(x, lang)}</option>)}
            </select>
            <input className="input" required placeholder={t('कारण', 'Reason')} value={transferWhy} onChange={(e) => setTransferWhy(e.target.value)} />
            <Msg m={msg.transfer} />
            <button disabled={busy} className="btn-outline w-full">{t('भेजें', 'Transfer')}</button>
          </form>

          {chairman ? (
            <form className="card space-y-3 p-5" onSubmit={(e) => { e.preventDefault(); run('priority', () => api(`/admin/complaints/${id}/priority`, { method: 'PATCH', body: { priority, due_at: due } })); }}>
              <h2 className="flex items-center gap-2 font-bold"><Flag className="h-5 w-5 text-saffron-600" /> {t('प्राथमिकता व समय-सीमा', 'Priority & due date')}</h2>
              <select className="input" value={priority} onChange={(e) => setPriority(e.target.value)}>
                <option value="urgent">{t('अति आवश्यक', 'Urgent')}</option><option value="high">{t('ज़रूरी', 'High')}</option>
                <option value="normal">{t('सामान्य', 'Normal')}</option><option value="low">{t('कम', 'Low')}</option>
              </select>
              <input type="date" className="input" value={due} onChange={(e) => setDue(e.target.value)} />
              <Msg m={msg.priority} />
              <button disabled={busy} className="btn-outline w-full">{t('अपडेट करें', 'Update')}</button>
            </form>
          ) : null}

          <form className="card space-y-3 p-5" onSubmit={async (e) => {
            e.preventDefault();
            if (await run('note', () => api(`/admin/complaints/${id}/notes`, { method: 'POST', body: { remark: note, is_public: notePublic } }))) setNote('');
          }}>
            <h2 className="flex items-center gap-2 font-bold"><MessageSquare className="h-5 w-5 text-saffron-600" /> {t('टिप्पणी जोड़ें', 'Add note')}</h2>
            <textarea className="input min-h-20" required value={note} onChange={(e) => setNote(e.target.value)} maxLength={2000} placeholder={t('जैसे: टीम कल सुबह जाएगी', 'e.g. Team will visit tomorrow morning')} />
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={notePublic} onChange={(e) => setNotePublic(e.target.checked)} /> {t('नागरिक को भी दिखाएँ', 'Also show to citizen')}</label>
            <Msg m={msg.note} />
            <button disabled={busy} className="btn-ghost w-full border">{t('जोड़ें', 'Add')}</button>
          </form>

          {chairman ? (
            <button className="btn-ghost w-full text-red-600" disabled={busy} onClick={async () => {
              if (!confirm(t(`शिकायत ${c.ticket_no} हमेशा के लिए हटाएँ? यह वापस नहीं आएगी।`, `Delete complaint ${c.ticket_no} permanently? It cannot be recovered.`))) return;
              try { await api(`/admin/complaints/${id}`, { method: 'DELETE' }); router.replace('/admin/complaints'); } catch (e) { alert(e.message); }
            }}><Trash2 className="h-4 w-4" /> {t('फर्जी/स्पैम शिकायत हटाएँ', 'Delete fake/spam complaint')}</button>
          ) : null}
        </div>
      </div>
    </div>
  );
}
