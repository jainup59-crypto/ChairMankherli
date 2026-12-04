'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, CircleAlert, CircleCheckBig, KeyRound, Mail, Send } from 'lucide-react';
import { LotusMark } from '@/components/PublicShell';
import { api } from '@/lib/api';
import { useLang } from '@/lib/i18n';
import LangToggle from '@/components/LangToggle';

export default function ForgotPassword() {
  const { t } = useLang();
  const [step, setStep] = useState(1); // 1 = OTP mangaana, 2 = OTP + naya password, 3 = ho gaya
  const [login, setLogin] = useState('');
  const [otp, setOtp] = useState('');
  const [pass, setPass] = useState('');
  const [confirm, setConfirm] = useState('');
  const [busy, setBusy] = useState(false);
  const [info, setInfo] = useState('');
  const [error, setError] = useState('');

  async function sendOtp(e) {
    e?.preventDefault();
    setError('');
    setBusy(true);
    try {
      const r = await api('/auth/forgot-password', { method: 'POST', auth: false, body: { login } });
      setInfo(r.message);
      setStep(2);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function reset(e) {
    e.preventDefault();
    setError('');
    if (pass !== confirm) return setError(t('दोनों नए पासवर्ड एक जैसे नहीं हैं', 'The two new passwords do not match'));
    setBusy(true);
    try {
      const r = await api('/auth/reset-password', { method: 'POST', auth: false, body: { login, otp, new_password: pass } });
      setInfo(r.message);
      setStep(3);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex min-h-screen flex-col">
      <div className="tiranga h-1.5" />
      <div className="saffron-gradient relative flex flex-1 items-center justify-center p-4">
        <LangToggle className="absolute right-4 top-4" />
        <div className="w-full max-w-sm rounded-3xl bg-white p-7 shadow-2xl">
          <div className="text-center">
            <LotusMark className="mx-auto h-16 w-16" />
            <h1 className="mt-3 flex items-center justify-center gap-2 text-2xl font-extrabold">
              <KeyRound className="h-6 w-6 text-saffron-600" /> {t('पासवर्ड भूल गए?', 'Forgot password?')}
            </h1>
          </div>

          {step === 1 ? (
            <form onSubmit={sendOtp} className="mt-6 space-y-4">
              <p className="text-sm text-slate-600">
                {t(
                  'अपना username या email लिखें। आपके account में जो email दर्ज है, उस पर 6 अंकों का OTP आएगा।',
                  'Enter your username or email. A 6-digit OTP will be sent to the email saved in your account.'
                )}
              </p>
              <div>
                <label className="label" htmlFor="l">{t('Username या Email', 'Username or Email')}</label>
                <input id="l" className="input" autoCapitalize="none" autoComplete="username" required value={login}
                  onChange={(e) => setLogin(e.target.value)} />
              </div>
              {error ? <Err text={error} /> : null}
              <button disabled={busy} className="btn-primary w-full py-3">
                <Send className="h-5 w-5" /> {busy ? t('भेजा जा रहा है...', 'Sending...') : t('OTP भेजें', 'Send OTP')}
              </button>
              <p className="rounded-xl bg-amber-50 p-3 text-xs text-amber-800">
                {t(
                  'Account में email नहीं है? विभाग अधिकारी अपने चेयरमैन से पासवर्ड रीसेट करवाएँ। चेयरमैन सर्वर पर ',
                  'No email in your account? Department officers can ask the Chairman to reset the password. The Chairman can run '
                )}
                <code className="font-mono">npm run reset-password -- chairman</code>
                {t(' चला सकते हैं।', ' on the server.')}
              </p>
            </form>
          ) : null}

          {step === 2 ? (
            <form onSubmit={reset} className="mt-6 space-y-4">
              <p className="flex gap-2 rounded-xl bg-green-50 p-3 text-sm text-green-800">
                <Mail className="mt-0.5 h-4 w-4 shrink-0" /> {info}
              </p>
              <div>
                <label className="label" htmlFor="otp">{t('OTP (6 अंक)', 'OTP (6 digits)')}</label>
                <input id="otp" className="input text-center font-mono text-2xl tracking-[0.4em]" inputMode="numeric"
                  autoComplete="one-time-code" maxLength={6} required pattern="[0-9]{6}" value={otp}
                  onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))} />
              </div>
              <div>
                <label className="label" htmlFor="np">{t('नया पासवर्ड (8+ अक्षर, अक्षर+अंक)', 'New password (8+ characters, letters + numbers)')}</label>
                <input id="np" type="password" className="input" autoComplete="new-password" minLength={8} required value={pass}
                  onChange={(e) => setPass(e.target.value)} />
              </div>
              <div>
                <label className="label" htmlFor="cp">{t('नया पासवर्ड दोबारा', 'Repeat new password')}</label>
                <input id="cp" type="password" className="input" autoComplete="new-password" minLength={8} required value={confirm}
                  onChange={(e) => setConfirm(e.target.value)} />
              </div>
              {error ? <Err text={error} /> : null}
              <button disabled={busy} className="btn-primary w-full py-3">{busy ? t('बदला जा रहा है...', 'Changing...') : t('पासवर्ड बदलें', 'Change password')}</button>
              <button type="button" disabled={busy} onClick={sendOtp} className="btn-ghost w-full text-sm">{t('OTP नहीं आया? दोबारा भेजें', 'Didn’t get the OTP? Send again')}</button>
            </form>
          ) : null}

          {step === 3 ? (
            <div className="mt-6 space-y-4 text-center">
              <CircleCheckBig className="mx-auto h-14 w-14 text-bharat-green" />
              <p className="font-semibold text-bharat-green">{info}</p>
              <p className="text-sm text-slate-500">{t('सुरक्षा के लिए बाकी सभी डिवाइस से लॉगआउट कर दिया गया है।', 'For security, you have been logged out of all other devices.')}</p>
              <Link href="/admin/login" className="btn-primary w-full py-3">{t('लॉगिन करें', 'Log in')}</Link>
            </div>
          ) : null}

          <Link href="/admin/login" className="mt-5 flex items-center justify-center gap-1 text-sm text-slate-500 hover:text-saffron-700">
            <ArrowLeft className="h-4 w-4" /> {t('लॉगिन पर वापस', 'Back to login')}
          </Link>
        </div>
      </div>
    </div>
  );
}

function Err({ text }) {
  return (
    <p className="flex items-center gap-2 rounded-xl bg-red-50 p-3 text-sm font-semibold text-red-700">
      <CircleAlert className="h-4 w-4 shrink-0" /> {text}
    </p>
  );
}
