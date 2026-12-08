'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import QRCode from 'qrcode';
import ChairmanOnly from '@/components/ChairmanOnly';
import { LotusMark } from '@/components/PublicShell';
import { api } from '@/lib/api';
import { fmtDate, uploadUrl } from '@/lib/constants';
import { pick, useLang } from '@/lib/i18n';
import { CircleAlert, Download, MapPin, Phone, Printer, QrCode, ScanLine, TriangleAlert } from 'lucide-react';

const BASE_KEY = 'js_qr_base';
const QR_OPTS = { width: 900, margin: 2, errorCorrectionLevel: 'H', color: { dark: '#1e1b18', light: '#ffffff' } };

/** Print hone wala poster (A4) */
function Poster({ qr, img, settings }) {
  const { t, lang } = useLang();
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
        <div className="mt-2 text-2xl font-extrabold">{pick(settings, 'org_name', lang)}</div>
        <div className="text-sm opacity-90">{pick(settings, 'district', lang)}</div>
      </div>
      <div className="px-6 py-6 text-center">
        <div className="text-3xl font-extrabold text-slate-900">{t('अपनी समस्या बताएँ', 'Report your problem')}</div>
        <div className="mt-1 text-lg font-semibold text-saffron-700">
          {t('बिजली · पानी · सफाई · सड़क · नाली', 'Electricity · Water · Sanitation · Roads · Drains')}
        </div>
        <div className="badge mt-2 bg-bharat-green px-4 py-1 text-base text-white"><MapPin className="h-4 w-4" /> {t('पूरे खेरली के सभी वार्डों के लिए', 'For all wards of Kherli')}</div>
        {img ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={img} alt="QR code" className="mx-auto mt-4 w-72 rounded-2xl border-4 border-orange-200 p-1" />
        ) : <div className="mx-auto mt-4 h-72 w-72 animate-pulse rounded-2xl bg-slate-100" />}
        <div className="mt-1 font-mono text-xs text-slate-400">{qr.code}</div>
        <div className="mt-2 flex items-center justify-center gap-2 text-xl font-bold"><ScanLine className="h-6 w-6 text-saffron-600" /> {t('मोबाइल कैमरे से स्कैन करें', 'Scan with your phone camera')}</div>
        <ol className="mx-auto mt-3 max-w-sm space-y-1.5 text-left text-slate-700">
          {[
            t('QR कोड स्कैन करें', 'Scan the QR code'),
            t('अपना नाम, वार्ड, पता, समस्या व फोटो भरें, फिर विभाग चुनें', 'Fill in your name, ward, address, problem and photo, then pick the department'),
            t('टिकट नंबर से स्थिति देखें', 'Track status with your ticket number'),
          ].map((step, i) => (
            <li key={i} className="flex items-center gap-2">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-saffron-600 text-sm font-bold text-white">{i + 1}</span>{step}
            </li>
          ))}
        </ol>
      </div>
      <div className="border-t bg-orange-50 px-6 py-4 text-center">
        <div className="font-bold">{pick(settings, 'chairman_name', lang)}</div>
        <div className="text-sm text-slate-600">{pick(settings, 'chairman_designation', lang)}</div>
        <div className="mt-1 text-sm italic text-saffron-700">“{pick(settings, 'tagline', lang)}”</div>
        {settings.helpline ? <div className="mt-1 flex items-center justify-center gap-1 text-sm"><Phone className="h-4 w-4" /> {t('हेल्पलाइन', 'Helpline')}: {settings.helpline}</div> : null}
      </div>
      <div className="tiranga h-3" />
    </div>
  );
}

