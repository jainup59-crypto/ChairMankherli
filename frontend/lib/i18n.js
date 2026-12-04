'use client';

/**
 * Hindi / English language switch.
 * - Chuni hui bhasha `js_lang` cookie me rehti hai (server pehli baar me sahi bhasha render karta hai, koi flash nahi).
 * - Har component me:  const { t, lang } = useLang();   t('हिंदी text', 'English text')
 */
import { createContext, useCallback, useContext, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';

export const LANGS = ['hi', 'en'];
export const LANG_COOKIE = 'js_lang';

let currentLang = 'hi'; // context ke bahar wale helpers (date format, api header) ke liye

export const getLang = () => currentLang;

const LangContext = createContext({ lang: 'hi', setLang: () => {}, t: (hi) => hi });

export function LangProvider({ initial = 'hi', children }) {
  const router = useRouter();
  const [lang, setLangState] = useState(LANGS.includes(initial) ? initial : 'hi');
  currentLang = lang;

  const setLang = useCallback((l) => {
    const next = LANGS.includes(l) ? l : 'hi';
    currentLang = next;
    document.cookie = `${LANG_COOKIE}=${next}; path=/; max-age=31536000; samesite=lax`;
    document.documentElement.lang = next;
    setLangState(next);
    router.refresh(); // server wala hissa (page title) bhi nayi bhasha me
  }, [router]);

  const value = useMemo(() => ({ lang, setLang, t: (hi, en) => (lang === 'en' && en != null ? en : hi) }), [lang, setLang]);
  return <LangContext.Provider value={value}>{children}</LangContext.Provider>;
}

export const useLang = () => useContext(LangContext);

/** Website settings: `org_name` (Hindi) / `org_name_en` (English). English khaali ho to Hindi wala */
export function pick(obj, field, lang) {
  if (!obj) return '';
  if (lang === 'en') return obj[`${field}_en`] || obj[field] || '';
  return obj[field] || '';
}

/** Vibhag ka naam: list rows me `dept_hi` / `dept_en`, vibhag object me `name_hi` / `name_en` */
export const deptName = (d, lang) =>
  !d ? '' : lang === 'en' ? d.name_en || d.dept_en || d.name_hi || d.dept_hi || '' : d.name_hi || d.dept_hi || d.name_en || d.dept_en || '';

/** Ward ka default naam "वार्ड नंबर 5" English me "Ward No. 5"; chairman ka rakha naam waisa hi */
export function wardName(name, lang) {
  if (!name) return '';
  if (lang !== 'en') return name;
  const m = /^वार्ड\s*(?:नंबर|नं\.?|संख्या)?\s*(\d+)$/.exec(String(name).trim());
  return m ? `Ward No. ${m[1]}` : name;
}
