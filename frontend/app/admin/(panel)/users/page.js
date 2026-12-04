'use client';

import { useCallback, useEffect, useState } from 'react';
import ChairmanOnly, { Modal } from '@/components/ChairmanOnly';
import { api } from '@/lib/api';
import { fmtDate } from '@/lib/constants';
import { DeptIcon } from '@/components/Icons';
import { CircleAlert, Crown, Dices, KeyRound, Pencil, Plus, Trash2, TriangleAlert, Users as UsersIcon } from 'lucide-react';

const EMPTY = { name: '', username: '', mobile: '', email: '', password: '', department_id: '', is_active: true };

function genPassword() {
  const chars = 'ABCDEFGHJKMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz';
  const arr = crypto.getRandomValues(new Uint32Array(10));
  let p = '';
  for (let i = 0; i < 7; i++) p += chars[arr[i] % chars.length];
  return p + '@' + (1000 + (arr[8] % 9000));
}

function Users() {
  const [users, setUsers] = useState([]);
  const [depts, setDepts] = useState([]);
  const [edit, setEdit] = useState(null); // {mode:'new'|'edit'|'reset', data}
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(() => {
    api('/admin/users').then((r) => setUsers(r.data)).catch((e) => setErr(e.message));
    api('/admin/departments').then((r) => setDepts(r.data)).catch(() => {});
  }, []);
  useEffect(load, [load]);

  const set = (k) => (e) => setEdit((s) => ({ ...s, data: { ...s.data, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value } }));

  async function save(e) {
    e.preventDefault();
    setErr('');
    setBusy(true);
    try {
      const { mode, data } = edit;
      if (mode === 'new') await api('/admin/users', { method: 'POST', body: data });
      else if (mode === 'edit') await api(`/admin/users/${data.id}`, { method: 'PUT', body: data });
      else await api(`/admin/users/${data.id}/reset-password`, { method: 'POST', body: { password: data.password } });
      if (mode !== 'edit' && data.password) {
        alert(`सेव हो गया।\n\nUsername: ${data.username}\nPassword: ${data.password}\n\nयह जानकारी अधिकारी को सुरक्षित तरीके से दें।`);
      }
      setEdit(null);
      load();
    } catch (e2) {
      setErr(e2.message);
    } finally {
      setBusy(false);
    }
  }

  async function remove(u) {
    if (!confirm(`${u.name} (${u.username}) को हमेशा के लिए हटाएँ? (केवल रोकने के लिए "Edit" में Active हटाएँ)`)) return;
    try { await api(`/admin/users/${u.id}`, { method: 'DELETE' }); load(); } catch (e) { alert(e.message); }
  }

  const deptsWithoutAdmin = depts.filter((d) => d.is_active && !users.some((u) => u.department_id === d.id && u.is_active));

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-extrabold"><UsersIcon className="h-7 w-7 text-saffron-600" /> विभाग अधिकारी (Sub-admin)</h1>
          <p className="text-slate-500">हर अधिकारी को सिर्फ अपने विभाग की शिकायतें दिखेंगी</p>
        </div>
        <button className="btn-primary" onClick={() => { setErr(''); setEdit({ mode: 'new', data: { ...EMPTY, password: genPassword() } }); }}><Plus className="h-5 w-5" /> नया अधिकारी</button>
      </div>

      {deptsWithoutAdmin.length ? (
        <div className="flex gap-2 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
          <TriangleAlert className="h-5 w-5 shrink-0" />
          <span>इन विभागों का कोई सक्रिय अधिकारी नहीं है (शिकायतें सिर्फ आपको दिखेंगी): {deptsWithoutAdmin.map((d) => d.name_hi).join(', ')}</span>
        </div>
      ) : null}

      <div className="card overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 text-left text-xs text-slate-500">
            <tr><th className="p-3">नाम</th><th className="p-3">Username</th><th className="p-3">विभाग</th><th className="p-3">अंतिम लॉगिन</th><th className="p-3">स्थिति</th><th className="p-3 text-right">कार्य</th></tr>
          </thead>
          <tbody>
            {users.map((u) => (
              <tr key={u.id} className="border-t">
                <td className="p-3"><div className="font-semibold">{u.name}</div><div className="text-xs text-slate-500">{[u.mobile, u.email].filter(Boolean).join(' · ')}</div></td>
                <td className="p-3 font-mono">{u.username}</td>
                <td className="p-3">{u.role === 'chairman' ? <span className="badge bg-saffron-600 text-white"><Crown className="h-3 w-3" /> चेयरमैन</span> : <span className="inline-flex items-center gap-1.5"><DeptIcon icon={u.dept_icon} className="h-4 w-4 text-saffron-600" /> {u.dept_hi || '—'}</span>}</td>
                <td className="p-3 text-xs text-slate-500">{u.last_login ? fmtDate(u.last_login) : 'कभी नहीं'}</td>
                <td className="p-3">{u.is_active ? <span className="badge bg-green-100 text-green-700">सक्रिय</span> : <span className="badge bg-slate-200 text-slate-600">बंद</span>}</td>
                <td className="p-3 text-right whitespace-nowrap">
                  <button className="btn-ghost btn-sm" onClick={() => { setErr(''); setEdit({ mode: 'edit', data: { ...u, mobile: u.mobile || '', email: u.email || '', is_active: !!u.is_active } }); }}><Pencil className="h-4 w-4" /> Edit</button>
                  {u.role === 'subadmin' ? (
                    <>
                      <button className="btn-ghost btn-sm" onClick={() => { setErr(''); setEdit({ mode: 'reset', data: { ...u, password: genPassword() } }); }}><KeyRound className="h-4 w-4" /> पासवर्ड</button>
                      <button className="btn-ghost btn-sm text-red-600" onClick={() => remove(u)} aria-label="हटाएँ"><Trash2 className="h-4 w-4" /></button>
                    </>
                  ) : null}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {edit ? (
        <Modal title={edit.mode === 'new' ? 'नया विभाग अधिकारी' : edit.mode === 'edit' ? 'अधिकारी बदलें' : `पासवर्ड रीसेट — ${edit.data.name}`} onClose={() => setEdit(null)}>
          <form onSubmit={save} className="space-y-3">
            {edit.mode !== 'reset' ? (
              <>
                <div><label className="label">नाम *</label><input className="input" required value={edit.data.name} onChange={set('name')} /></div>
                <div><label className="label">मोबाइल</label><input className="input" inputMode="numeric" maxLength={10} pattern="[6-9][0-9]{9}" value={edit.data.mobile} onChange={(e) => setEdit((s) => ({ ...s, data: { ...s.data, mobile: e.target.value.replace(/\D/g, '') } }))} /></div>
                <div>
                  <label className="label">Email (पासवर्ड भूलने पर OTP यहीं आएगा)</label>
                  <input type="email" className="input" value={edit.data.email} onChange={set('email')} placeholder="adhikari@gmail.com" />
                </div>
                {edit.mode === 'new' ? (
                  <div><label className="label">Username * (लॉगिन के लिए)</label><input className="input font-mono" required pattern="[a-z0-9_.]{3,60}" value={edit.data.username} onChange={(e) => setEdit((s) => ({ ...s, data: { ...s.data, username: e.target.value.toLowerCase() } }))} placeholder="जैसे: bijli.je" /></div>
                ) : null}
                {edit.data.role !== 'chairman' ? (
                  <>
                    <div>
                      <label className="label">विभाग *</label>
                      <select className="input" required value={edit.data.department_id || ''} onChange={set('department_id')}>
                        <option value="">— चुनें —</option>
                        {depts.map((d) => <option key={d.id} value={d.id}>{d.name_hi}</option>)}
                      </select>
                    </div>
                    {edit.mode === 'edit' ? <label className="flex items-center gap-2"><input type="checkbox" checked={edit.data.is_active} onChange={set('is_active')} /> सक्रिय (लॉगिन कर सकता है)</label> : null}
                  </>
                ) : null}
              </>
            ) : null}
            {edit.mode !== 'edit' ? (
              <div>
                <label className="label">पासवर्ड * (8+ अक्षर, अक्षर+अंक)</label>
                <div className="flex gap-2">
                  <input className="input font-mono" required minLength={8} value={edit.data.password} onChange={set('password')} />
                  <button type="button" className="btn-ghost btn-sm border" onClick={() => setEdit((s) => ({ ...s, data: { ...s.data, password: genPassword() } }))} aria-label="नया पासवर्ड बनाएँ" title="नया पासवर्ड बनाएँ"><Dices className="h-4 w-4" /></button>
                </div>
              </div>
            ) : null}
            {err ? <p className="flex items-center gap-2 rounded-lg bg-red-50 p-2 text-sm font-semibold text-red-700"><CircleAlert className="h-4 w-4 shrink-0" /> {err}</p> : null}
            <button disabled={busy} className="btn-primary w-full">सेव करें</button>
          </form>
        </Modal>
      ) : null}
    </div>
  );
}

export default function Page() {
  return <ChairmanOnly><Users /></ChairmanOnly>;
}