/** Poore Kherli ka ek hi QR: chairman sirf print / download karta hai, baaki sab nagrik form me bharta hai */
function QrPage() {
  const { t } = useLang();
  const [base, setBase] = useState('');
  const [err, setErr] = useState('');
  const [settings, setSettings] = useState({});
  const [qr, setQr] = useState(null);
  const [img, setImg] = useState('');

  useEffect(() => {
    let saved = '';
    try { saved = localStorage.getItem(BASE_KEY) || ''; } catch {}
    setBase(saved || process.env.NEXT_PUBLIC_SITE_URL || window.location.origin);
    const fail = (e) => setErr(e.message);
    api('/admin/settings').then((r) => setSettings(r.data)).catch(fail);
    api('/admin/qr-main').then((r) => setQr(r.data)).catch(fail);
  }, []);

  const cleanBase = base.trim().replace(/\/+$/, '');
  const validBase = /^https?:\/\/[^\s/]+/i.test(cleanBase);
  const isLocal = /localhost|127\.0\.0\.1/.test(base);
  const link = qr && validBase ? `${cleanBase}/complaint?q=${qr.code}` : '';

  // domain ya QR badle to image dobara banao
  useEffect(() => {
    setImg('');
    if (!link) return;
    try { localStorage.setItem(BASE_KEY, cleanBase); } catch {}
    let alive = true;
    QRCode.toDataURL(link, QR_OPTS).then((d) => alive && setImg(d)).catch(() => {});
    return () => { alive = false; };
  }, [link, cleanBase]);

  function downloadPng() {
    if (!img) return;
    const a = Object.assign(document.createElement('a'), { href: img, download: 'Kherli-QR.png' });
    document.body.appendChild(a); a.click(); a.remove();
  }

  return (
    <div className="space-y-5">
      <div className="no-print">
        <h1 className="flex items-center gap-2 text-2xl font-extrabold"><QrCode className="h-7 w-7 text-saffron-600" /> {t('QR कोड', 'QR Code')}</h1>
        <p className="text-slate-500">
          {t(
            'पूरे खेरली के लिए एक ही QR कोड है। इसे प्रिंट करके कहीं भी लगाएँ — स्कैन करने वाला नागरिक अपना नाम, वार्ड, पता और समस्या खुद भरेगा।',
            'There is one QR code for all of Kherli. Print it and put it up anywhere — the citizen who scans it fills in their own name, ward, address and problem.'
          )}
        </p>
      </div>

      <div className="no-print card p-5">
        <label className="label">{t('वेबसाइट का पता (लाइव डोमेन) — QR इसी पते पर खुलेगा', 'Website address (live domain) — the QR opens this address')}</label>
        <input className="input font-mono" value={base} onChange={(e) => setBase(e.target.value)} placeholder="https://kherli-seva.in" />
        {!validBase ? <p className="mt-1 flex items-center gap-1.5 text-sm font-semibold text-red-600"><TriangleAlert className="h-4 w-4 shrink-0" /> {t('पूरा पता लिखें, जैसे', 'Write the full address, e.g.')} https://kherli-seva.in</p> : null}
        {isLocal ? <p className="mt-1 flex gap-1.5 text-sm font-semibold text-amber-700"><TriangleAlert className="mt-0.5 h-4 w-4 shrink-0" /> {t('अभी localhost है — टेस्ट के लिए ठीक, पर ये QR दूसरों के फोन पर नहीं खुलेगा। वेबसाइट लाइव होने के बाद यहाँ अपना डोमेन डालकर प्रिंट करें।', 'This is localhost — fine for testing, but this QR will not open on other phones. Once the website is live, enter your domain here and then print.')}</p> : null}
        {link ? <p className="mt-2 break-all text-xs text-slate-500">{t('QR लिंक', 'QR link')}: <span className="font-mono">{link}</span></p> : null}
      </div>

      {err ? <p className="no-print flex items-center gap-2 rounded-xl bg-red-50 p-3 text-red-700"><CircleAlert className="h-5 w-5" /> {err}</p> : null}

      {qr ? (
        <div className="no-print grid gap-3 sm:grid-cols-3">
          <div className="card p-4"><div className="text-sm text-slate-500">{t('कुल स्कैन', 'Total scans')}</div><div className="text-2xl font-extrabold">{qr.scans}</div></div>
          <div className="card p-4">
            <div className="text-sm text-slate-500">{t('QR से आई शिकायतें', 'Complaints via QR')}</div>
            <div className="text-2xl font-extrabold">{qr.complaints ? <Link className="text-saffron-700 underline" href={`/admin/complaints?qr_id=${qr.id}`}>{qr.complaints}</Link> : 0}</div>
          </div>
          <div className="card p-4"><div className="text-sm text-slate-500">{t('आखिरी स्कैन', 'Last scan')}</div><div className="font-semibold">{qr.last_scan_at ? fmtDate(qr.last_scan_at) : '—'}</div></div>
        </div>
      ) : null}

      <div className="no-print flex flex-wrap gap-2">
        <button disabled={!img} onClick={() => window.print()} className="btn-primary"><Printer className="h-5 w-5" /> {t('पोस्टर प्रिंट करें', 'Print poster')}</button>
        <button disabled={!img} onClick={downloadPng} className="btn-green"><Download className="h-5 w-5" /> {t('सिर्फ QR (PNG) डाउनलोड', 'Download QR only (PNG)')}</button>
      </div>

      {qr ? <Poster qr={qr} img={img} settings={settings} /> : <div className="mx-auto h-96 max-w-[560px] animate-pulse rounded-3xl bg-slate-100" />}
    </div>
  );
}

export default function Page() {
  return <ChairmanOnly><QrPage /></ChairmanOnly>;
}
