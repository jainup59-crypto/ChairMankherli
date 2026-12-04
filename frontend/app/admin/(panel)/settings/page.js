'use client';

import { useEffect, useState } from 'react';
import ChairmanOnly from '@/components/ChairmanOnly';
import { api, compressImage } from '@/lib/api';
import { uploadUrl } from '@/lib/constants';
import { Camera, CircleAlert, CircleCheckBig, Save, Settings as SettingsIcon, User } from 'lucide-react';

const FIELDS = [
  ['org_name', 'संस्था का नाम (हिंदी)', 'नगर पालिका खेरली'],
  ['org_name_en', 'संस्था का नाम (English)', 'Nagar Palika Kherli'],
  ['district', 'स्थान / जिला', 'खेरली, अलवर (राजस्थान)'],
  ['chairman_name', 'चेयरमैन का नाम', ''],
  ['chairman_designation', 'पद', 'अध्यक्ष, नगर पालिका'],
  ['tagline', 'नारा / टैगलाइन', 'सबका साथ, सबका विकास'],
  ['helpline', 'हेल्पलाइन नंबर', ''],
  ['whatsapp', 'WhatsApp नंबर', ''],
];

function Settings() {
  const [s, setS] = useState(null);
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const [loadErr, setLoadErr] = useState('');

  useEffect(() => { api('/admin/settings').then((r) => setS(r.data)).catch((e) => setLoadErr(e.message)); }, []);
  if (loadErr) return <p className="rounded-xl bg-red-50 p-4 text-red-700">{loadErr}</p>;
  if (!s) return <p>लोड हो रहा है...</p>;

  async function save(e) {
    e.preventDefault();
    setBusy(true);
    try { setMsg({ ok: true, text: (await api('/admin/settings', { method: 'PUT', body: s })).message }); }
    catch (e2) { setMsg({ ok: false, text: e2.message }); }
    finally { setBusy(false); }
  }

  async function uploadPhoto(e) {
    const f = e.target.files?.[0];
    e.target.value = ''; // wahi photo dobara chunne par bhi chale
    if (!f) return;
    const fd = new FormData();
    fd.append('photo', await compressImage(f, 800, 0.85));
    try {
      const r = await api('/admin/settings/photo', { method: 'POST', body: fd });
      setS((x) => ({ ...x, chairman_photo: r.file }));
      setMsg({ ok: true, text: 'फोटो अपडेट हो गई' });
    } catch (e2) { setMsg({ ok: false, text: e2.message }); }
  }

  return (
    <form onSubmit={save} className="max-w-3xl space-y-5">
      <h1 className="flex items-center gap-2 text-2xl font-extrabold"><SettingsIcon className="h-7 w-7 text-saffron-600" /> वेबसाइट सेटिंग</h1>
      <div className="card flex items-center gap-5 p-5">
        {s.chairman_photo ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={uploadUrl(s.chairman_photo)} alt="" className="h-24 w-24 rounded-full border-4 border-orange-200 object-cover" />
        ) : <div className="flex h-24 w-24 items-center justify-center rounded-full bg-orange-50 text-saffron-400"><User className="h-12 w-12" /></div>}
        <label className="btn-outline cursor-pointer">
          <Camera className="h-5 w-5" /> चेयरमैन की फोटो बदलें
          <input type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={uploadPhoto} />
        </label>
      </div>
      <div className="card grid gap-4 p-5 sm:grid-cols-2">
        {FIELDS.map(([k, l, ph]) => (
          <div key={k}><label className="label">{l}</label><input className="input" value={s[k] || ''} placeholder={ph} onChange={(e) => setS({ ...s, [k]: e.target.value })} /></div>
        ))}
        <div className="sm:col-span-2">
          <label className="label">चेयरमैन का संदेश (मुख्य पृष्ठ पर)</label>
          <textarea className="input min-h-24" maxLength={1000} value={s.chairman_message || ''} onChange={(e) => setS({ ...s, chairman_message: e.target.value })} />
        </div>
      </div>
      {msg ? <p className={`flex items-center gap-2 font-semibold ${msg.ok ? 'text-bharat-green' : 'text-red-600'}`}>{msg.ok ? <CircleCheckBig className="h-5 w-5" /> : <CircleAlert className="h-5 w-5" />} {msg.text}</p> : null}
      <button disabled={busy} className="btn-primary"><Save className="h-5 w-5" /> सेव करें</button>
    </form>
  );
}

export default function Page() {
  return <ChairmanOnly><Settings /></ChairmanOnly>;
}
