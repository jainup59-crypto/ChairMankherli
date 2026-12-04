'use client';

import { Languages } from 'lucide-react';
import { useLang } from '@/lib/i18n';

/** हिंदी ⇄ English button. `variant="light"` = bhagwa header par safed button */
export default function LangToggle({ variant = 'light', className = '' }) {
  const { lang, setLang } = useLang();
  const next = lang === 'en' ? 'hi' : 'en';
  const style =
    variant === 'light'
      ? 'border-white/60 bg-white/15 text-white hover:bg-white/25'
      : 'border-slate-300 bg-white text-slate-700 hover:border-saffron-400 hover:text-saffron-700';
  return (
    <button
      type="button"
      onClick={() => setLang(next)}
      className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-sm font-semibold ${style} ${className}`}
      aria-label={lang === 'en' ? 'हिंदी में देखें' : 'View in English'}
      title={lang === 'en' ? 'हिंदी में देखें' : 'View in English'}
    >
      <Languages className="h-4 w-4" />
      {lang === 'en' ? 'हिंदी' : 'English'}
    </button>
  );
}
