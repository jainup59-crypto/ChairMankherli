'use client';

import { ArrowLeftRight, FilePenLine, Flag, Lock, MessageSquare, RefreshCw, Star, Undo2 } from 'lucide-react';
import { STATUS, PRIORITY, fmtDate } from '@/lib/constants';
import { useLang } from '@/lib/i18n';

export function StatusBadge({ status }) {
  const { lang } = useLang();
  const s = STATUS[status] || STATUS.pending;
  return (
    <span className={`badge ${s.cls}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${s.dot}`} />
      {lang === 'en' ? s.en : s.hi}
    </span>
  );
}

export function PriorityBadge({ priority }) {
  const { lang } = useLang();
  const p = PRIORITY[priority] || PRIORITY.normal;
  return <span className={`badge ${p.cls}`}>{lang === 'en' ? p.en : p.hi}</span>;
}

const ACTIONS = {
  created: [FilePenLine, 'शिकायत दर्ज', 'Complaint filed'],
  status: [RefreshCw, 'स्थिति बदली', 'Status changed'],
  transfer: [ArrowLeftRight, 'विभाग बदला', 'Department changed'],
  note: [MessageSquare, 'टिप्पणी', 'Note'],
  reopened: [Undo2, 'दोबारा खोली गई', 'Reopened'],
  feedback: [Star, 'नागरिक फीडबैक', 'Citizen feedback'],
  priority: [Flag, 'प्राथमिकता', 'Priority'],
};

const STATUS_BY_HI = Object.fromEntries(Object.values(STATUS).map((s) => [s.hi, s.en]));

/**
 * Server khud ke likhe Hindi remark (system message) save karta hai.
 * English me unhe badal dete hain; adhikari / nagrik ka likha text waisa hi rehta hai.
 */
function remarkText(u, lang) {
  const r = u.remark || '';
  if (lang !== 'en') return r;
  if (r === 'शिकायत दर्ज हुई और संबंधित विभाग को भेजी गई') return 'Complaint filed and sent to the concerned department';
  let m = /^स्थिति बदली: (.+)$/.exec(r);
  if (m) return `Status changed: ${STATUS_BY_HI[m[1]] || m[1]}`;
  m = /^नागरिक संतुष्ट नहीं — शिकायत दोबारा खोली गई।\s*([\s\S]*)$/.exec(r);
  if (m) return `Citizen not satisfied — complaint reopened.${m[1] ? ' ' + m[1] : ''}`;
  m = /^नागरिक द्वारा (\d)★ रेटिंग दी गई(?:: ([\s\S]*))?$/.exec(r);
  if (m) return `Citizen gave ${m[1]}★ rating${m[2] ? ': ' + m[2] : ''}`;
  m = /^(.+) से (.+) को भेजी गई — ([\s\S]*)$/.exec(r);
  if (m) return `Transferred from ${m[1]} to ${m[2]} — ${m[3]}`;
  m = /^Priority: (\w+)(?:, Samay-seema: (.+))?$/.exec(r);
  if (m) return `Priority: ${PRIORITY[m[1]]?.en || m[1]}${m[2] ? `, Due date: ${m[2]}` : ''}`;
  return r;
}

export function Timeline({ updates, showAdmin = false }) {
  const { lang, t } = useLang();
  return (
    <ol className="relative ml-2 border-l-2 border-orange-200">
      {updates.map((u, i) => {
        const [Icon, hi, en] = ACTIONS[u.action] || [MessageSquare, u.action, u.action];
        const remark = remarkText(u, lang);
        return (
          <li key={u.id || i} className="mb-5 ml-6">
            <span className="absolute -left-[13px] flex h-6 w-6 items-center justify-center rounded-full border-2 border-white bg-saffron-600 text-white">
              <Icon className="h-3.5 w-3.5" aria-hidden="true" />
            </span>
            <div className="flex flex-wrap items-center gap-2 text-sm">
              <b>{t(hi, en)}</b>
              {u.to_status ? <StatusBadge status={u.to_status} /> : null}
              {showAdmin && !u.is_public ? <span className="badge bg-slate-800 text-white"><Lock className="h-3 w-3" /> {t('आंतरिक', 'Internal')}</span> : null}
            </div>
            {remark ? <p className="mt-1 whitespace-pre-line text-slate-700">{remark}</p> : null}
            <div className="mt-0.5 text-xs text-slate-500">
              {fmtDate(u.created_at)}
              {showAdmin && u.admin_name ? ` · ${u.admin_name}` : ''}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
