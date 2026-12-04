import { getLang } from './i18n';

export const STATUS = {
  pending: { hi: 'लंबित', en: 'Pending', cls: 'bg-amber-100 text-amber-800', dot: 'bg-amber-500' },
  in_progress: { hi: 'कार्य प्रगति पर', en: 'In Progress', cls: 'bg-blue-100 text-blue-800', dot: 'bg-blue-500' },
  resolved: { hi: 'समाधान हुआ', en: 'Resolved', cls: 'bg-green-100 text-green-800', dot: 'bg-green-600' },
  closed: { hi: 'बंद (संतुष्ट)', en: 'Closed', cls: 'bg-slate-200 text-slate-700', dot: 'bg-slate-500' },
  rejected: { hi: 'अस्वीकृत', en: 'Rejected', cls: 'bg-red-100 text-red-700', dot: 'bg-red-500' },
};

export const PRIORITY = {
  low: { hi: 'कम', en: 'Low', cls: 'bg-slate-100 text-slate-600' },
  normal: { hi: 'सामान्य', en: 'Normal', cls: 'bg-sky-50 text-sky-700' },
  high: { hi: 'ज़रूरी', en: 'High', cls: 'bg-orange-100 text-orange-700' },
  urgent: { hi: 'अति आवश्यक', en: 'Urgent', cls: 'bg-red-600 text-white' },
};

export function fmtDate(d, withTime = true) {
  if (!d) return '—';
  return new Date(d).toLocaleString(getLang() === 'en' ? 'en-IN' : 'hi-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    ...(withTime ? { hour: '2-digit', minute: '2-digit' } : {}),
    timeZone: 'Asia/Kolkata',
  });
}

// Cloudinary photo = poora https URL; purani / MongoDB photo = sirf naam
export const uploadUrl = (f) => (!f ? null : /^https:\/\//.test(f) ? f : `/uploads/${encodeURIComponent(f)}`);
