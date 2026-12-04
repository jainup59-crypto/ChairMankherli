'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import QRCode from 'qrcode';
import ChairmanOnly from '@/components/ChairmanOnly';
import { LotusMark } from '@/components/PublicShell';
import { api } from '@/lib/api';
import { uploadUrl } from '@/lib/constants';
import { DeptIcon } from '@/components/Icons';
import {
  CircleAlert, CircleCheckBig, Download, FileArchive, MapPin, Phone, Plus, Printer, QrCode, ScanLine, TriangleAlert,
} from 'lucide-react';

const BASE_KEY = 'js_qr_base';
const QR_OPTS = { width: 900, margin: 2, errorCorrectionLevel: 'H', color: { dark: '#1e1b18', light: '#ffffff' } };
const safeName = (s) => s.replace(/[\\/:*?"<>|]+/g, '-').slice(0, 60);

/** Print hone wala poster (A4) */
function Poster({ qr, img, settings, dept }) {
  return (
    <div className="poster mx-auto w-full max-w-[560px] overflow-hidden rounded-3xl border-4 border-saffron-600 bg-white shadow-xl print:max-w-none print:rounded-none print:border-8 print:shadow-none">
      <div className="tiranga h-3" />
      <div className="saffron-gradient px-6 py-5 text-center text-white">
        <div className="flex items-center justify-center gap-3">
          <LotusMark className="h-16 w-16" />
          {settings.chairman_photo ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={uploadUrl(settings.chairman_photo)} alt="" className="h-16 w-16 rounded-full border-2 border-white object-cover" />
          ) : null}
        </div>
        <div className="mt-2 text-2xl font-extrabold">{settings.org_name}</div>
        <div className="text-sm opacity-90">{settings.district}</div>
      </div>
      <div className="px-6 py-6 text-center">
        <div className="text-3xl font-extrabold text-slate-900">अपनी समस्या बताएँ</div>
        <div className="mt-1 text-lg font-semibold text-saffron-700">
          {dept ? <span className="inline-flex items-center gap-2"><DeptIcon icon={dept.icon} slug={dept.slug} className="h-5 w-5" /> {dept.name_hi}</span> : 'बिजली · पानी · सफाई · सड़क · नाली'}
        </div>
        <div className="badge mt-2 bg-bharat-green px-4 py-1 text-base text-white"><MapPin className="h-4 w-4" /> {qr.label}</div>
        {img ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={img} alt="QR code" className="mx-auto mt-4 w-72 rounded-2xl border-4 border-orange-200 p-1" />
        ) : <div className="mx-auto mt-4 h-72 w-72 animate-pulse rounded-2xl bg-slate-100" />}
        <div className="mt-1 font-mono text-xs text-slate-400">{qr.code}</div>
        <div className="mt-2 flex items-center justify-center gap-2 text-xl font-bold"><ScanLine className="h-6 w-6 text-saffron-600" /> मोबाइल कैमरे से स्कैन करें</div>
        <ol className="mx-auto mt-3 max-w-sm space-y-1.5 text-left text-slate-700">
          {['QR कोड स्कैन करें', 'समस्या व फोटो के साथ फ़ॉर्म भरें, फिर विभाग चुनें', 'टिकट नंबर से स्थिति देखें'].map((t, i) => (
            <li key={t} className="flex items-center gap-2">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-saffron-600 text-sm font-bold text-white">{i + 1}</span>{t}
            </li>
          ))}
        </ol>
      </div>
      <div className="border-t bg-orange-50 px-6 py-4 text-center">
        <div className="font-bold">{settings.chairman_name}</div>
        <div className="text-sm text-slate-600">{settings.chairman_designation}</div>
        <div className="mt-1 text-sm italic text-saffron-700">“{settings.tagline}”</div>
        {settings.helpline ? <div className="mt-1 flex items-center justify-center gap-1 text-sm"><Phone className="h-4 w-4" /> हेल्पलाइन: {settings.helpline}</div> : null}
      </div>
      <div className="tiranga h-3" />
    </div>
  );
}

