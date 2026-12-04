'use client';

import { useCallback, useEffect, useState } from 'react';
import ChairmanOnly, { Modal } from '@/components/ChairmanOnly';
import { api } from '@/lib/api';
import { CircleAlert, Map, Plus } from 'lucide-react';

function Wards() {
  const [rows, setRows] = useState([]);
  const [edit, setEdit] = useState(null);
  const [err, setErr] = useState('');

  const load = useCallback(() => { api('/admin/wards').then((r) => setRows(r.data)).catch((e) => setErr(e.message)); }, []);
  useEffect(load, [load]);

  async function save(e) {
    e.preventDefault();
    setErr('');
    try {
      if (edit.id) await api(`/admin/wards/${edit.id}`, { method: 'PUT', body: edit });
      else await api('/admin/wards', { method: 'POST', body: edit });
      setEdit(null);
      load();
    } catch (e2) { setErr(e2.message); }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-extrabold"><Map className="h-7 w-7 text-saffron-600" /> वार्ड</h1>
          <p className="text-slate-500">वार्ड का नाम मोहल्ले के साथ लिखें, जैसे “वार्ड 5 — गांधी नगर”</p>
        </div>
        <button className="btn-primary" onClick={() => { setErr(''); setEdit({ ward_no: '', name: '', is_active: true }); }}><Plus className="h-5 w-5" /> नया वार्ड</button>
      </div>
      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
        {rows.map((w) => (
          <button key={w.id} onClick={() => { setErr(''); setEdit({ ...w, is_active: !!w.is_active }); }}
            className={`card flex items-center gap-3 p-3 text-left hover:border-saffron-400 ${w.is_active ? '' : 'opacity-50'}`}>
            <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-orange-50 font-extrabold text-saffron-700">{w.ward_no}</span>
            <span className="font-semibold">{w.name}</span>
          </button>
        ))}
      </div>
      {edit ? (
        <Modal title={edit.id ? 'वार्ड बदलें' : 'नया वार्ड'} onClose={() => setEdit(null)}>
          <form onSubmit={save} className="space-y-3">
            <div><label className="label">वार्ड नंबर *</label><input className="input" required value={edit.ward_no} onChange={(e) => setEdit({ ...edit, ward_no: e.target.value })} /></div>
            <div><label className="label">नाम / मोहल्ला *</label><input className="input" required value={edit.name} onChange={(e) => setEdit({ ...edit, name: e.target.value })} /></div>
            <label className="flex items-center gap-2"><input type="checkbox" checked={edit.is_active} onChange={(e) => setEdit({ ...edit, is_active: e.target.checked })} /> सक्रिय</label>
            {err ? <p className="flex items-center gap-2 rounded-lg bg-red-50 p-2 text-sm text-red-700"><CircleAlert className="h-4 w-4 shrink-0" /> {err}</p> : null}
            <button className="btn-primary w-full">सेव करें</button>
          </form>
        </Modal>
      ) : null}
    </div>
  );
}

export default function Page() {
  return <ChairmanOnly><Wards /></ChairmanOnly>;
}
