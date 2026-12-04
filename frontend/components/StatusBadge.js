import { ArrowLeftRight, FilePenLine, Flag, Lock, MessageSquare, RefreshCw, Star, Undo2 } from 'lucide-react';
import { STATUS, PRIORITY } from '@/lib/constants';

export function StatusBadge({ status }) {
  const s = STATUS[status] || STATUS.pending;
  return (
    <span className={`badge ${s.cls}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${s.dot}`} />
      {s.hi}
    </span>
  );
}

export function PriorityBadge({ priority }) {
  const p = PRIORITY[priority] || PRIORITY.normal;
  return <span className={`badge ${p.cls}`}>{p.hi}</span>;
}

const ACTIONS = {
  created: [FilePenLine, 'शिकायत दर्ज'],
  status: [RefreshCw, 'स्थिति बदली'],
  transfer: [ArrowLeftRight, 'विभाग बदला'],
  note: [MessageSquare, 'टिप्पणी'],
  reopened: [Undo2, 'दोबारा खोली गई'],
  feedback: [Star, 'नागरिक फीडबैक'],
  priority: [Flag, 'प्राथमिकता'],
};

export function Timeline({ updates, showAdmin = false }) {
  return (
    <ol className="relative ml-2 border-l-2 border-orange-200">
      {updates.map((u, i) => {
        const [Icon, label] = ACTIONS[u.action] || [MessageSquare, u.action];
        return (
        <li key={u.id || i} className="mb-5 ml-6">
          <span className="absolute -left-[13px] flex h-6 w-6 items-center justify-center rounded-full border-2 border-white bg-saffron-600 text-white">
            <Icon className="h-3.5 w-3.5" aria-hidden="true" />
          </span>
          <div className="flex flex-wrap items-center gap-2 text-sm">
            <b>{label}</b>
            {u.to_status ? <StatusBadge status={u.to_status} /> : null}
            {showAdmin && !u.is_public ? <span className="badge bg-slate-800 text-white"><Lock className="h-3 w-3" /> आंतरिक</span> : null}
          </div>
          {u.remark ? <p className="mt-1 whitespace-pre-line text-slate-700">{u.remark}</p> : null}
          <div className="mt-0.5 text-xs text-slate-500">
            {new Date(u.created_at).toLocaleString('hi-IN', { timeZone: 'Asia/Kolkata' })}
            {showAdmin && u.admin_name ? ` · ${u.admin_name}` : ''}
          </div>
        </li>
        );
      })}
    </ol>
  );
}