function CreateQr({ wards, depts, onCreated }) {
  const [mode, setMode] = useState('wards'); // wards | places
  const [picked, setPicked] = useState([]);
  const [places, setPlaces] = useState('');
  const [ward, setWard] = useState('');
  const [dept, setDept] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState(null);

  const items = mode === 'wards'
    ? wards.filter((w) => picked.includes(w.id)).map((w) => ({ label: w.name, ward_id: w.id, department_id: dept || null }))
    : places.split('\n').map((l) => l.trim()).filter(Boolean)
      .map((label) => ({ label, ward_id: ward || null, department_id: dept || null }));

  async function create(e) {
    e.preventDefault();
    setMsg(null);
    if (!items.length) return setMsg({ ok: false, text: mode === 'wards' ? 'कम से कम एक वार्ड चुनें' : 'कम से कम एक जगह का नाम लिखें' });
    if (items.length > 200) return setMsg({ ok: false, text: 'एक बार में अधिकतम 200 QR' });
    setBusy(true);
    try {
      const r = await api('/admin/qr-codes', { method: 'POST', body: { items } });
      setMsg({ ok: true, text: r.message + ' — नीचे सूची में चुनकर प्रिंट / डाउनलोड करें' });
      setPicked([]);
      setPlaces('');
      onCreated(r.codes);
    } catch (e2) {
      setMsg({ ok: false, text: e2.message });
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={create} className="no-print card space-y-4 p-5">
      <h2 className="flex items-center gap-2 text-lg font-bold"><Plus className="h-5 w-5 text-saffron-600" /> नए QR बनाएँ (एक साथ कई)</h2>
      <div className="flex gap-1 rounded-xl bg-slate-100 p-1 text-sm font-semibold">
        {[['wards', 'हर वार्ड का एक QR'], ['places', 'जगह के नाम से']].map(([v, l]) => (
          <button type="button" key={v} onClick={() => setMode(v)}
            className={`flex-1 rounded-lg px-3 py-2 ${mode === v ? 'bg-white text-saffron-700 shadow-sm' : 'text-slate-600'}`}>{l}</button>
        ))}
      </div>

      {mode === 'wards' ? (
        <div>
          <div className="mb-2 flex items-center justify-between text-sm">
            <span className="label mb-0">वार्ड चुनें ({picked.length} चुने)</span>
            <span className="flex gap-3">
              <button type="button" className="text-saffron-700 underline" onClick={() => setPicked(wards.map((w) => w.id))}>सभी</button>
              <button type="button" className="text-slate-500 underline" onClick={() => setPicked([])}>कोई नहीं</button>
            </span>
          </div>
          <div className="grid max-h-56 grid-cols-2 gap-1.5 overflow-y-auto rounded-xl border p-2 sm:grid-cols-3 lg:grid-cols-4">
            {wards.map((w) => (
              <label key={w.id} className="flex items-center gap-2 rounded-lg px-2 py-1.5 text-sm hover:bg-orange-50">
                <input type="checkbox" checked={picked.includes(w.id)}
                  onChange={(e) => setPicked((p) => (e.target.checked ? [...p, w.id] : p.filter((x) => x !== w.id)))} />
                {w.name}
              </label>
            ))}
          </div>
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-[1fr_220px]">
          <div>
            <label className="label">जगह के नाम — हर लाइन में एक</label>
            <textarea className="input min-h-36 font-mono text-sm" value={places} onChange={(e) => setPlaces(e.target.value)}
              placeholder={'बस स्टैंड\nमुख्य बाज़ार\nपंचायत भवन\nसरकारी अस्पताल गेट'} />
          </div>
          <div>
            <label className="label">वार्ड (वैकल्पिक)</label>
            <select className="input" value={ward} onChange={(e) => setWard(e.target.value)}>
              <option value="">— कोई नहीं —</option>
              {wards.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}
            </select>
          </div>
        </div>
      )}

      <div className="grid gap-3 sm:grid-cols-[1fr_auto] sm:items-end">
        <div>
          <label className="label">विभाग (वैकल्पिक — QR सिर्फ एक विभाग के लिए हो, जैसे पानी की टंकी पर)</label>
          <select className="input" value={dept} onChange={(e) => setDept(e.target.value)}>
            <option value="">सभी विभाग (नागरिक खुद चुनेगा)</option>
            {depts.map((d) => <option key={d.id} value={d.id}>{d.name_hi}</option>)}
          </select>
        </div>
        <button disabled={busy || !items.length} className="btn-primary">
          <QrCode className="h-5 w-5" /> {busy ? 'बन रहे हैं...' : `${items.length || ''} QR बनाएँ`}
        </button>
      </div>
      {msg ? (
        <p className={`flex items-center gap-2 text-sm font-semibold ${msg.ok ? 'text-bharat-green' : 'text-red-600'}`}>
          {msg.ok ? <CircleCheckBig className="h-4 w-4" /> : <CircleAlert className="h-4 w-4" />} {msg.text}
        </p>
      ) : null}
    </form>
  );
}

function QrPage() {
  const [base, setBase] = useState('');
  const [err, setErr] = useState('');
  const [wards, setWards] = useState([]);
  const [depts, setDepts] = useState([]);
  const [settings, setSettings] = useState({});
  const [rows, setRows] = useState(null);
  const [selected, setSelected] = useState([]);
  const [imgs, setImgs] = useState({});
  const [busy, setBusy] = useState('');
  const [showInactive, setShowInactive] = useState(false);
  const pending = useRef(new Set());

  const load = useCallback(() => {
    api('/admin/qr-codes').then((r) => setRows(r.data)).catch((e) => setErr(e.message));
  }, []);

  useEffect(() => {
    let saved = '';
    try { saved = localStorage.getItem(BASE_KEY) || ''; } catch {}
    setBase(saved || process.env.NEXT_PUBLIC_SITE_URL || window.location.origin);
    const fail = (e) => setErr(e.message);
    api('/admin/wards').then((r) => setWards(r.data.filter((w) => w.is_active))).catch(fail);
    api('/admin/departments').then((r) => setDepts(r.data.filter((d) => d.is_active))).catch(fail);
    api('/admin/settings').then((r) => setSettings(r.data)).catch(fail);
    load();
  }, [load]);

  const cleanBase = base.trim().replace(/\/+$/, '');
  const validBase = /^https?:\/\/[^\s/]+/i.test(cleanBase);
  const isLocal = /localhost|127\.0\.0\.1/.test(base);
  const urlFor = useCallback((code) => `${cleanBase}/complaint?q=${code}`, [cleanBase]);

  // domain badla to purane QR image bekaar
  useEffect(() => {
    setImgs({});
    pending.current.clear();
    if (validBase) try { localStorage.setItem(BASE_KEY, cleanBase); } catch {}
  }, [cleanBase, validBase]);

  const visible = (rows || []).filter((r) => showInactive || r.is_active);
  const chosen = useMemo(() => (rows || []).filter((r) => selected.includes(r.id)), [rows, selected]);

  // chune hue QR ki image banao (poster preview + print ke liye)
  useEffect(() => {
    if (!validBase) return;
    chosen.filter((q) => !imgs[q.code] && !pending.current.has(q.code)).forEach((q) => {
      pending.current.add(q.code);
      QRCode.toDataURL(urlFor(q.code), QR_OPTS).then((d) => setImgs((m) => ({ ...m, [q.code]: d })))
        .catch(() => {})
        .finally(() => pending.current.delete(q.code));
    });
  }, [chosen, imgs, urlFor, validBase]);

  async function downloadZip() {
    if (!chosen.length) return;
    setBusy('zip');
    try {
      const { default: JSZip } = await import('jszip');
      const zip = new JSZip();
      for (const q of chosen) {
        const data = imgs[q.code] || (await QRCode.toDataURL(urlFor(q.code), QR_OPTS));
        zip.file(`QR-${safeName(q.label)}-${q.code}.png`, data.split(',')[1], { base64: true });
      }
      const blob = await zip.generateAsync({ type: 'blob' });
      const url = URL.createObjectURL(blob);
      const a = Object.assign(document.createElement('a'), { href: url, download: `QR-codes-${chosen.length}.zip` });
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (e) {
      setErr(e.message);
    } finally {
      setBusy('');
    }
  }

  async function toggle(q) {
    try {
      await api(`/admin/qr-codes/${q.id}`, { method: 'PUT', body: { ...q, is_active: !q.is_active } });
      load();
    } catch (e) { setErr(e.message); }
  }

  async function rename(q) {
    const label = window.prompt('QR का नया नाम / जगह', q.label);
    if (!label || label === q.label) return;
    try {
      await api(`/admin/qr-codes/${q.id}`, { method: 'PUT', body: { ...q, label, is_active: !!q.is_active } });
      load();
    } catch (e) { setErr(e.message); }
  }

  const allImgsReady = chosen.every((q) => imgs[q.code]);
  const deptOf = (id) => depts.find((d) => d.id === id);

  return (
    <div className="space-y-5">
      <div className="no-print">
        <h1 className="flex items-center gap-2 text-2xl font-extrabold"><QrCode className="h-7 w-7 text-saffron-600" /> QR कोड</h1>
        <p className="text-slate-500">
          जितने चाहें उतने QR बनाएँ — हर वार्ड, बाज़ार, बस स्टैंड, पंचायत भवन के लिए अलग। हर QR का अपना कोड है, इसलिए पता चलता है
          कि कौनसा QR कितनी बार स्कैन हुआ और उससे कितनी शिकायतें आईं।
        </p>
      </div>

      <div className="no-print card p-5">
        <label className="label">वेबसाइट का पता (लाइव डोमेन) — QR इसी पते पर खुलेगा</label>
        <input className="input font-mono" value={base} onChange={(e) => setBase(e.target.value)} placeholder="https://kherli-seva.in" />
        {!validBase ? <p className="mt-1 flex items-center gap-1.5 text-sm font-semibold text-red-600"><TriangleAlert className="h-4 w-4 shrink-0" /> पूरा पता लिखें, जैसे https://kherli-seva.in</p> : null}
        {isLocal ? <p className="mt-1 flex gap-1.5 text-sm font-semibold text-amber-700"><TriangleAlert className="mt-0.5 h-4 w-4 shrink-0" /> अभी localhost है — टेस्ट के लिए ठीक, पर ये QR दूसरों के फोन पर नहीं खुलेंगे। वेबसाइट लाइव होने के बाद अपना डोमेन डालकर दोबारा प्रिंट करें (QR कोड वही रहेंगे)।</p> : null}
      </div>

      <CreateQr wards={wards} depts={depts} onCreated={() => load()} />

      {err ? <p className="no-print flex items-center gap-2 rounded-xl bg-red-50 p-3 text-red-700"><CircleAlert className="h-5 w-5" /> {err}</p> : null}

      {/* Saved QR list */}
      <div className="no-print card overflow-hidden">
        <div className="flex flex-wrap items-center gap-2 border-b p-4">
          <h2 className="font-bold">बने हुए QR ({visible.length})</h2>
          <label className="flex items-center gap-1.5 text-sm text-slate-500">
            <input type="checkbox" checked={showInactive} onChange={(e) => setShowInactive(e.target.checked)} /> बंद QR भी दिखाएँ
          </label>
          <div className="ml-auto flex flex-wrap gap-2">
            <button disabled={!chosen.length || busy || !validBase} onClick={downloadZip} className="btn-green btn-sm">
              <FileArchive className="h-4 w-4" /> {busy === 'zip' ? 'बन रहा है...' : `${chosen.length} QR ZIP डाउनलोड`}
            </button>
            <button disabled={!chosen.length || !allImgsReady || !validBase} onClick={() => window.print()} className="btn-primary btn-sm">
              <Printer className="h-4 w-4" /> {chosen.length} पोस्टर प्रिंट
            </button>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-left text-xs text-slate-500">
              <tr>
                <th className="p-3">
                  <input type="checkbox" aria-label="सभी चुनें" checked={visible.length > 0 && visible.every((r) => selected.includes(r.id))}
                    onChange={(e) => setSelected(e.target.checked ? visible.map((r) => r.id) : [])} />
                </th>
                <th className="p-3">जगह / नाम</th><th className="p-3">वार्ड</th><th className="p-3">विभाग</th>
                <th className="p-3 text-right">स्कैन</th><th className="p-3 text-right">शिकायतें</th><th className="p-3">स्थिति</th><th className="p-3" />
              </tr>
            </thead>
            <tbody>
              {rows === null ? <tr><td colSpan={8} className="p-6 text-center text-slate-400">लोड हो रहा है...</td></tr> : null}
              {rows && !visible.length ? <tr><td colSpan={8} className="p-6 text-center text-slate-400">अभी कोई QR नहीं — ऊपर से बनाएँ</td></tr> : null}
              {visible.map((q) => (
                <tr key={q.id} className={`border-t ${q.is_active ? '' : 'opacity-50'}`}>
                  <td className="p-3">
                    <input type="checkbox" checked={selected.includes(q.id)} aria-label={q.label}
                      onChange={(e) => setSelected((s) => (e.target.checked ? [...s, q.id] : s.filter((x) => x !== q.id)))} />
                  </td>
                  <td className="p-3">
                    <div className="font-semibold">{q.label}</div>
                    <div className="font-mono text-xs text-slate-400">{q.code}</div>
                  </td>
                  <td className="p-3">{q.ward_name || '—'}</td>
                  <td className="p-3">{q.dept_hi ? <span className="inline-flex items-center gap-1.5"><DeptIcon icon={q.dept_icon} slug={q.dept_slug} className="h-4 w-4 text-saffron-600" /> {q.dept_hi}</span> : 'सभी'}</td>
                  <td className="p-3 text-right font-semibold">{q.scans}</td>
                  <td className="p-3 text-right">
                    {q.complaints ? <Link className="font-bold text-saffron-700 underline" href={`/admin/complaints?qr_id=${q.id}`}>{q.complaints}</Link> : 0}
                  </td>
                  <td className="p-3">
                    <button onClick={() => toggle(q)} className={`badge ${q.is_active ? 'bg-green-100 text-green-700' : 'bg-slate-200 text-slate-600'}`}>
                      {q.is_active ? 'चालू' : 'बंद'}
                    </button>
                  </td>
                  <td className="p-3 text-right whitespace-nowrap">
                    <button onClick={() => rename(q)} className="btn-ghost btn-sm">नाम बदलें</button>
                    <button disabled={!validBase} onClick={async () => {
                      const d = await QRCode.toDataURL(urlFor(q.code), QR_OPTS);
                      const a = Object.assign(document.createElement('a'), { href: d, download: `QR-${safeName(q.label)}-${q.code}.png` });
                      document.body.appendChild(a); a.click(); a.remove();
                    }} className="btn-ghost btn-sm" aria-label="PNG डाउनलोड"><Download className="h-4 w-4" /></button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Chune hue QR ke poster: screen par preview, print me har poster alag page */}
      {chosen.length ? (
        <div>
          <h2 className="no-print mb-3 font-bold">पोस्टर प्रीव्यू ({chosen.length})</h2>
          <div className="grid gap-6 lg:grid-cols-2 print:block">
            {chosen.map((q) => (
              <div key={q.id} className="print:break-after-page">
                <Poster qr={q} img={imgs[q.code]} settings={settings} dept={deptOf(q.department_id)} />
              </div>
            ))}
          </div>
        </div>
      ) : (
        <p className="no-print rounded-xl bg-orange-50 p-4 text-sm text-slate-600">सूची में QR चुनें — उनके पोस्टर यहाँ दिखेंगे, फिर एक साथ प्रिंट या ZIP में डाउनलोड करें।</p>
      )}
    </div>
  );
}

export default function Page() {
  return <ChairmanOnly><QrPage /></ChairmanOnly>;
}
