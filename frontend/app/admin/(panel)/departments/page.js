'use client';

import { useCallback, useEffect, useState } from 'react';
import ChairmanOnly, { Modal } from '@/components/ChairmanOnly';
import { api } from '@/lib/api';
import { DEPT_ICONS, DeptIcon, deptIconKey } from '@/components/Icons';
import { Building2, CircleAlert, Pencil, Plus, Trash2 } from 'lucide-react';
import { deptName, useLang } from '@/lib/i18n';

const EMPTY = { name_hi: '', name_en: '', icon: 'pin', sla_days: 7, sort_order: 0, is_active: true };

function Departments() {
  const { t, lang } = useLang();
  const [rows, setRows] = useState([]);
  const [edit, setEdit] = useState(null);
  const [err, setErr] = useState('');

  const load = useCallback(() => { api('/admin/departments').then((r) => setRows(r.data)).catch((e) => setErr(e.message)); }, []);
  useEffect(load, [load]);

  const set = (k) => (e) => setEdit((s) => ({ ...s, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }));

  async function save(e) {
    e.preventDefault();
    setErr('');
    try {
      if (edit.id) await api(`/admin/departments/${edit.id}`, { method: 'PUT', body: edit });
      else await api('/admin/departments', { method: 'POST', body: edit });
      setEdit(null);
      load();
    } catch (e2) { setErr(e2.message); }
  }

  async function remove() {
    if (!confirm(t(`विभाग "${edit.name_hi}" हमेशा के लिए हटाएँ?`, `Delete department "${edit.name_en}" permanently?`))) return;
    setErr('');
    try {
      await api(`/admin/departments/${edit.id}`, { method: 'DELETE' });
      setEdit(null);
      load();
    } catch (e2) { setErr(e2.message); }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-extrabold"><Building2 className="h-7 w-7 text-saffron-600" /> {t('विभाग', 'Departments')}</h1>
          <p className="text-slate-500">{t('समय-सीमा (SLA) = इतने दिन में समाधान न हो तो शिकायत “समय-सीमा पार” दिखेगी', 'Due time (SLA) = if not resolved within these days, the complaint shows as “Overdue”')}</p>
        </div>
        <button className="btn-primary" onClick={() => { setErr(''); setEdit({ ...EMPTY }); }}><Plus className="h-5 w-5" /> {t('नया विभाग', 'New department')}</button>
      </div>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {rows.map((d) => (
          <div key={d.id} className={`card flex items-center gap-3 p-4 ${d.is_active ? '' : 'opacity-50'}`}>
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-orange-50 text-saffron-600"><DeptIcon icon={d.icon} slug={d.slug} className="h-6 w-6" /></span>
            <div className="min-w-0 flex-1">
              <div className="font-bold">{deptName(d, lang)}</div>
              <div className="text-xs text-slate-500">
                {lang === 'en' ? d.name_hi : d.name_en} · {d.sla_days} {t('दिन', 'days')} · {d.admins} {t('अधिकारी', 'officers')} {d.is_active ? '' : `· ${t('बंद', 'inactive')}`}
              </div>
            </div>
            <button className="btn-ghost btn-sm" onClick={() => { setErr(''); setEdit({ ...d, icon: deptIconKey(d.icon, d.slug), is_active: !!d.is_active }); }} aria-label={t('बदलें', 'Edit')}><Pencil className="h-4 w-4" /></button>
          </div>
        ))}
      </div>
      {edit ? (
        <Modal title={edit.id ? t('विभाग बदलें', 'Edit department') : t('नया विभाग', 'New department')} onClose={() => setEdit(null)}>
          <form onSubmit={save} className="space-y-3">
            <div><label className="label">{t('नाम (हिंदी)', 'Name (Hindi)')} *</label><input className="input" required value={edit.name_hi} onChange={set('name_hi')} /></div>
            <div>
              <span className="label">{t('आइकन', 'Icon')}</span>
              <div className="grid grid-cols-7 gap-1.5">
                {Object.entries(DEPT_ICONS).map(([key, { Icon, label, en }]) => (
                  <button type="button" key={key} title={t(label, en)} aria-label={t(label, en)} onClick={() => setEdit((s) => ({ ...s, icon: key }))}
                    className={`flex h-10 items-center justify-center rounded-lg border-2 ${edit.icon === key ? 'border-saffron-600 bg-orange-50 text-saffron-700' : 'border-slate-200 text-slate-600 hover:border-orange-300'}`}>
                    <Icon className="h-5 w-5" />
                  </button>
                ))}
              </div>
            </div>
            <div><label className="label">{t('नाम (English)', 'Name (English)')} *</label><input className="input" required value={edit.name_en} onChange={set('name_en')} /></div>
            <div className="grid grid-cols-2 gap-3">
              <div><label className="label">{t('समय-सीमा (दिन)', 'Due time (days)')}</label><input type="number" min={1} max={90} className="input" value={edit.sla_days} onChange={set('sla_days')} /></div>
              <div><label className="label">{t('क्रम', 'Order')}</label><input type="number" className="input" value={edit.sort_order} onChange={set('sort_order')} /></div>
            </div>
            <label className="flex items-center gap-2"><input type="checkbox" checked={edit.is_active} onChange={set('is_active')} /> {t('सक्रिय (फ़ॉर्म में दिखेगा)', 'Active (shown in the form)')}</label>
            {err ? <p className="flex items-center gap-2 rounded-lg bg-red-50 p-2 text-sm text-red-700"><CircleAlert className="h-4 w-4 shrink-0" /> {err}</p> : null}
            <button className="btn-primary w-full">{t('सेव करें', 'Save')}</button>
            {edit.id ? (
              <button type="button" onClick={remove} className="btn-ghost w-full text-red-600"><Trash2 className="h-4 w-4" /> {t('विभाग हटाएँ', 'Delete department')}</button>
            ) : null}
          </form>
        </Modal>
      ) : null}
    </div>
  );
}

export default function Page() {
  return <ChairmanOnly><Departments /></ChairmanOnly>;
}
