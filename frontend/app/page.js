'use client';

import Link from 'next/link';
import PublicShell, { LotusMark, useMeta } from '@/components/PublicShell';
import { uploadUrl } from '@/lib/constants';
import { DeptIcon } from '@/components/Icons';
import { CircleAlert, CircleCheckBig, FilePenLine, Landmark, ScanLine, Search, Sparkles } from 'lucide-react';

export default function Home() {
  const { meta, error } = useMeta();
  const s = meta?.settings || {};

  return (
    <PublicShell meta={meta}>
      {/* HERO */}
      <section className="relative overflow-hidden bg-gradient-to-b from-orange-100 to-transparent">
        <div className="mx-auto grid max-w-6xl items-center gap-8 px-4 py-10 md:grid-cols-[1.4fr_1fr] md:py-14">
          <div>
            <span className="badge bg-bharat-green text-white"><Sparkles className="h-3.5 w-3.5" /> डिजिटल जन सेवा</span>
            <h1 className="mt-3 text-3xl font-extrabold leading-tight text-slate-900 sm:text-5xl">
              आपकी समस्या, <span className="text-saffron-600">हमारी प्राथमिकता</span>
            </h1>
            <p className="mt-4 max-w-xl text-lg text-slate-600">
              बिजली, पानी, सफाई, सड़क, नाली या कोई भी समस्या — घर बैठे दर्ज करें। शिकायत सीधे संबंधित विभाग के अधिकारी तक
              पहुँचेगी और आप उसकी स्थिति कभी भी देख सकते हैं।
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link href="/complaint" className="btn-primary px-6 py-3.5 text-lg"><FilePenLine className="h-5 w-5" /> शिकायत दर्ज करें</Link>
              <Link href="/track" className="btn-outline px-6 py-3.5 text-lg"><Search className="h-5 w-5" /> शिकायत की स्थिति</Link>
            </div>
            {error ? <p className="mt-4 flex items-center gap-1.5 text-sm text-red-600"><CircleAlert className="h-4 w-4" /> {error}</p> : null}
          </div>

          {/* Chairman card */}
          <div className="card relative overflow-hidden p-6 text-center">
            <div className="saffron-gradient absolute inset-x-0 top-0 h-24" />
            <div className="relative">
              {s.chairman_photo ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={uploadUrl(s.chairman_photo)} alt={s.chairman_name} className="mx-auto h-32 w-32 rounded-full border-4 border-white object-cover shadow-lg" />
              ) : (
                <div className="mx-auto flex h-32 w-32 items-center justify-center rounded-full border-4 border-white bg-orange-50 shadow-lg">
                  <LotusMark className="h-20 w-20" />
                </div>
              )}
              <h2 className="mt-3 text-xl font-extrabold">{s.chairman_name || '—'}</h2>
              <p className="font-semibold text-saffron-700">{s.chairman_designation}</p>
              <p className="mt-3 text-slate-600">“{s.chairman_message}”</p>
            </div>
          </div>
        </div>
      </section>

      {/* STATS */}
      <section className="mx-auto max-w-6xl px-4">
        <div className="grid grid-cols-3 gap-3">
          {[
            ['कुल शिकायतें', meta?.stats.total, 'text-saffron-700'],
            ['समाधान हुआ', meta?.stats.resolved, 'text-bharat-green'],
            ['कार्यवाही जारी', meta?.stats.open, 'text-blue-700'],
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
        <h2 className="text-2xl font-extrabold">किस विभाग की समस्या है?</h2>
        <p className="text-slate-500">विभाग चुनें — फ़ॉर्म में अपने आप भर जाएगा</p>
        <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {(meta?.departments || []).map((d) => (
            <Link
              key={d.id}
              href={`/complaint?dept=${d.id}`}
              className="card group flex items-center gap-3 p-4 transition hover:-translate-y-0.5 hover:border-saffron-400 hover:shadow-md"
            >
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-orange-50 text-2xl text-saffron-600 group-hover:bg-orange-100"><DeptIcon icon={d.icon} slug={d.slug} className="h-6 w-6" /></span>
              <span>
                <span className="block font-bold leading-tight">{d.name_hi}</span>
                <span className="text-xs text-slate-500">{d.name_en} · {d.sla_days} दिन में</span>
              </span>
            </Link>
          ))}
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section className="bg-white py-10">
        <div className="mx-auto max-w-6xl px-4">
          <h2 className="text-center text-2xl font-extrabold">कैसे काम करता है?</h2>
          <div className="mt-6 grid gap-4 sm:grid-cols-4">
            {[
              [ScanLine, 'QR स्कैन करें', 'मोबाइल कैमरे से QR कोड स्कैन करें या वेबसाइट खोलें'],
              [FilePenLine, 'समस्या लिखें', 'समस्या, पता और फोटो भरें, फिर विभाग चुनें'],
              [Landmark, 'विभाग को भेजी गई', 'शिकायत सीधे संबंधित विभाग के अधिकारी को मिलती है'],
              [CircleCheckBig, 'समाधान व फीडबैक', 'टिकट नंबर से स्थिति देखें और समाधान पर रेटिंग दें'],
            ].map(([Icon, t, d], idx) => (
              <div key={t} className="rounded-2xl border border-orange-100 bg-orange-50/50 p-5 text-center">
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-saffron-600 text-white shadow"><Icon className="h-7 w-7" /></div>
                <div className="mt-2 text-xs font-bold text-saffron-600">चरण {idx + 1}</div>
                <div className="font-bold">{t}</div>
                <p className="mt-1 text-sm text-slate-600">{d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </PublicShell>
  );
}
