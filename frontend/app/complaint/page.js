'use client';

import { Suspense, useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import PublicShell, { useMeta } from '@/components/PublicShell';
import { api, compressImage } from '@/lib/api';
import { DeptIcon } from '@/components/Icons';
import {
  ArrowLeft, ArrowRight, Camera, Check, CircleAlert, CircleCheckBig, FilePenLine, Info, Lock, LocateFixed, MapPin,
  MessageCircle, Pencil, Plus, Search, Send, Smartphone, User, X,
} from 'lucide-react';

const EMPTY = {
  citizen_name: '', citizen_mobile: '', ward_id: '', address: '', landmark: '',
  department_id: '', title: '', description: '', latitude: '', longitude: '',
};
const SAVED_KEY = 'js_citizen';
const TICKETS_KEY = 'js_tickets'; // is phone se darj tickets (track page par dikhte hain)

function ComplaintForm() {
  const params = useSearchParams();
  const { meta, error: metaError } = useMeta();
  const [form, setForm] = useState(EMPTY);
  const [photo, setPhoto] = useState(null);
  const [preview, setPreview] = useState('');
  const [loc, setLoc] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState(null);
  const [step, setStep] = useState(1); // 1 = nagrik + samasya ki jankari, 2 = vibhag chunna
  const fileRef = useRef(null);
  const qrCode = (params.get('q') || '').trim().toUpperCase().slice(0, 12);
  const source = qrCode || params.get('src') === 'qr' ? 'qr' : 'web';
  const [qrInfo, setQrInfo] = useState(null); // { label } — kis QR se aaye

  // QR me ward / vibhag pehle se ho to bhar do; naam-mobile pichli baar ka yaad rakho
  useEffect(() => {
    let saved = {};
    try { saved = JSON.parse(localStorage.getItem(SAVED_KEY) || '{}'); } catch {}
    setForm((f) => ({
      ...f,
      citizen_name: saved.citizen_name || '',
      citizen_mobile: saved.citizen_mobile || '',
      ward_id: params.get('ward') || saved.ward_id || '',
      department_id: params.get('dept') || '',
    }));
  }, [params]);

  // Naya QR (?q=CODE): server se us QR ka ward / vibhag lao (scan bhi gina jaata hai)
  useEffect(() => {
    if (!qrCode) return;
    api(`/public/qr/${encodeURIComponent(qrCode)}`, { auth: false })
      .then((q) => {
        setQrInfo({ label: q.label });
        setForm((f) => ({
          ...f,
          ward_id: q.ward_id ? String(q.ward_id) : f.ward_id,
          department_id: q.department_id ? String(q.department_id) : f.department_id,
        }));
      })
      .catch(() => {}); // band QR ho to bhi form chalta rahe
  }, [qrCode]);

  // QR / link wala vibhag band ho chuka ho to use hata do (warna bina chune "bhejein" chalu rehta)
  useEffect(() => {
    if (!meta?.departments) return;
    setForm((f) => (f.department_id && !meta.departments.some((d) => String(d.id) === String(f.department_id))
      ? { ...f, department_id: '' } : f));
  }, [meta, form.department_id]);

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  async function onPhoto(e) {
    const f = e.target.files?.[0];
    if (!f) return;
    setError('');
    const small = await compressImage(f);
    if (small.size > 4 * 1024 * 1024) {
      setError('फोटो 4MB से छोटी होनी चाहिए');
      e.target.value = '';
      return;
    }
    setPhoto(small);
    setPreview((old) => {
      if (old) URL.revokeObjectURL(old);
      return URL.createObjectURL(small);
    });
  }

  function getLocation() {
    if (!navigator.geolocation) return setLoc({ ok: false, text: 'इस डिवाइस में लोकेशन उपलब्ध नहीं' });
    setLoc({ text: 'लोकेशन ली जा रही है...' });
    navigator.geolocation.getCurrentPosition(
      (p) => {
        setForm((f) => ({ ...f, latitude: p.coords.latitude.toFixed(7), longitude: p.coords.longitude.toFixed(7) }));
        setLoc({ ok: true, text: `लोकेशन जुड़ गई (±${Math.round(p.coords.accuracy)} मीटर)` });
      },
      () => setLoc({ ok: false, text: 'लोकेशन की अनुमति नहीं मिली — कोई बात नहीं, पता लिख दें' }),
      { enableHighAccuracy: true, timeout: 15000 }
    );
  }

  async function submit(e) {
    e.preventDefault();
    setError('');
    if (!/^[6-9]\d{9}$/.test(form.citizen_mobile)) return setError('सही 10 अंकों का मोबाइल नंबर लिखें');
    if (step === 1) {
      setStep(2);
      setTimeout(() => window.scrollTo({ top: 0 }), 0);
      return;
    }
    if (!form.department_id) return setError('कृपया विभाग चुनें');
    setBusy(true);
    try {
      const fd = new FormData();
      Object.entries(form).forEach(([k, v]) => v !== '' && fd.append(k, v));
      fd.append('source', source);
      if (qrCode) fd.append('qr_code', qrCode);
      if (photo) fd.append('photo', photo);
      const res = await api('/public/complaints', { method: 'POST', body: fd, auth: false });
      try {
        localStorage.setItem(SAVED_KEY, JSON.stringify({
          citizen_name: form.citizen_name, citizen_mobile: form.citizen_mobile, ward_id: form.ward_id,
        }));
        const old = JSON.parse(localStorage.getItem(TICKETS_KEY) || '[]').filter((t) => t.ticket_no !== res.ticket_no);
        localStorage.setItem(TICKETS_KEY, JSON.stringify([
          { ticket_no: res.ticket_no, title: form.title, mobile: form.citizen_mobile, at: Date.now() }, ...old,
        ].slice(0, 20)));
      } catch {}
      setDone(res);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  if (done) {
    const dept = meta?.departments.find((d) => String(d.id) === String(form.department_id));
    const trackLink = typeof window !== 'undefined' ? `${window.location.origin}/track?ticket=${done.ticket_no}` : '';
    const waText = encodeURIComponent(
      `मेरी शिकायत दर्ज हो गई है।\nटिकट नंबर: ${done.ticket_no}\nविभाग: ${dept?.name_hi || ''}\nस्थिति देखें: ${trackLink}`
    );
    return (
      <PublicShell meta={meta}>
        <div className="mx-auto max-w-lg px-4 py-10">
          <div className="card p-6 text-center">
            <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-green-100 text-bharat-green"><CircleCheckBig className="h-11 w-11" /></div>
            <h1 className="mt-4 text-2xl font-extrabold text-bharat-green">शिकायत दर्ज हो गई!</h1>
            <p className="mt-1 text-slate-600">आपकी शिकायत <b>{dept?.name_hi}</b> को भेज दी गई है।</p>
            <div className="mt-5 rounded-2xl border-2 border-dashed border-saffron-400 bg-orange-50 p-4">
              <div className="text-sm font-semibold text-slate-500">आपका टिकट नंबर</div>
              <div className="select-all text-3xl font-extrabold tracking-wider text-saffron-700">{done.ticket_no}</div>
              <div className="mt-1 text-xs text-slate-500">इसे सुरक्षित रखें · अनुमानित समाधान समय: {done.sla_days} दिन</div>
            </div>
            {done.duplicate_of ? (
              <p className="mt-3 flex gap-2 rounded-xl bg-amber-50 p-3 text-left text-sm text-amber-800">
                <Info className="mt-0.5 h-4 w-4 shrink-0" /> इसी विभाग की आपकी एक शिकायत ({done.duplicate_of}) पहले से चल रही है।
              </p>
            ) : null}
            <div className="mt-5 grid gap-2">
              <a href={`https://wa.me/?text=${waText}`} target="_blank" rel="noopener noreferrer" className="btn-green">
                <MessageCircle className="h-5 w-5" /> WhatsApp पर टिकट सेव करें
              </a>
              <Link href={`/track?ticket=${done.ticket_no}`} className="btn-primary"><Search className="h-5 w-5" /> स्थिति देखें</Link>
              <button className="btn-ghost" onClick={() => { setDone(null); setStep(1); setForm((f) => ({ ...EMPTY, citizen_name: f.citizen_name, citizen_mobile: f.citizen_mobile, ward_id: f.ward_id })); setPhoto(null); setPreview(''); setLoc(null); }}>
                <Plus className="h-5 w-5" /> एक और शिकायत दर्ज करें
              </button>
            </div>
          </div>
        </div>
      </PublicShell>
    );
  }

  return (
    <PublicShell meta={meta}>
      <div className="mx-auto max-w-2xl px-4 py-8">
        <h1 className="flex items-center gap-2 text-2xl font-extrabold sm:text-3xl"><FilePenLine className="h-7 w-7 text-saffron-600" /> शिकायत दर्ज करें</h1>
        {/* Step indicator */}
        <div className="mt-4 flex items-center gap-2 text-sm font-semibold">
          <span className={`flex items-center gap-2 rounded-full px-3 py-1 ${step === 1 ? 'bg-saffron-600 text-white' : 'bg-green-100 text-green-800'}`}>
            {step === 1 ? '1' : <Check className="h-4 w-4" />} आपकी जानकारी व समस्या
          </span>
          <span className="h-0.5 w-6 bg-orange-200" />
          <span className={`rounded-full px-3 py-1 ${step === 2 ? 'bg-saffron-600 text-white' : 'bg-slate-200 text-slate-500'}`}>2 विभाग चुनें</span>
        </div>
        {qrInfo ? (
          <p className="mt-3 flex items-center gap-2 rounded-xl bg-green-50 p-3 text-sm font-semibold text-green-800">
            <MapPin className="h-4 w-4 shrink-0" /> QR स्थान: {qrInfo.label}
          </p>
        ) : null}
        {metaError ? <p className="mt-3 flex items-center gap-2 rounded-xl bg-red-50 p-3 text-red-700"><CircleAlert className="h-5 w-5 shrink-0" /> {metaError}</p> : null}

        <form onSubmit={submit} className="mt-6 space-y-5">
          {step === 1 ? (
            <>
              <p className="text-slate-500">सभी * वाले खाने ज़रूरी हैं। आपकी जानकारी गोपनीय रहेगी।</p>
            {/* 1: nagrik ki jankari */}
            <div className="card space-y-4 p-5">
              <div className="label text-base">1. आपकी जानकारी</div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="label" htmlFor="name">नाम *</label>
                  <input id="name" className="input" maxLength={120} required value={form.citizen_name} onChange={set('citizen_name')} autoComplete="name" />
                </div>
                <div>
                  <label className="label" htmlFor="mobile">मोबाइल नंबर *</label>
                  <input id="mobile" className="input" inputMode="numeric" maxLength={10} pattern="[6-9][0-9]{9}" required
                    value={form.citizen_mobile} onChange={(e) => setForm((f) => ({ ...f, citizen_mobile: e.target.value.replace(/\D/g, '') }))} autoComplete="tel" placeholder="10 अंक" />
                </div>
              </div>
              <p className="flex gap-1.5 text-xs text-slate-500"><Lock className="mt-0.5 h-3.5 w-3.5 shrink-0" /> आपका मोबाइल नंबर सार्वजनिक नहीं होगा। इसी नंबर से आप शिकायत की स्थिति देख सकेंगे।</p>
            </div>

            {/* 2: samasya */}
            <div className="card space-y-4 p-5">
              <div className="label text-base">2. समस्या का विवरण</div>
              <div>
                <label className="label" htmlFor="title">समस्या एक लाइन में *</label>
                <input id="title" className="input" maxLength={200} required value={form.title} onChange={set('title')} placeholder="जैसे: 3 दिन से पानी नहीं आ रहा" />
              </div>
              <div>
                <label className="label" htmlFor="desc">पूरी जानकारी *</label>
                <textarea id="desc" className="input min-h-28" maxLength={3000} required value={form.description} onChange={set('description')} placeholder="समस्या कब से है, कितने घर प्रभावित हैं, आदि" />
              </div>
              <div>
                <span className="label">फोटो (वैकल्पिक)</span>
                <input ref={fileRef} type="file" accept="image/*" capture="environment" className="hidden" onChange={onPhoto} />
                {preview ? (
                  <div className="flex items-center gap-3">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={preview} alt="" className="h-24 w-24 rounded-xl object-cover" />
                    <button type="button" className="btn-ghost btn-sm" onClick={() => { URL.revokeObjectURL(preview); setPhoto(null); setPreview(''); if (fileRef.current) fileRef.current.value = ''; }}><X className="h-4 w-4" /> हटाएँ</button>
                  </div>
                ) : (
                  <button type="button" onClick={() => fileRef.current?.click()} className="btn-outline w-full border-dashed py-4"><Camera className="h-5 w-5" /> फोटो खींचें / चुनें</button>
                )}
              </div>
            </div>

            {/* 3: sthan */}
            <div className="card space-y-4 p-5">
              <div className="label text-base">3. समस्या का स्थान</div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="label" htmlFor="ward">वार्ड</label>
                  <select id="ward" className="input" value={form.ward_id} onChange={set('ward_id')}>
                    <option value="">— वार्ड चुनें —</option>
                    {(meta?.wards || []).map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}
                  </select>
                </div>
                <div>
                  <label className="label" htmlFor="landmark">पास की पहचान (लैंडमार्क)</label>
                  <input id="landmark" className="input" maxLength={200} value={form.landmark} onChange={set('landmark')} placeholder="जैसे: मंदिर के पास" />
                </div>
              </div>
              <div>
                <label className="label" htmlFor="address">पूरा पता *</label>
                <textarea id="address" className="input min-h-20" maxLength={500} required value={form.address} onChange={set('address')} placeholder="गली / मोहल्ला / मकान नंबर" />
              </div>
              <button type="button" onClick={getLocation} className="btn-ghost btn-sm border border-slate-300"><LocateFixed className="h-4 w-4" /> मेरी अभी की लोकेशन जोड़ें</button>
              {loc ? <p className={`text-sm ${loc.ok ? 'font-semibold text-bharat-green' : loc.ok === false ? 'text-amber-700' : 'text-slate-600'}`}>{loc.text}</p> : null}
            </div>

              {error ? <p className="flex items-center gap-2 rounded-xl bg-red-50 p-3 font-semibold text-red-700"><CircleAlert className="h-5 w-5 shrink-0" /> {error}</p> : null}
              <button className="btn-primary w-full py-4 text-lg">आगे बढ़ें — विभाग चुनें <ArrowRight className="h-5 w-5" /></button>
            </>
          ) : (
            <>
              <div className="card p-5">
                <div className="label text-base">आपकी समस्या किस विभाग से संबंधित है? *</div>
                <p className="mb-3 text-sm text-slate-500">शिकायत सीधे उसी विभाग के अधिकारी के पास जाएगी।</p>
  <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {(meta?.departments || []).map((d) => {
                const active = String(form.department_id) === String(d.id);
                return (
                  <button
                    type="button"
                    key={d.id}
                    onClick={() => setForm((f) => ({ ...f, department_id: String(d.id) }))}
                    className={`flex items-center gap-2 rounded-xl border-2 p-3 text-left text-sm font-semibold transition ${
                      active ? 'border-saffron-600 bg-orange-50 text-saffron-800' : 'border-slate-200 bg-white hover:border-orange-300'
                    }`}
                  >
                    <DeptIcon icon={d.icon} slug={d.slug} className={`h-6 w-6 shrink-0 ${active ? 'text-saffron-700' : 'text-saffron-600'}`} />
                    <span className="leading-tight">{d.name_hi}</span>
                  </button>
                );
              })}
            </div>
              </div>

              {/* Saransh */}
              <div className="card space-y-1 p-5 text-sm">
                <div className="flex items-center justify-between">
                  <b>आपकी शिकायत</b>
                  <button type="button" onClick={() => { setStep(1); setError(''); }} className="inline-flex items-center gap-1 text-saffron-700 underline"><Pencil className="h-3.5 w-3.5" /> बदलें</button>
                </div>
                <div className="font-semibold">{form.title}</div>
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-slate-600"><span className="inline-flex items-center gap-1"><User className="h-4 w-4" /> {form.citizen_name}</span><span className="inline-flex items-center gap-1"><Smartphone className="h-4 w-4" /> {form.citizen_mobile}</span></div>
                <div className="flex gap-1 text-slate-600"><MapPin className="mt-0.5 h-4 w-4 shrink-0" /> {form.address}</div>
                {photo ? <div className="flex items-center gap-1 text-slate-600"><Camera className="h-4 w-4" /> फोटो जुड़ी है</div> : null}
              </div>

              {error ? <p className="flex items-center gap-2 rounded-xl bg-red-50 p-3 font-semibold text-red-700"><CircleAlert className="h-5 w-5 shrink-0" /> {error}</p> : null}
              <div className="grid grid-cols-[auto_1fr] gap-3">
                <button type="button" onClick={() => { setStep(1); setError(''); }} className="btn-ghost border bg-white py-4"><ArrowLeft className="h-5 w-5" /> पीछे</button>
                <button disabled={busy || !form.department_id} className="btn-primary py-4 text-lg">{busy ? 'भेजी जा रही है...' : <><Send className="h-5 w-5" /> शिकायत भेजें</>}</button>
              </div>
            </>
          )}
        </form>
      </div>
    </PublicShell>
  );
}

export default function ComplaintPage() {
  return (
    <Suspense fallback={<div className="p-10 text-center">लोड हो रहा है...</div>}>
      <ComplaintForm />
    </Suspense>
  );
}
