'use client';

import { Lock, X } from 'lucide-react';
import { isChairman, useAdmin } from './AdminContext';
import { useLang } from '@/lib/i18n';

export default function ChairmanOnly({ children }) {
  const { admin } = useAdmin();
  const { t } = useLang();
  if (!isChairman(admin)) {
    return (
      <p className="flex items-center gap-2 rounded-xl bg-amber-50 p-4 text-amber-800">
        <Lock className="h-5 w-5" /> {t('यह पेज सिर्फ चेयरमैन के लिए है।', 'This page is only for the Chairman.')}
      </p>
    );
  }
  return children;
}

export function Modal({ title, onClose, children }) {
  const { t } = useLang();
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-0 sm:items-center sm:p-4" onClick={onClose}>
      <div className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-t-3xl bg-white p-6 shadow-2xl sm:rounded-3xl" onClick={(e) => e.stopPropagation()}>
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-extrabold">{title}</h2>
          <button onClick={onClose} className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700" aria-label={t('बंद करें', 'Close')}><X className="h-5 w-5" /></button>
        </div>
        {children}
      </div>
    </div>
  );
}
