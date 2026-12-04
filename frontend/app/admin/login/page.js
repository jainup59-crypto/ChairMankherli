'use client';

import { Suspense, useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { LotusMark } from '@/components/PublicShell';
import { api, auth } from '@/lib/api';
import { CircleAlert, Eye, EyeOff, LogIn } from 'lucide-react';
import { useLang } from '@/lib/i18n';
import LangToggle from '@/components/LangToggle';

function Login() {
  const router = useRouter();
  const params = useSearchParams();
  const { t } = useLang();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(params.get('expired') ? 'expired' : '');

  useEffect(() => {
    if (auth.getToken()) router.replace('/admin/dashboard');
  }, [router]);

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const r = await api('/auth/login', { method: 'POST', body: { username, password }, auth: false });
      auth.save(r.token, r.admin);
      router.replace('/admin/dashboard');
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  return (
    <div className="flex min-h-screen flex-col">
      <div className="tiranga h-1.5" />
      <div className="saffron-gradient relative flex flex-1 items-center justify-center p-4">
        <LangToggle className="absolute right-4 top-4" />
        <form onSubmit={submit} className="w-full max-w-sm rounded-3xl bg-white p-7 shadow-2xl">
          <div className="text-center">
            <LotusMark className="mx-auto h-16 w-16" />
            <h1 className="mt-3 text-2xl font-extrabold">{t('अधिकारी लॉगिन', 'Officer Login')}</h1>
            <p className="text-sm text-slate-500">{t('चेयरमैन / विभाग अधिकारी', 'Chairman / Department Officer')}</p>
          </div>
          <div className="mt-6 space-y-4">
            <div>
              <label className="label" htmlFor="u">Username</label>
              <input id="u" className="input" autoComplete="username" autoCapitalize="none" required value={username} onChange={(e) => setUsername(e.target.value)} />
            </div>
            <div>
              <label className="label" htmlFor="p">Password</label>
              <div className="relative">
                <input id="p" className="input pr-12" type={show ? 'text' : 'password'} autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
                <button type="button" onClick={() => setShow(!show)} className="absolute inset-y-0 right-2 px-2 text-slate-500" aria-label={show ? t('पासवर्ड छुपाएँ', 'Hide password') : t('पासवर्ड दिखाएँ', 'Show password')}>{show ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}</button>
              </div>
            </div>
            <div className="-mt-2 text-right">
              <Link href="/admin/forgot-password" className="text-sm font-semibold text-saffron-700 hover:underline">{t('पासवर्ड भूल गए?', 'Forgot password?')}</Link>
            </div>
            {error ? <p className="flex items-center gap-2 rounded-xl bg-red-50 p-3 text-sm font-semibold text-red-700"><CircleAlert className="h-4 w-4 shrink-0" /> {error === 'expired' ? t('सेशन समाप्त हो गया, दोबारा लॉगिन करें', 'Session expired, please log in again') : error}</p> : null}
            <button disabled={busy} className="btn-primary w-full py-3">{busy ? t('लॉगिन हो रहा है...', 'Logging in...') : <><LogIn className="h-5 w-5" /> {t('लॉगिन करें', 'Log in')}</>}</button>
          </div>
          <Link href="/" className="mt-5 block text-center text-sm text-slate-500 hover:text-saffron-700">{t('← मुख्य पृष्ठ', '← Home')}</Link>
        </form>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={null}>
      <Login />
    </Suspense>
  );
}
