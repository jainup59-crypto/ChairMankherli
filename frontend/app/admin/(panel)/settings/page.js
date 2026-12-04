'use client';

import { useEffect, useState } from 'react';
import ChairmanOnly from '@/components/ChairmanOnly';
import { api, compressImage } from '@/lib/api';
import { uploadUrl } from '@/lib/constants';
import { Camera, CircleAlert, CircleCheckBig, Save, Settings as SettingsIcon, User } from 'lucide-react';
import { useLang } from '@/lib/i18n';

// [key, Hindi label, English label, placeholder]. Har text ka "_en" (English) roop alag — English website par wahi dikhta hai
const FIELDS = [
  ['org_name', 'संस्था का नाम (हिंदी)', 'Organisation name (Hindi)', 'नगर पालिका खेरली'],
  ['org_name_en', 'संस्था का नाम (English)', 'Organisation name (English)', 'Nagar Palika Kherli'],
  ['district', 'स्थान / जिला (हिंदी)', 'Place / district (Hindi)', 'खेरली, अलवर (राजस्थान)'],
  ['district_en', 'स्थान / जिला (English)', 'Place / district (English)', 'Kherli, Alwar (Rajasthan)'],
  ['chairman_name', 'चेयरमैन का नाम (हिंदी)', 'Chairman name (Hindi)', ''],
  ['chairman_name_en', 'चेयरमैन का नाम (English)', 'Chairman name (English)', ''],
  ['chairman_designation', 'पद (हिंदी)', 'Designation (Hindi)', 'अध्यक्ष, नगर पालिका'],
  ['chairman_designation_en', 'पद (English)', 'Designation (English)', 'Chairman, Municipal Board'],
  ['tagline', 'नारा / टैगलाइन (हिंदी)', 'Tagline (Hindi)', 'सबका साथ, सबका विकास'],
  ['tagline_en', 'नारा / टैगलाइन (English)', 'Tagline (English)', 'Sabka Saath, Sabka Vikas'],
  ['helpline', 'हेल्पलाइन नंबर', 'Helpline number', ''],
  ['whatsapp', 'WhatsApp नंबर', 'WhatsApp number', ''],
];

function Settings() {
  const { t } = useLang();
  const [s, setS] = useState(null);
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const [loadErr, setLoadErr] = useState('');

  useEffect(() => { api('/admin/settings').then((r) => setS(r.data)).catch((e) => setLoadErr(e.message)); }, []);
  if (loadErr) return <p className="rounded-xl bg-red-50 p-4 text-red-700">{loadErr}</p>;
  if (!s) return <p>{t('लोड हो रहा है...', 'Loading...')}</p>;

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
      setMsg({ ok: true, text: t('फोटो अपडेट हो गई', 'Photo updated') });
    } catch (e2) { setMsg({ ok: false, text: e2.message }); }
  }

  return (
    <form onSubmit={save} className="max-w-3xl space-y-5">
      <h1 className="flex items-center gap-2 text-2xl font-extrabold"><SettingsIcon className="h-7 w-7 text-saffron-600" /> {t('वेबसाइट सेटिंग', 'Website Settings')}</h1>
      <div className="card flex items-center gap-5 p-5">
        {s.chairman_photo ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={uploadUrl(s.chairman_photo)} alt="" className="h-24 w-24 rounded-full border-4 border-orange-200 object-cover" />
        ) : <div className="flex h-24 w-24 items-center justify-center rounded-full bg-orange-50 text-saffron-400"><User className="h-12 w-12" /></div>}
        <label className="btn-outline cursor-pointer">
          <Camera className="h-5 w-5" /> {t('चेयरमैन की फोटो बदलें', 'Change Chairman photo')}
          <input type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={uploadPhoto} />
        </label>
      </div>
      <div className="card grid gap-4 p-5 sm:grid-cols-2">
        {FIELDS.map(([k, hi, en, ph]) => (
          <div key={k}><label className="label">{t(hi, en)}</label><input className="input" value={s[k] || ''} placeholder={ph} onChange={(e) => setS({ ...s, [k]: e.target.value })} /></div>
        ))}
        <div className="sm:col-span-2">
          <label className="label">{t('चेयरमैन का संदेश (मुख्य पृष्ठ पर, हिंदी)', 'Chairman’s message (home page, Hindi)')}</label>
          <textarea className="input min-h-24" maxLength={1000} value={s.chairman_message || ''} onChange={(e) => setS({ ...s, chairman_message: e.target.value })} />
        </div>
        <div className="sm:col-span-2">
          <label className="label">{t('चेयरमैन का संदेश (English)', 'Chairman’s message (English)')}</label>
          <textarea className="input min-h-24" maxLength={1000} value={s.chairman_message_en || ''} onChange={(e) => setS({ ...s, chairman_message_en: e.target.value })} />
          <p className="mt-1 text-xs text-slate-500">{t('English वाले खाने खाली हों तो English वेबसाइट पर हिंदी वाला ही दिखेगा।', 'If the English fields are empty, the Hindi text is shown on the English website.')}</p>
        </div>
      </div>
      {msg ? <p className={`flex items-center gap-2 font-semibold ${msg.ok ? 'text-bharat-green' : 'text-red-600'}`}>{msg.ok ? <CircleCheckBig className="h-5 w-5" /> : <CircleAlert className="h-5 w-5" />} {msg.text}</p> : null}
      <button disabled={busy} className="btn-primary"><Save className="h-5 w-5" /> {t('सेव करें', 'Save')}</button>
    </form>
  );
}

export default function Page() {
  return <ChairmanOnly><Settings /></ChairmanOnly>;
}
