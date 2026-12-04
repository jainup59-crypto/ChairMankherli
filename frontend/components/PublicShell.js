'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { uploadUrl } from '@/lib/constants';
import { pick, useLang } from '@/lib/i18n';
import LangToggle from './LangToggle';
import { FilePenLine, House, Phone, Search } from 'lucide-react';

/** BJP ka official logo (public/bjp-logo.svg, Wikimedia Commons se) safed gol ghere me */
export function LotusMark({ className = 'h-10 w-10' }) {
  const { t } = useLang();
  return (
    <span className={`inline-flex shrink-0 items-center justify-center rounded-full bg-white shadow-sm ring-2 ring-orange-200 ${className}`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/bjp-logo.svg" alt={t('भारतीय जनता पार्टी', 'Bharatiya Janata Party')} className="h-[76%] w-[76%] object-contain" />
    </span>
  );
}

export function useMeta() {
  const [meta, setMeta] = useState(null);
  const [error, setError] = useState('');
  useEffect(() => {
    api('/public/meta', { auth: false }).then(setMeta).catch((e) => setError(e.message));
  }, []);
  return { meta, error };
}

export default function PublicShell({ meta, children }) {
  const { t, lang } = useLang();
  const s = meta?.settings || {};
  const portal = t('जन समस्या निवारण पोर्टल', 'Public Grievance Portal');
  return (
    <div className="flex min-h-screen flex-col">
      <div className="tiranga h-1.5" />
      <header className="saffron-gradient text-white shadow-md">
        <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-3">
          <Link href="/" className="flex min-w-0 items-center gap-3">
            <LotusMark className="h-12 w-12 drop-shadow" />
            <div className="min-w-0 leading-tight">
              <div className="truncate text-lg font-extrabold sm:text-xl">{pick(s, 'org_name', lang) || portal}</div>
              <div className="truncate text-xs text-orange-50 sm:text-sm">{portal} · {pick(s, 'district', lang)}</div>
            </div>
          </Link>
          <nav className="ml-auto hidden items-center gap-1 text-sm font-semibold sm:flex">
            <Link className="rounded-lg px-3 py-2 hover:bg-white/15" href="/">{t('मुख्य पृष्ठ', 'Home')}</Link>
            <Link className="rounded-lg px-3 py-2 hover:bg-white/15" href="/complaint">{t('शिकायत दर्ज करें', 'File Complaint')}</Link>
            <Link className="rounded-lg px-3 py-2 hover:bg-white/15" href="/track">{t('स्थिति जानें', 'Track Status')}</Link>
          </nav>
          <LangToggle className="ml-auto sm:ml-1" />
          {s.chairman_photo ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={uploadUrl(s.chairman_photo)} alt="" className="hidden h-11 w-11 rounded-full border-2 border-white object-cover min-[400px]:block" />
          ) : null}
        </div>
      </header>

      <main className="flex-1">{children}</main>

      <nav className="no-print fixed inset-x-0 bottom-0 z-30 grid grid-cols-3 border-t border-orange-200 bg-white text-center text-xs font-semibold sm:hidden">
        <Link href="/" className="flex flex-col items-center gap-0.5 py-2"><House className="h-5 w-5" />{t('होम', 'Home')}</Link>
        <Link href="/complaint" className="flex flex-col items-center gap-0.5 bg-saffron-600 py-2 text-white"><FilePenLine className="h-5 w-5" />{t('शिकायत', 'Complaint')}</Link>
        <Link href="/track" className="flex flex-col items-center gap-0.5 py-2"><Search className="h-5 w-5" />{t('स्थिति', 'Status')}</Link>
      </nav>

      <footer className="mb-14 bg-slate-900 text-slate-300 sm:mb-0">
        <div className="tiranga h-1" />
        <div className="mx-auto grid max-w-6xl gap-4 px-4 py-6 text-sm sm:grid-cols-3">
          <div>
            <div className="font-bold text-white">{pick(s, 'org_name', lang)}</div>
            <div>{pick(s, 'district', lang)}</div>
          </div>
          <div className="italic text-orange-200">“{pick(s, 'tagline', lang) || t('सबका साथ, सबका विकास', 'Sabka Saath, Sabka Vikas')}”</div>
          <div className="sm:text-right">
            {s.helpline ? (
              <div className="flex items-center gap-1 sm:justify-end">
                <Phone className="h-4 w-4" /> {t('हेल्पलाइन', 'Helpline')}: <a className="text-white underline" href={`tel:${s.helpline}`}>{s.helpline}</a>
              </div>
            ) : null}
            <Link href="/admin/login" className="text-slate-400 hover:text-white">{t('अधिकारी लॉगिन →', 'Officer Login →')}</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
