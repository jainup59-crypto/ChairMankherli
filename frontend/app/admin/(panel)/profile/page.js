'use client';

import { useState } from 'react';
import { api, auth } from '@/lib/api';
import { useAdmin } from '@/components/AdminContext';
import { CircleAlert, CircleCheckBig, KeyRound, Mail } from 'lucide-react';
import { useLang } from '@/lib/i18n';

function Msg({ m }) {
  if (!m) return null;
  return (
    <p className={`flex items-center gap-2 text-sm font-semibold ${m.ok ? 'text-bharat-green' : 'text-red-600'}`}>
      {m.ok ? <CircleCheckBig className="h-4 w-4 shrink-0" /> : <CircleAlert className="h-4 w-4 shrink-0" />} {m.text}
    </p>
  );
}

export default function Profile() {
  const { admin, refresh } = useAdmin();
  const { t } = useLang();
  const [f, setF] = useState({ current_password: '', new_password: '', confirm: '' });
  const [msg, setMsg] = useState(null);
  const [busy, setBusy] = useState(false);
  const [email, setEmail] = useState(admin.email || '');
  const [emailPass, setEmailPass] = useState('');
  const [emailMsg, setEmailMsg] = useState(null);

  async function save(e) {
    e.preventDefault();
    if (f.new_password !== f.confirm) return setMsg({ ok: false, text: t('दोनों नए पासवर्ड एक जैसे नहीं हैं', 'The two new passwords do not match') });
    setBusy(true);
    try {
      const r = await api('/auth/change-password', { method: 'POST', body: f });
      auth.save(r.token);
      setMsg({ ok: true, text: r.message + t(' — बाकी सभी डिवाइस से लॉगआउट हो गया।', ' — logged out of all other devices.') });
      setF({ current_password: '', new_password: '', confirm: '' });
    } catch (e2) { setMsg({ ok: false, text: e2.message }); }
    finally { setBusy(false); }
  }

  async function saveEmail(e) {
    e.preventDefault();
    setBusy(true);
    try {
      const r = await api('/auth/me', { method: 'PATCH', body: { email, current_password: emailPass } });
      setEmailMsg({ ok: true, text: r.message });
      setEmailPass('');
      refresh();
    } catch (e2) { setEmailMsg({ ok: false, text: e2.message }); }
    finally { setBusy(false); }
  }

  return (
    <div className="grid max-w-4xl gap-5 lg:grid-cols-2">
      <form onSubmit={save} className="card space-y-4 p-6">
        <h1 className="flex items-center gap-2 text-xl font-extrabold"><KeyRound className="h-6 w-6 text-saffron-600" /> {t('पासवर्ड बदलें', 'Change Password')}</h1>
        <p className="text-sm text-slate-500">{admin.name} · <span className="font-mono">{admin.username}</span></p>
        {[['current_password', t('पुराना पासवर्ड', 'Current password'), 'current-password'], ['new_password', t('नया पासवर्ड (8+ अक्षर, अक्षर+अंक)', 'New password (8+ characters, letters + numbers)'), 'new-password'], ['confirm', t('नया पासवर्ड दोबारा', 'Repeat new password'), 'new-password']].map(([k, l, ac]) => (
          <div key={k}><label className="label">{l}</label><input type="password" required autoComplete={ac} className="input" value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value })} /></div>
        ))}
        <Msg m={msg} />
        <button disabled={busy} className="btn-primary w-full">{t('बदलें', 'Change')}</button>
      </form>

      <form onSubmit={saveEmail} className="card space-y-4 self-start p-6">
        <h2 className="flex items-center gap-2 text-xl font-extrabold"><Mail className="h-6 w-6 text-saffron-600" /> {t('रिकवरी ईमेल', 'Recovery Email')}</h2>
        <p className="text-sm text-slate-500">{t('पासवर्ड भूलने पर इसी email पर OTP आएगा।', 'If you forget your password, the OTP will be sent to this email.')} {admin.email ? '' : t('अभी कोई email दर्ज नहीं है।', 'No email saved yet.')}</p>
        <div><label className="label">Email</label><input type="email" className="input" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="aapka@gmail.com" /></div>
        <div><label className="label">{t('पासवर्ड (पुष्टि के लिए)', 'Password (to confirm)')}</label><input type="password" required autoComplete="current-password" className="input" value={emailPass} onChange={(e) => setEmailPass(e.target.value)} /></div>
        <Msg m={emailMsg} />
        <button disabled={busy} className="btn-outline w-full">{t('Email सेव करें', 'Save email')}</button>
      </form>
    </div>
  );
}
