'use client';

import Link from 'next/link';
import PublicShell, { LotusMark, useMeta } from '@/components/PublicShell';
import { uploadUrl } from '@/lib/constants';
import { DeptIcon } from '@/components/Icons';
import { deptName, pick, useLang } from '@/lib/i18n';
import { CircleAlert, CircleCheckBig, FilePenLine, Landmark, ScanLine, Search, Sparkles } from 'lucide-react';

export default function Home() {
  const { meta, error } = useMeta();
  const s = meta?.settings || {};
  const { t, lang } = useLang();

  return (
    <PublicShell meta={meta}>
      {/* HERO */}
      <section className="relative overflow-hidden bg-gradient-to-b from-orange-100 to-transparent">
        <div className="mx-auto grid max-w-6xl items-center gap-8 px-4 py-10 md:grid-cols-[1.4fr_1fr] md:py-14">
          <div>
            <span className="badge bg-bharat-green text-white"><Sparkles className="h-3.5 w-3.5" /> {t('डिजिटल जन सेवा', 'Digital Public Service')}</span>
            <h1 className="mt-3 text-3xl font-extrabold leading-tight text-slate-900 sm:text-5xl">
              {t('आपकी समस्या, ', 'Your problem, ')}<span className="text-saffron-600">{t('हमारी प्राथमिकता', 'our priority')}</span>
            </h1>
            <p className="mt-4 max-w-xl text-lg text-slate-600">
              {t(
                'बिजली, पानी, सफाई, सड़क, नाली या कोई भी समस्या — घर बैठे दर्ज करें। शिकायत सीधे संबंधित विभाग के अधिकारी तक पहुँचेगी और आप उसकी स्थिति कभी भी देख सकते हैं।',
                'Electricity, water, sanitation, roads, drains or any other problem — file it from home. Your complaint goes straight to the officer of the concerned department, and you can check its status any time.'
              )}
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link href="/complaint" className="btn-primary px-6 py-3.5 text-lg"><FilePenLine className="h-5 w-5" /> {t('शिकायत दर्ज करें', 'File a Complaint')}</Link>
              <Link href="/track" className="btn-outline px-6 py-3.5 text-lg"><Search className="h-5 w-5" /> {t('शिकायत की स्थिति', 'Complaint Status')}</Link>
            </div>
            {error ? <p className="mt-4 flex items-center gap-1.5 text-sm text-red-600"><CircleAlert className="h-4 w-4" /> {error}</p> : null}
          </div>

          {/* Chairman card */}
          <div className="card relative overflow-hidden p-6 text-center">
            <div className="saffron-gradient absolute inset-x-0 top-0 h-24" />
            <div className="relative">
              {s.chairman_photo ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={uploadUrl(s.chairman_photo)} alt={pick(s, 'chairman_name', lang)} className="mx-auto h-32 w-32 rounded-full border-4 border-white object-cover shadow-lg" />
              ) : (
                <div className="mx-auto flex h-32 w-32 items-center justify-center rounded-full border-4 border-white bg-orange-50 shadow-lg">
                  <LotusMark className="h-20 w-20" />
                </div>
              )}
              <h2 className="mt-3 text-xl font-extrabold">{pick(s, 'chairman_name', lang) || '—'}</h2>
              <p className="font-semibold text-saffron-700">{pick(s, 'chairman_designation', lang)}</p>
              <p className="mt-3 text-slate-600">“{pick(s, 'chairman_message', lang)}”</p>
            </div>
          </div>
        </div>
      </section>

      {/* STATS */}
      <section className="mx-auto max-w-6xl px-4">
        <div className="grid grid-cols-3 gap-3">
          {[
            [t('कुल शिकायतें', 'Total Complaints'), meta?.stats.total, 'text-saffron-700'],
            [t('समाधान हुआ', 'Resolved'), meta?.stats.resolved, 'text-bharat-green'],
            [t('कार्यवाही जारी', 'In Progress'), meta?.stats.open, 'text-blue-700'],
          ].map(([l, v, c]) => (
            <div key={l} className="card p-4 text-center">
              <div className={`text-2xl font-extrabold sm:text-4xl ${c}`}>{v ?? '—'}</div>
              <div className="text-xs font-semibold text-slate-500 sm:text-sm">{l}</div>
            </div>
          ))}
        </div>
      </section>

      {/* DEPARTMENTS */}
      <section className="mx-auto max-w-6xl px-4 py-10">
        <h2 className="text-2xl font-extrabold">{t('किस विभाग की समस्या है?', 'Which department is your problem about?')}</h2>
        <p className="text-slate-500">{t('विभाग चुनें — फ़ॉर्म में अपने आप भर जाएगा', 'Pick a department — it will be filled in the form automatically')}</p>
        <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {(meta?.departments || []).map((d) => (
            <Link
              key={d.id}
              href={`/complaint?dept=${d.id}`}
              className="card group flex items-center gap-3 p-4 transition hover:-translate-y-0.5 hover:border-saffron-400 hover:shadow-md"
            >
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-orange-50 text-2xl text-saffron-600 group-hover:bg-orange-100"><DeptIcon icon={d.icon} slug={d.slug} className="h-6 w-6" /></span>
              <span>
                <span className="block font-bold leading-tight">{deptName(d, lang)}</span>
                <span className="text-xs text-slate-500">
                  {lang === 'en' ? `Within ${d.sla_days} day${d.sla_days === 1 ? '' : 's'}` : `${d.name_en} · ${d.sla_days} दिन में`}
                </span>
              </span>
            </Link>
          ))}
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section className="bg-white py-10">
        <div className="mx-auto max-w-6xl px-4">
          <h2 className="text-center text-2xl font-extrabold">{t('कैसे काम करता है?', 'How does it work?')}</h2>
          <div className="mt-6 grid gap-4 sm:grid-cols-4">
            {[
              [ScanLine, t('QR स्कैन करें', 'Scan the QR'), t('मोबाइल कैमरे से QR कोड स्कैन करें या वेबसाइट खोलें', 'Scan the QR code with your phone camera or open the website')],
              [FilePenLine, t('समस्या लिखें', 'Describe the problem'), t('समस्या, पता और फोटो भरें, फिर विभाग चुनें', 'Fill in the problem, address and photo, then pick the department')],
              [Landmark, t('विभाग को भेजी गई', 'Sent to the department'), t('शिकायत सीधे संबंधित विभाग के अधिकारी को मिलती है', 'The complaint reaches the officer of the concerned department directly')],
              [CircleCheckBig, t('समाधान व फीडबैक', 'Resolution & feedback'), t('टिकट नंबर से स्थिति देखें और समाधान पर रेटिंग दें', 'Track status with your ticket number and rate the resolution')],
            ].map(([Icon, title, d], idx) => (
              <div key={idx} className="rounded-2xl border border-orange-100 bg-orange-50/50 p-5 text-center">
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-saffron-600 text-white shadow"><Icon className="h-7 w-7" /></div>
                <div className="mt-2 text-xs font-bold text-saffron-600">{t('चरण', 'Step')} {idx + 1}</div>
                <div className="font-bold">{title}</div>
                <p className="mt-1 text-sm text-slate-600">{d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </PublicShell>
  );
}
